import { GameError } from './errors.js'
import { createService } from './service.js'
import { createDynamoStore } from './store/dynamo.js'
import { createPublisher } from './publisher.js'

// Registro estructurado sin argumentos: podrían contener votos, códigos o respuestas.
const log = (level, fields) => console.log(JSON.stringify({ level, ...fields }))

const service = createService({
  store: createDynamoStore({ tableName: process.env.TABLE_NAME }),
  publish: createPublisher({ url: process.env.APPSYNC_URL, region: process.env.AWS_REGION }),
  onPublishError: (error) => log('ERROR', { event: 'publish_failed', message: error.message }),
})

const SNAPSHOT_FIELDS = ['state', 'mine']

export async function handler({ operation, args, identity, ip }) {
  const started = Date.now()
  try {
    const data = await service.handle(operation, args, { identity, ip: ip ?? 'unknown' })
    if (data) for (const key of SNAPSHOT_FIELDS) if (data[key]) data[key] = JSON.stringify(data[key])
    log('INFO', { operation, ok: true, ms: Date.now() - started })
    return { data }
  } catch (error) {
    if (error instanceof GameError) {
      log('INFO', { operation, ok: false, code: error.code, ms: Date.now() - started })
      return { error: { code: error.code, message: error.message } }
    }
    log('ERROR', { event: 'unhandled', operation, name: error.name, message: error.message })
    throw error
  }
}
