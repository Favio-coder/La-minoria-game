import { createService } from '../backend/src/service.js'
import { createMemoryStore } from '../backend/src/store/memory.js'
import { getQuestion } from '../backend/src/game/engine.js'

/** Sala de prueba con reloj controlado y registro de todo lo publicado. */
export function createWorld({ store = createMemoryStore(), startAt = 1_800_000_000_000 } = {}) {
  const clock = { now: startAt }
  const events = []
  const service = createService({ store, publish: async (e) => void events.push(structuredClone(e)), now: () => clock.now })
  const call = (identity, op, args) => service.handle(op, args, { identity, ip: '10.0.0.1' })
  return { store, clock, events, service, call }
}

export async function createRoom(world, count, { host = 'host' } = {}) {
  const created = await world.call(host, 'createRoom')
  const room = { ...world, host, roomId: created.roomId, code: created.state.code, hostSecret: created.secret, ids: [], secrets: [] }
  for (let i = 1; i <= count; i += 1) {
    const joined = await world.call(`d${i}`, 'joinRoom', { code: room.code, name: `Jugador ${i}`, avatar: 'robot', consent: true })
    room.ids.push(joined.mine.playerIds[0])
    room.secrets.push(joined.secret)
  }
  room.deviceOf = (id) => `d${room.ids.indexOf(id) + 1}`
  room.asHost = (op, args) => world.call(host, op, { roomId: room.roomId, ...args })
  room.as = (id, op, args) => world.call(room.deviceOf(id), op, { roomId: room.roomId, playerId: id, ...args })
  room.state = async () => (await room.asHost('getRoomState')).state
  room.raw = () => world.store.getState(room.roomId)
  room.expire = async () => {
    world.clock.now = Math.max(world.clock.now, (await room.raw()).deadlineAt)
    return (await room.asHost('tick')).state
  }
  room.next = async () => {
    const s = await room.state()
    return (await room.asHost('advance', { roundId: s.round.id, phase: s.phase })).state
  }
  room.choose = async () => {
    const s = await room.state()
    const mine = (await room.as(s.round.strategistId, 'getRoomState')).mine
    await room.as(s.round.strategistId, 'selectQuestion', { roundId: s.round.id, questionId: mine.offers[0].id })
  }
  room.vote = (id, choice, roundId) => room.as(id, 'castVote', { roundId, choice })
  /** Juega el turno completo: `plan` es { playerId: 'A' | 'B' }. Termina en REVEAL_RESULT o PAUSED. */
  room.playVote = async (plan) => {
    if ((await room.state()).phase === 'SELECTING') await room.choose()
    const { round } = await room.state()
    await Promise.all(Object.entries(plan).map(([id, choice]) => room.vote(id, choice, round.id)))
    const closed = await room.expire()
    if (closed.phase === 'PAUSED') return closed
    await room.expire()
    return room.next()
  }
  /** Responde la pregunta numérica con `offsets` = distancia a la respuesta correcta. */
  room.playNumeric = async (offsets) => {
    const raw = await room.raw()
    const { answer } = getQuestion(raw.round.questionId)
    for (const [id, offset] of Object.entries(offsets)) {
      await room.as(id, 'submitEstimate', { roundId: raw.round.id, value: answer + offset })
    }
    let s = await room.expire()
    if (s.phase === 'NUMERIC') s = await room.expire()
    return s.phase === 'PAUSED' ? s : room.expire()
  }
  room.alive = async () => (await room.state()).players.filter((p) => p.status === 'alive').map((p) => p.id)
  room.points = async (id) => (await room.state()).players.find((p) => p.id === id).nightPoints
  return room
}

/** Reparte votos: los primeros `a` a favor de A y el resto B. */
export const split = (ids, a) => Object.fromEntries(ids.map((id, i) => [id, i < a ? 'A' : 'B']))
