import { ApiError, NETWORK, THROTTLED } from './errors.js'

export const isConfigured = __LOCAL_BACKEND__ || Boolean(import.meta.env.VITE_APPSYNC_URL && import.meta.env.VITE_IDENTITY_POOL_ID)

const loadClient = () => (__LOCAL_BACKEND__ ? import('./localClient.js') : import('./awsClient.js'))
let clientPromise
const getClient = () => (clientPromise ??= loadClient())

// Repetir estas operaciones produce el mismo estado, así que se reintentan ante fallas de red.
const REPEATABLE = new Set(['getRoomState', 'tick', 'heartbeat', 'watchRoom', 'castVote', 'castPrediction', 'submitEstimate', 'advance'])
const RETRY_MS = [200, 400, 800, 1600, 2500]
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export async function call(operation, args = {}) {
  const client = await getClient()
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await client.send(operation, args)
    } catch (error) {
      const retryable = attempt < RETRY_MS.length &&
        (error.code === THROTTLED || (error.code === NETWORK && REPEATABLE.has(operation)))
      if (!retryable) throw error instanceof ApiError ? error : new ApiError('INTERNAL', 'Ocurrió un problema. Intenta otra vez.')
      await sleep(RETRY_MS[attempt] * (0.5 + Math.random()))
    }
  }
}

/** Suscripción por sala. Devuelve una función para cancelarla. */
export function subscribe(roomId, handlers) {
  let stop = null
  let cancelled = false
  getClient().then((client) => {
    if (!cancelled) stop = client.subscribe(roomId, handlers)
  })
  return () => {
    cancelled = true
    stop?.()
  }
}
