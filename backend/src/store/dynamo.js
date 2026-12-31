import { ConditionalCheckFailedException, DynamoDBClient, TransactionCanceledException, TransactionConflictException } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand, TransactWriteCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb'

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const seconds = (ms) => Math.ceil(ms / 1000)
const MAX_ATTEMPTS = 15

const isConditionFailure = (e) =>
  e instanceof ConditionalCheckFailedException ||
  (e instanceof TransactionCanceledException &&
    (e.CancellationReasons ?? []).some((r) => r.Code === 'ConditionalCheckFailed'))

const isConflict = (e) =>
  e instanceof TransactionConflictException ||
  (e instanceof TransactionCanceledException &&
    (e.CancellationReasons ?? []).some((r) => ['TransactionConflict', 'ThrottlingError'].includes(r.Code)))

/** Ejecuta una escritura condicional. true = aplicada, false = condición no cumplida. */
async function attempt(send) {
  for (let i = 0; ; i += 1) {
    try {
      await send()
      return true
    } catch (error) {
      if (isConditionFailure(error)) return false
      if (!isConflict(error) || i >= MAX_ATTEMPTS) throw error
      // Votos simultáneos comprueban el mismo ítem STATE y pueden chocar entre sí.
      await sleep(10 + Math.random() * Math.min(25 * 2 ** i, 300))
    }
  }
}

export function createDynamoStore({ tableName, client = new DynamoDBClient({}) }) {
  const db = DynamoDBDocumentClient.from(client, { marshallOptions: { removeUndefinedValues: true } })
  const TableName = tableName
  const stateKey = (roomId) => ({ pk: `ROOM#${roomId}`, sk: 'STATE' })
  const actionKey = (roomId, roundId, playerId) => ({ pk: `ROOM#${roomId}`, sk: `ACT#${roundId}#${playerId}` })
  // Los campos de control se repiten arriba para poder usarlos en condiciones.
  const stateItem = (s) => ({
    ...stateKey(s.roomId), version: s.version, phase: s.phase, roundId: s.round?.id ?? null,
    deadlineAt: s.deadlineAt, data: s, ttl: seconds(s.expiresAt),
  })

  async function queryPrefix(roomId, prefix) {
    const items = []
    let ExclusiveStartKey
    do {
      const page = await db.send(new QueryCommand({
        TableName, ConsistentRead: true, ExclusiveStartKey,
        KeyConditionExpression: 'pk = :pk AND begins_with(sk, :prefix)',
        ExpressionAttributeValues: { ':pk': `ROOM#${roomId}`, ':prefix': prefix },
      }))
      items.push(...page.Items)
      ExclusiveStartKey = page.LastEvaluatedKey
    } while (ExclusiveStartKey)
    return items
  }

  return {
    createRoom: (s) => attempt(() => db.send(new TransactWriteCommand({
      TransactItems: [
        { Put: { TableName, Item: { pk: `CODE#${s.code}`, sk: 'CODE', roomId: s.roomId, ttl: seconds(s.expiresAt) }, ConditionExpression: 'attribute_not_exists(pk)' } },
        { Put: { TableName, Item: stateItem(s), ConditionExpression: 'attribute_not_exists(pk)' } },
      ],
    }))),

    async findRoom(code) {
      if (!code) return null
      const { Item } = await db.send(new GetCommand({ TableName, Key: { pk: `CODE#${code}`, sk: 'CODE' } }))
      return Item?.roomId ?? null
    },

    async getState(roomId) {
      const { Item } = await db.send(new GetCommand({ TableName, Key: stateKey(roomId), ConsistentRead: true }))
      return Item?.data ?? null
    },

    putState(s, expectedVersion, result) {
      const put = {
        TableName, Item: stateItem(s),
        ConditionExpression: '#v = :expected',
        ExpressionAttributeNames: { '#v': 'version' },
        ExpressionAttributeValues: { ':expected': expectedVersion },
      }
      if (!result) return attempt(() => db.send(new PutCommand(put)))
      const audit = { pk: `ROOM#${s.roomId}`, sk: `RESULT#${result.roundId}`, ...result, ttl: seconds(s.expiresAt) }
      return attempt(() => db.send(new TransactWriteCommand({
        TransactItems: [
          { Put: put },
          { Put: { TableName, Item: audit, ConditionExpression: 'attribute_not_exists(pk)' } },
        ],
      })))
    },

    // `now` es una función: cada reintento vuelve a comprobar el plazo con la hora actual.
    putAction: ({ roomId, roundId, playerId, type, value, phase, now, ttl }) => attempt(() => {
      const at = now()
      return db.send(new TransactWriteCommand({
        TransactItems: [
          {
            ConditionCheck: {
              TableName, Key: stateKey(roomId),
              ConditionExpression: '#phase = :phase AND roundId = :round AND deadlineAt > :now',
              ExpressionAttributeNames: { '#phase': 'phase' },
              ExpressionAttributeValues: { ':phase': phase, ':round': roundId, ':now': at },
            },
          },
          { Put: { TableName, Item: { ...actionKey(roomId, roundId, playerId), roundId, playerId, type, value, at, ttl: seconds(ttl) } } },
        ],
      }))
    }),

    async getAction(roomId, roundId, playerId) {
      const { Item } = await db.send(new GetCommand({ TableName, Key: actionKey(roomId, roundId, playerId), ConsistentRead: true }))
      return Item ?? null
    },

    listActions: (roomId, roundId) => queryPrefix(roomId, `ACT#${roundId}#`),

    async putPresence(roomId, identity, at, ttl) {
      await db.send(new PutCommand({ TableName, Item: { pk: `ROOM#${roomId}`, sk: `PRES#${identity}`, identity, at, ttl: seconds(ttl) } }))
    },

    listPresence: (roomId) => queryPrefix(roomId, 'PRES#'),

    async hitRate(key, windowSec, now) {
      const slot = Math.floor(now / 1000 / windowSec)
      const { Attributes } = await db.send(new UpdateCommand({
        TableName, Key: { pk: `RATE#${key}`, sk: String(slot) },
        UpdateExpression: 'ADD #count :one SET #ttl = :ttl',
        ExpressionAttributeNames: { '#count': 'count', '#ttl': 'ttl' },
        ExpressionAttributeValues: { ':one': 1, ':ttl': (slot + 2) * windowSec },
        ReturnValues: 'UPDATED_NEW',
      }))
      return Attributes.count
    },
  }
}
