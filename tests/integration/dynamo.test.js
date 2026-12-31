// Verifica transacciones reales contra DynamoDB Local. Ver `npm run test:dynamo`.
import { beforeAll, describe, expect, it } from 'vitest'
import { CreateTableCommand, DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { createDynamoStore } from '../../backend/src/store/dynamo.js'
import { createRoom, createWorld, split } from '../helpers.js'

const endpoint = process.env.DYNAMO_ENDPOINT

describe.skipIf(!endpoint)('DynamoDB', () => {
  const tableName = `test-${Date.now()}`
  let store
  beforeAll(async () => {
    const client = new DynamoDBClient({ endpoint, region: 'local', credentials: { accessKeyId: 'local', secretAccessKey: 'local' } })
    await client.send(new CreateTableCommand({
      TableName: tableName, BillingMode: 'PAY_PER_REQUEST',
      AttributeDefinitions: [{ AttributeName: 'pk', AttributeType: 'S' }, { AttributeName: 'sk', AttributeType: 'S' }],
      KeySchema: [{ AttributeName: 'pk', KeyType: 'HASH' }, { AttributeName: 'sk', KeyType: 'RANGE' }],
    }))
    store = createDynamoStore({ tableName, client })
  })

  it('20 jugadores: votos y cierres concurrentes, puntos una sola vez y partida completa', async () => {
    const room = await createRoom(createWorld({ store }), 20)
    await room.asHost('startMatch')
    await room.choose()
    const { round, deadlineAt } = await room.state()
    await Promise.all(Object.entries(split(room.ids, 13)).map(([id, c]) => room.vote(id, c, round.id)))
    expect(await store.listActions(room.roomId, round.id)).toHaveLength(20)
    room.clock.now = deadlineAt
    await expect(room.vote(room.ids[0], 'B', round.id)).rejects.toMatchObject({ code: 'CLOSED' })
    await Promise.all(room.ids.slice(0, 10).map((id) => room.as(id, 'tick')))
    const counts = await room.expire()
    expect(counts.round.result.counts).toEqual({ A: 13, B: 7 })
    await Promise.all(Array.from({ length: 5 }, () => room.asHost('advance', { roundId: round.id, phase: 'REVEAL_COUNTS' })))
    const scored = await room.state()
    expect(scored.players.reduce((sum, p) => sum + p.nightPoints, 0)).toBe(room.ids.indexOf(round.strategistId) < 13 ? 165 : 130)

    let state = await room.next()
    while (state.phase === 'SELECTING') {
      const alive = await room.alive()
      await room.playVote(split(alive, Math.floor(alive.length / 2) + 1))
      state = await room.next()
    }
    expect(state.round.purpose).toBe('FINAL')
    const [a, b] = state.round.contenders
    await room.playNumeric({ [a]: 0, [b]: 3 })
    expect(await room.next()).toMatchObject({ phase: 'MATCH_END', winnerId: a })
  }, 60000)

  it('cuenta intentos por ventana', async () => {
    const at = Date.now()
    expect(await store.hitRate('t', 600, at)).toBe(1)
    expect(await store.hitRate('t', 600, at)).toBe(2)
  })
})
