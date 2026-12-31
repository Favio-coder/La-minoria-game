// Backend de desarrollo: el mismo servicio con almacén en memoria, servido por Vite.
// No se usa en producción y no autentica: la identidad es un valor aleatorio del navegador.
import { GameError } from '../src/errors.js'
import { createService } from '../src/service.js'
import { createMemoryStore } from '../src/store/memory.js'

async function readJson(req) {
  let body = ''
  for await (const chunk of req) {
    body += chunk
    if (body.length > 20000) throw new Error('payload too large')
  }
  return JSON.parse(body)
}

export function createLocalBackend() {
  const channels = new Map()
  const service = createService({
    store: createMemoryStore(),
    publish: async (event) => {
      for (const res of channels.get(event.roomId) ?? []) res.write(`data: ${JSON.stringify(event)}\n\n`)
    },
  })

  return async function localBackend(req, res, next) {
    const url = new URL(req.url, 'http://local')
    const reply = (status, body) => {
      res.writeHead(status, { 'content-type': 'application/json' })
      res.end(JSON.stringify(body))
    }
    try {
      const ip = req.socket.remoteAddress
      if (url.pathname === '/api/op' && req.method === 'POST') {
        const { operation, args } = await readJson(req)
        return reply(200, { data: await service.handle(operation, args, { identity: req.headers['x-device'], ip }) })
      }
      if (url.pathname === '/api/events') {
        const roomId = url.searchParams.get('roomId')
        await service.handle('onRoomEvent', { roomId }, { identity: url.searchParams.get('device'), ip })
        res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' })
        res.write(': ok\n\n')
        if (!channels.has(roomId)) channels.set(roomId, new Set())
        channels.get(roomId).add(res)
        res.on('close', () => channels.get(roomId).delete(res))
        return undefined
      }
      return next()
    } catch (error) {
      if (error instanceof GameError) return reply(400, { error: { code: error.code, message: error.message } })
      console.error(error)
      return reply(500, { error: { code: 'INTERNAL', message: 'Ocurrió un problema. Intenta otra vez.' } })
    }
  }
}

/** Plugin de Vite que monta el backend local en `dev` y `preview`. */
export const localBackendPlugin = () => ({
  name: 'la-minoria-local-backend',
  configureServer: (server) => void server.middlewares.use(createLocalBackend()),
  configurePreviewServer: (server) => void server.middlewares.use(createLocalBackend()),
})
