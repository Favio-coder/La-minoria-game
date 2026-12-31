import { describe, expect, it } from 'vitest'
import {
  farthest, leaders, minorityOption, nearest, nextStep, ranking, resolveNumeric, resolveVote,
  scorePredictions, scoreRound, strategistPool,
} from '../../backend/src/game/rules.js'

const ids = (n) => Array.from({ length: n }, (_, i) => `p${i + 1}`)
const votes = (a, b) => Object.fromEntries(ids(a + b).map((id, i) => [id, i < a ? 'A' : 'B']))
const total = (entries, id) => entries.filter((e) => e.playerId === id).reduce((sum, e) => sum + e.points, 0)

describe('minoría', () => {
  it('3/2 elimina exactamente a los dos de la minoría', () => {
    const r = resolveVote({ alive: ids(5), votes: votes(3, 2) })
    expect(r).toMatchObject({ outcome: 'MINORITY', minority: 'B', byMinority: ['p4', 'p5'], byInactivity: [] })
    expect(r.survivors).toEqual(['p1', 'p2', 'p3'])
  })
  it('2/2 es empate y nadie cae', () => {
    expect(resolveVote({ alive: ids(4), votes: votes(2, 2) })).toMatchObject({ outcome: 'TIE', byMinority: [], survivors: ids(4) })
  })
  it('la unanimidad no elimina', () => {
    expect(resolveVote({ alive: ids(5), votes: votes(5, 0) })).toMatchObject({ outcome: 'UNANIMOUS', byMinority: [] })
    expect(minorityOption({ A: 0, B: 4 })).toBeNull()
  })
  it('quien no vota cae por inactividad y se informa aparte', () => {
    expect(resolveVote({ alive: ids(6), votes: votes(3, 2) })).toMatchObject({ byMinority: ['p4', 'p5'], byInactivity: ['p6'] })
  })
  it('con menos de dos votos el turno es inválido', () => {
    expect(resolveVote({ alive: ids(5), votes: {} }).outcome).toBe('INVALID')
    expect(resolveVote({ alive: ids(5), votes: { p1: 'A' } })).toMatchObject({ outcome: 'INVALID', survivors: ids(5) })
  })
  it('ignora votos de quien no está vivo', () => {
    expect(resolveVote({ alive: ['p1', 'p2', 'p3'], votes: { ...votes(2, 1), x: 'B', y: 'B' } }).counts).toEqual({ A: 2, B: 1 })
  })
})

describe('puntuación', () => {
  it('ejemplo 13/7: el estratega suma 45 y los demás 10', () => {
    const r = resolveVote({ alive: ids(20), votes: votes(13, 7) })
    const entries = scoreRound({ survivors: r.survivors, eliminated: r.byMinority, strategistId: 'p1', strategistChose: true, minorityCount: 7 })
    expect(total(entries, 'p1')).toBe(45)
    expect(total(entries, 'p2')).toBe(10)
    expect(total(entries, 'p20')).toBe(0)
  })
  it('el bono por eliminaciones nunca supera 25', () => {
    for (let n = 1; n < 20; n += 1) {
      const entries = scoreRound({ survivors: ['a', 'b'], eliminated: ids(n), strategistId: 'a', strategistChose: true, minorityCount: n })
      expect(entries.find((e) => e.reason === 'ELIMINATIONS').points).toBe(Math.min(n * 5, 25))
    }
  })
  it('sin elección propia no hay bono de estratega', () => {
    expect(total(scoreRound({ survivors: ['a', 'b'], eliminated: ['c'], strategistId: 'a', strategistChose: false, minorityCount: 1 }), 'a')).toBe(10)
  })
  it('la inactividad no cuenta para el bono', () => {
    expect(total(scoreRound({ survivors: ['a', 'b'], eliminated: ['c'], strategistId: 'a', strategistChose: true, minorityCount: 0 }), 'a')).toBe(20)
  })
  it('una ronda sin bajas no da puntos', () => {
    expect(scoreRound({ survivors: ids(4), eliminated: [], strategistId: 'p1', strategistChose: true })).toEqual([])
  })
  it('el último vivo suma 10 y 50', () => {
    expect(total(scoreRound({ survivors: ['a'], eliminated: ['b'] }), 'a')).toBe(60)
  })
  it('las predicciones acertadas valen 5 y en empate nadie puntúa', () => {
    expect(scorePredictions({ g1: 'A', g2: 'B' }, { A: 3, B: 1 })).toEqual([{ playerId: 'g1', reason: 'PREDICTION', points: 5 }])
    expect(scorePredictions({ g1: 'A' }, { A: 2, B: 2 })).toEqual([])
  })
})

describe('preguntas numéricas', () => {
  it('calcula el más lejano y el más cercano', () => {
    expect(farthest({ a: 1, b: 9, c: 5 }, 4)).toEqual(['b'])
    expect(nearest({ carlos: 9500, valeria: 10200 }, 10080)).toEqual(['valeria'])
  })
  it('desempate: cae el más lejano', () => {
    expect(resolveNumeric({ purpose: 'TIEBREAK', contenders: ['a', 'b', 'c'], answers: { a: 1, b: 9, c: 5 }, correct: 4 }))
      .toMatchObject({ outcome: 'RESOLVED', loserIds: ['b'] })
  })
  it('desempate: solo repiten los empatados en la mayor distancia', () => {
    expect(resolveNumeric({ purpose: 'TIEBREAK', contenders: ['a', 'b', 'c'], answers: { a: 0, b: 8, c: 5 }, correct: 4 }))
      .toMatchObject({ outcome: 'TIE', tiedIds: ['a', 'b'] })
  })
  it('duelo final: gana el más cercano; a igual distancia se repite', () => {
    const duel = { purpose: 'FINAL', contenders: ['a', 'b'], correct: 100 }
    expect(resolveNumeric({ ...duel, answers: { a: 90, b: 130 } })).toMatchObject({ winnerId: 'a', loserIds: ['b'] })
    expect(resolveNumeric({ ...duel, answers: { a: 90, b: 110 } })).toMatchObject({ outcome: 'TIE', tiedIds: ['a', 'b'] })
  })
  it('sin respuesta se pierde; si nadie responde es inválido', () => {
    const duel = { purpose: 'FINAL', contenders: ['a', 'b'], correct: 100 }
    expect(resolveNumeric({ ...duel, answers: { b: 1 } })).toMatchObject({ winnerId: 'b', byInactivity: ['a'] })
    expect(resolveNumeric({ ...duel, answers: {} }).outcome).toBe('INVALID')
    expect(resolveNumeric({ purpose: 'TIEBREAK', contenders: ['a', 'b', 'c'], answers: { a: 1 }, correct: 1 }).outcome).toBe('INVALID')
  })
})

describe('flujo y clasificación', () => {
  it('decide el siguiente paso', () => {
    expect(nextStep({ aliveCount: 5, streak: 1 })).toBe('SELECTING')
    expect(nextStep({ aliveCount: 5, streak: 2 })).toBe('TIEBREAK')
    expect(nextStep({ aliveCount: 2, streak: 0 })).toBe('FINAL')
    expect(nextStep({ aliveCount: 1, streak: 0 })).toBe('MATCH_END')
  })
  it('prioriza a quienes no fueron estrategas y reinicia el ciclo', () => {
    expect(strategistPool(['a', 'b', 'c'], ['a'])).toEqual({ pool: ['b', 'c'], reset: false })
    expect(strategistPool(['a', 'b'], ['a', 'b', 'c'])).toEqual({ pool: ['a', 'b'], reset: true })
  })
  it('comparte puesto en caso de empate', () => {
    const players = [{ id: 'a', name: 'A', nightPoints: 10 }, { id: 'b', name: 'B', nightPoints: 30 }, { id: 'c', name: 'C', nightPoints: 30 }]
    expect(ranking(players).map((r) => [r.id, r.rank])).toEqual([['b', 1], ['c', 1], ['a', 3]])
    expect(leaders(players)).toEqual(['b', 'c'])
  })
})
