import { describe, expect, it } from 'vitest'
import { createRoom, createWorld, split } from '../helpers.js'

const code = (value) => expect.objectContaining({ code: value })
const start = async (n) => {
  const room = await createRoom(createWorld(), n)
  await room.asHost('startMatch')
  return room
}

describe('registro y sala', () => {
  it('rechaza nombres repetidos sin distinguir tildes ni mayúsculas', async () => {
    const room = await createRoom(createWorld(), 0)
    const join = (device, name) => room.call(device, 'joinRoom', { code: room.code, name, avatar: 'robot', consent: true })
    await join('a', 'Tío Jorge')
    await expect(join('b', ' TIO  JORGE ')).rejects.toEqual(code('NAME_TAKEN'))
    await expect(join('b', '<script>')).rejects.toEqual(code('BAD_NAME'))
  })
  it('exige consentimiento, mínimo 5 y máximo 20', async () => {
    const room = await createRoom(createWorld(), 4)
    await expect(room.call('x', 'joinRoom', { code: room.code, name: 'X', avatar: 'robot', consent: false })).rejects.toEqual(code('CONSENT'))
    await expect(room.asHost('startMatch')).rejects.toEqual(code('NOT_ENOUGH'))
    const full = await createRoom(createWorld(), 20)
    await expect(full.call('x', 'joinRoom', { code: full.code, name: 'X', avatar: 'robot', consent: true })).rejects.toEqual(code('FULL'))
  })
  it('edita y retira en la espera, no durante la partida', async () => {
    const room = await createRoom(createWorld(), 6)
    await room.asHost('updateProfile', { playerId: room.ids[0], name: 'Abuela', avatar: 'gato' })
    await room.asHost('removePlayer', { playerId: room.ids[5] })
    expect((await room.state()).players.map((p) => p.name)).toEqual(['Abuela', 'Jugador 2', 'Jugador 3', 'Jugador 4', 'Jugador 5'])
    await room.asHost('startMatch')
    await expect(room.asHost('removePlayer', { playerId: room.ids[1] })).rejects.toEqual(code('BAD_PHASE'))
  })
  it('quien llega tarde observa y entra en la siguiente partida', async () => {
    const room = await start(5)
    const late = await room.call('late', 'joinRoom', { code: room.code, name: 'Tarde', avatar: 'robot', consent: true })
    expect(late.state.players.at(-1).status).toBe('waiting')
    expect(await room.alive()).toHaveLength(5)
  })
  it('limita los intentos de adivinar códigos privados', async () => {
    const room = await createRoom(createWorld(), 1)
    const guess = () => room.call('intruso', 'claimProfile', { code: room.code, accessCode: 'AAAA2222', consent: true })
    for (let i = 0; i < 10; i += 1) await expect(guess()).rejects.toEqual(code('BAD_SECRET'))
    await expect(guess()).rejects.toEqual(code('RATE_LIMIT'))
  })
  it('las categorías deshabilitadas no se ofrecen', async () => {
    const room = await createRoom(createWorld(), 5)
    await room.asHost('updateConfig', { config: { categories: ['comida', 'viajes'] } })
    await room.asHost('startMatch')
    const { strategistId } = (await room.state()).round
    const { offers } = (await room.as(strategistId, 'getRoomState')).mine
    expect(new Set(offers.map((o) => o.id)).size).toBe(4)
    expect(offers.every((o) => ['comida', 'viajes'].includes(o.category))).toBe(true)
    expect(offers).toHaveLength(4)
  })
})

describe('votación', () => {
  it('cuenta el último voto antes del cierre y rechaza los posteriores', async () => {
    const room = await start(5)
    await room.choose()
    const { round, deadlineAt } = await room.state()
    for (const [id, c] of Object.entries(split(room.ids, 3))) await room.vote(id, c, round.id)
    await room.vote(room.ids[4], 'A', round.id)
    room.clock.now = deadlineAt
    await expect(room.vote(room.ids[0], 'B', round.id)).rejects.toEqual(code('CLOSED'))
    await room.expire()
    await expect(room.vote(room.ids[0], 'B', round.id)).rejects.toEqual(code('CLOSED'))
    expect((await room.expire()).round.result.counts).toEqual({ A: 4, B: 1 })
  })
  it('no cierra antes del plazo aunque alguien lo pida', async () => {
    const room = await start(5)
    await room.choose()
    expect((await room.as(room.ids[0], 'tick')).state.phase).toBe('VOTING')
  })
  it('si el estratega no elige, el servidor escoge y no hay bono', async () => {
    const room = await start(5)
    expect(await room.expire()).toMatchObject({ phase: 'VOTING', round: { auto: true } })
    const { strategistId } = (await room.state()).round
    const others = room.ids.filter((id) => id !== strategistId)
    await room.playVote(split([strategistId, ...others], 3))
    expect(await room.points(strategistId)).toBe(10)
  })
  it('elimina por inactividad y avisa por separado', async () => {
    const room = await start(6)
    const s = await room.playVote(split(room.ids.slice(0, 5), 3))
    expect(s.round.result).toMatchObject({ byMinority: room.ids.slice(3, 5), byInactivity: [room.ids[5]] })
  })
  it('con un solo voto pausa sin puntos ni bajas y luego repite', async () => {
    const room = await start(5)
    expect(await room.playVote({ [room.ids[0]]: 'A' })).toMatchObject({ phase: 'PAUSED', pauseReason: 'CONNECTIVITY', streak: 0 })
    expect(await room.alive()).toHaveLength(5)
    expect(await room.points(room.ids[0])).toBe(0)
    expect((await room.asHost('resume')).state.phase).toBe('SELECTING')
  })
  it('la pausa conserva fase y tiempo restante', async () => {
    const room = await start(5)
    await room.choose()
    room.clock.now += 5000
    expect((await room.asHost('pause')).state).toMatchObject({ phase: 'PAUSED', pausedFrom: 'VOTING', remainingMs: 10000 })
    room.clock.now += 60000
    const { round } = await room.state()
    await expect(room.vote(room.ids[0], 'A', round.id)).rejects.toEqual(code('CLOSED'))
    const { state } = await room.asHost('resume')
    expect(state).toMatchObject({ phase: 'VOTING', deadlineAt: room.clock.now + 10000 })
  })
})

describe('desempates y duelo', () => {
  it('dos turnos sin bajas activan el desempate; cae el más lejano y los demás suman 10', async () => {
    const room = await start(6)
    await room.playVote(split(room.ids, 3))
    expect((await room.next()).phase).toBe('SELECTING')
    await room.playVote(split(room.ids, 6))
    expect(await room.next()).toMatchObject({ phase: 'NUMERIC', round: { purpose: 'TIEBREAK' } })
    const [a, b, c, d, e, f] = room.ids
    const tied = await room.playNumeric({ [a]: 0, [b]: 1, [c]: 2, [d]: 3, [e]: 7, [f]: -7 })
    expect(tied.round.result).toMatchObject({ outcome: 'TIE', tiedIds: [e, f], estimates: null })
    expect((await room.next()).round.contenders).toEqual([e, f])
    await expect(room.as(a, 'submitEstimate', { roundId: (await room.state()).round.id, value: 1 })).rejects.toEqual(code('FORBIDDEN'))
    const done = await room.playNumeric({ [e]: 1, [f]: 9 })
    expect(done.round.result.eliminated).toEqual([f])
    expect(await room.points(a)).toBe(10)
    expect(await room.points(f)).toBe(0)
    expect(await room.next()).toMatchObject({ phase: 'SELECTING', streak: 0 })
  })
  it('una falta en el duelo recibe una segunda oportunidad y luego pierde', async () => {
    const room = await start(5)
    await room.playVote(split(room.ids, 3))
    await room.next()
    await room.playVote(split(room.ids.slice(0, 3), 2))
    const [a, b] = room.ids
    expect(await room.next()).toMatchObject({ phase: 'NUMERIC', round: { purpose: 'FINAL', contenders: [a, b] } })
    const { round } = await room.state()
    await room.as(a, 'submitEstimate', { roundId: round.id, value: 5 })
    expect(await room.expire()).toMatchObject({ phase: 'NUMERIC', round: { grace: true, id: round.id } })
    await room.expire()
    expect((await room.expire()).round.result).toMatchObject({ winnerId: a, byInactivity: [b] })
    expect((await room.next()).winnerId).toBe(a)
  })
  it('si nadie responde el duelo se pausa y se repite con otra pregunta', async () => {
    const room = await start(5)
    await room.playVote(split(room.ids, 3)); await room.next()
    await room.playVote(split(room.ids.slice(0, 3), 2)); await room.next()
    const before = (await room.raw()).round.questionId
    expect((await room.playNumeric({})).phase).toBe('PAUSED')
    expect((await room.asHost('resume')).state.round.purpose).toBe('FINAL')
    expect((await room.raw()).round.questionId).not.toBe(before)
  })
})

describe('partida y noche completas', () => {
  /** Juega una partida que gana `winner`. */
  async function playMatch(room, winner) {
    await room.asHost('startMatch')
    const order = [winner, ...room.ids.filter((id) => id !== winner)]
    await room.playVote(split(order, 3)); await room.next()
    await room.playVote(split(order.slice(0, 3), 2)); await room.next()
    await room.playNumeric({ [order[0]]: 0, [order[1]]: 5 })
    return room.next()
  }

  it('tres partidas: conserva puntos, restaura vidas y corona al campeón', async () => {
    const room = await createRoom(createWorld(), 5)
    let last = 0
    for (let n = 1; n <= 3; n += 1) {
      const end = await playMatch(room, room.ids[0])
      expect(end).toMatchObject({ phase: 'MATCH_END', matchNumber: n, winnerId: room.ids[0] })
      const points = await room.points(room.ids[0])
      expect(points).toBeGreaterThanOrEqual(last + 80)
      last = points
      if (n < 3) {
        const lobby = (await room.asHost('nextMatch')).state
        expect(lobby.players.every((p) => p.status === 'alive')).toBe(true)
      }
    }
    await expect(room.asHost('nextMatch')).rejects.toEqual(code('NIGHT_OVER'))
    expect((await room.asHost('endNight')).state).toMatchObject({ phase: 'NIGHT_END', nightWinnerIds: [room.ids[0]] })
    expect((await room.raw()).nightUsed.length).toBe(new Set((await room.raw()).nightUsed).size)
    expect((await room.asHost('nextMatch')).state.players[0].nightPoints).toBe(0)
  })

  it('un empate en la cima se resuelve con un duelo que no altera puntos', async () => {
    const room = await createRoom(createWorld(), 5)
    await playMatch(room, room.ids[0])
    const raw = await room.raw()
    raw.players[0].nightPoints = raw.players[1].nightPoints = 200
    await room.store.putState({ ...raw, version: raw.version + 1 }, raw.version)
    const duel = (await room.asHost('endNight')).state
    expect(duel.round).toMatchObject({ purpose: 'NIGHT' })
    expect([...duel.round.contenders].sort()).toEqual(room.ids.slice(0, 2).sort())
    await room.playNumeric({ [room.ids[0]]: 9, [room.ids[1]]: 1 })
    expect(await room.next()).toMatchObject({ phase: 'NIGHT_END', nightWinnerIds: [room.ids[1]] })
    expect(await room.points(room.ids[1])).toBe(200)
  })

  it('anular restaura vidas y puntos, y guarda el motivo', async () => {
    const room = await start(5)
    await room.playVote(split(room.ids, 3))
    expect(await room.alive()).toHaveLength(3)
    await expect(room.asHost('voidRound', { reason: '' })).rejects.toEqual(code('BAD_REASON'))
    const { state } = await room.asHost('voidRound', { reason: 'Se cayó el wifi' })
    expect(state).toMatchObject({ phase: 'SELECTING', lastVoid: { reason: 'Se cayó el wifi', turn: 1 } })
    expect(state.players.every((p) => p.status === 'alive' && p.nightPoints === 0)).toBe(true)
  })
})

describe('concurrencia', () => {
  it('diez cierres simultáneos dan un solo resultado y puntos sin duplicar', async () => {
    const room = await start(20)
    await room.choose()
    const { round, deadlineAt } = await room.state()
    await Promise.all(Object.entries(split(room.ids, 13)).map(([id, c]) => room.vote(id, c, round.id)))
    room.clock.now = deadlineAt
    await Promise.all(room.ids.slice(0, 10).map((id) => room.as(id, 'tick')))
    expect((await room.state()).phase).toBe('CLOSED')
    await room.expire()
    const s = await room.state()
    await Promise.all(Array.from({ length: 10 }, () => room.asHost('advance', { roundId: s.round.id, phase: s.phase })))
    const after = await room.state()
    expect(after.phase).toBe('REVEAL_RESULT')
    expect(room.store.results.size).toBe(1)
    for (const p of after.players) {
      const chose = p.id === round.strategistId
      expect(p.nightPoints).toBe(room.ids.indexOf(p.id) >= 13 ? 0 : chose ? 45 : 10)
    }
  })
  it('20 ingresos simultáneos quedan registrados', async () => {
    const room = await createRoom(createWorld(), 0)
    await Promise.all(Array.from({ length: 20 }, (_, i) =>
      room.call(`z${i}`, 'joinRoom', { code: room.code, name: `N${i}`, avatar: 'robot', consent: true })))
    expect((await room.state()).players).toHaveLength(20)
  })
})
