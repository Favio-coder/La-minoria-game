import { describe, expect, it } from 'vitest'
import { createRoom, createWorld, split } from '../helpers.js'
import { getQuestion } from '../../backend/src/game/engine.js'

const code = (value) => expect.objectContaining({ code: value })

describe('autorización', () => {
  it('un jugador no puede usar las operaciones del anfitrión', async () => {
    const room = await createRoom(createWorld(), 5)
    for (const [op, args] of [['startMatch'], ['pause'], ['resume'], ['nextMatch'], ['endNight'], ['voidRound', { reason: 'trampa' }],
      ['advance', { roundId: 'x', phase: 'x' }], ['removePlayer'], ['updateConfig', { config: {} }], ['addProfile', { name: 'Z', avatar: 'robot' }], ['resetProfileCode']]) {
      await expect(room.as(room.ids[0], op, args), op).rejects.toEqual(code('FORBIDDEN'))
    }
  })
  it('no se puede votar por otro, ni siquiera el anfitrión', async () => {
    const room = await createRoom(createWorld(), 5)
    await room.asHost('startMatch')
    await room.choose()
    const { round } = await room.state()
    const vote = { roomId: room.roomId, playerId: room.ids[0], roundId: round.id, choice: 'A' }
    await expect(room.call('d2', 'castVote', vote)).rejects.toEqual(code('FORBIDDEN'))
    await expect(room.call('host', 'castVote', vote)).rejects.toEqual(code('FORBIDDEN'))
  })
  it('aísla las salas en consultas, suscripciones y anfitriones', async () => {
    const world = createWorld()
    const one = await createRoom(world, 5)
    const two = await createRoom(world, 0, { host: 'host2' })
    for (const op of ['getRoomState', 'onRoomEvent', 'tick', 'heartbeat']) {
      await expect(two.call('host2', op, { roomId: one.roomId }), op).rejects.toEqual(code('FORBIDDEN'))
    }
    await expect(two.call('host2', 'startMatch', { roomId: one.roomId })).rejects.toEqual(code('FORBIDDEN'))
    await expect(world.call('d1', 'onRoomEvent', { roomId: one.roomId })).resolves.toBeNull()
  })
  it('recuperar el anfitrión exige su clave, no el código de sala', async () => {
    const room = await createRoom(createWorld(), 0)
    const recover = (hostSecret) => room.call('nuevo', 'recoverHost', { code: room.code, hostSecret })
    await expect(recover(room.code)).rejects.toEqual(code('BAD_SECRET'))
    expect((await recover(room.hostSecret)).mine.isHost).toBe(true)
  })
})

describe('perfiles compartidos y reconexión', () => {
  it('un celular vota de forma independiente con dos perfiles', async () => {
    const room = await createRoom(createWorld(), 4)
    const { secret, state } = await room.asHost('addProfile', { name: 'Abuela', avatar: 'abuela' })
    const abuela = state.players.at(-1).id
    await expect(room.asHost('startMatch')).rejects.toEqual(code('UNLINKED'))
    const claim = (device, accessCode) => room.call(device, 'claimProfile', { code: room.code, accessCode, consent: true })
    const linked = await claim('d1', secret)
    expect(linked.mine.playerIds).toEqual([room.ids[0], abuela])
    await expect(claim('host', secret)).rejects.toEqual(code('BAD_SECRET'))
    await room.asHost('startMatch')
    await room.expire()
    const roundId = (await room.state()).round.id
    const as = (op, args) => room.call('d1', op, { roomId: room.roomId, roundId, ...args })
    await as('castVote', { playerId: room.ids[0], choice: 'A' })
    await as('castVote', { playerId: abuela, choice: 'B' })
    expect((await as('getRoomState')).mine.actions).toEqual({ [room.ids[0]]: 'A', [abuela]: 'B' })
  })
  it('al reconectar en otro celular recupera identidad, estado y voto', async () => {
    const room = await createRoom(createWorld(), 5)
    await room.asHost('startMatch')
    await room.choose()
    await room.vote(room.ids[0], 'B', (await room.state()).round.id)
    const back = await room.call('otro', 'claimProfile', { code: room.code, accessCode: room.secrets[0], consent: true })
    expect(back.mine).toMatchObject({ playerIds: [room.ids[0]], actions: { [room.ids[0]]: 'B' } })
    await expect(room.as(room.ids[0], 'getRoomState')).rejects.toEqual(code('FORBIDDEN'))
  })
  it('la presencia cambia cuando un dispositivo deja de dar señales', async () => {
    const room = await createRoom(createWorld(), 2)
    room.clock.now += 101_000
    await room.as(room.ids[0], 'heartbeat')
    expect((await room.state()).players.map((p) => p.connected)).toEqual([true, false])
  })
})

describe('modo fantasma', () => {
  it('el eliminado predice, no vota y puntúa aparte', async () => {
    const room = await createRoom(createWorld(), 6)
    await room.asHost('startMatch')
    await room.playVote(split(room.ids, 4))
    await room.next()
    await room.choose()
    const ghost = room.ids[5]
    const roundId = (await room.state()).round.id
    await expect(room.vote(ghost, 'A', roundId)).rejects.toEqual(code('FORBIDDEN'))
    await expect(room.as(room.ids[0], 'castPrediction', { roundId, choice: 'A' })).rejects.toEqual(code('FORBIDDEN'))
    await room.as(ghost, 'castPrediction', { roundId, choice: 'A' })
    const s = await room.playVote(split(room.ids.slice(0, 4), 3))
    expect(s.round.result.counts).toEqual({ A: 3, B: 1 })
    expect(s.players.find((p) => p.id === ghost)).toMatchObject({ spectatorPoints: 5, nightPoints: 0, status: 'dead' })
    await expect(room.as(ghost, 'castPrediction', { roundId, choice: 'B' })).rejects.toEqual(code('CLOSED'))
  })
})

describe('privacidad', () => {
  it('ningún evento ni consulta filtra datos antes de revelarlos', async () => {
    const room = await createRoom(createWorld(), 5)
    await room.asHost('startMatch')
    const { round } = await room.state()
    const raw = await room.raw()
    // Las ofertas solo llegan al estratega.
    expect((await room.asHost('getRoomState')).mine.offers).toEqual([])
    expect((await room.as(round.strategistId, 'getRoomState')).mine.offers).toHaveLength(4)
    for (const id of raw.round.offers) expect(JSON.stringify(room.events)).not.toContain(id)

    await room.choose()
    const eventsBefore = room.events.length
    for (const [id, c] of Object.entries(split(room.ids, 3))) await room.vote(id, c, round.id)
    expect(room.events).toHaveLength(eventsBefore)
    expect((await room.asHost('getRoomState')).mine.actions).toEqual({})

    // Cierre y suspenso: el resultado ya existe en el servidor pero no se entrega.
    const closed = await room.expire()
    expect(closed.phase).toBe('CLOSED')
    expect(closed.round.result).toBeNull()
    expect((await room.raw()).round.result.counts).toEqual({ A: 3, B: 2 })
    expect(closed.players.every((p) => p.status === 'alive' && p.nightPoints === 0)).toBe(true)

    const counts = await room.expire()
    expect(Object.keys(counts.round.result).sort()).toEqual(['counts', 'minority', 'outcome'])
    await room.next(); await room.next()
    await room.playVote(split(room.ids.slice(0, 3), 2))
    const duel = await room.next()
    expect(duel.phase).toBe('NUMERIC')
    expect(duel.round.question).toEqual({ text: expect.any(String), unit: expect.any(String) })
    const { questionId } = (await room.raw()).round
    const guess = getQuestion(questionId).answer + 12345678
    await room.as(room.ids[0], 'submitEstimate', { roundId: duel.round.id, value: guess })
    await room.as(room.ids[1], 'submitEstimate', { roundId: duel.round.id, value: 1 })
    const suspense = await room.expire()
    expect(suspense.round.result).toBeNull()
    expect(JSON.stringify(room.events)).not.toContain(String(guess))
    expect((await room.expire()).round.result.answer).toBe(getQuestion(questionId).answer)

    const everything = JSON.stringify(room.events)
    for (const secret of ['codeHash', 'hostSecret', 'device', 'hostIdentity', '"offers"', 'questionId', ...room.secrets]) {
      expect(everything).not.toContain(secret)
    }
  })
})
