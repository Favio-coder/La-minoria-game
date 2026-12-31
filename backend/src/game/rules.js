// Reglas puras del juego. Sin reloj, sin azar propio, sin acceso a datos.

export const POINTS = {
  survive: 10,
  strategist: 10,
  perElimination: 5,
  eliminationCap: 25,
  win: 50,
  prediction: 5,
}

export const MIN_VOTES = 2
export const STREAK_FOR_TIEBREAK = 2

/** Cuenta los votos válidos. `votes` es { playerId: 'A' | 'B' }. */
export function countVotes(votes) {
  const counts = { A: 0, B: 0 }
  for (const choice of Object.values(votes)) counts[choice] += 1
  return counts
}

/** Opción minoritaria, o null si hay empate o unanimidad. */
export function minorityOption({ A, B }) {
  if (A === B || A === 0 || B === 0) return null
  return A < B ? 'A' : 'B'
}

/** Resuelve un turno de votación entre los jugadores vivos. */
export function resolveVote({ alive, votes }) {
  const valid = Object.fromEntries(Object.entries(votes).filter(([id]) => alive.includes(id)))
  const counts = countVotes(valid)
  if (counts.A + counts.B < MIN_VOTES) {
    return { outcome: 'INVALID', counts, minority: null, byMinority: [], byInactivity: [], survivors: alive }
  }
  const minority = minorityOption(counts)
  const byInactivity = alive.filter((id) => !(id in valid))
  const byMinority = minority ? alive.filter((id) => valid[id] === minority) : []
  const out = new Set([...byInactivity, ...byMinority])
  let outcome = 'MINORITY'
  if (!minority) outcome = counts.A === counts.B ? 'TIE' : 'UNANIMOUS'
  return { outcome, counts, minority, byMinority, byInactivity, survivors: alive.filter((id) => !out.has(id)) }
}

const distances = (answers, correct) =>
  Object.entries(answers).map(([id, value]) => ({ id, distance: Math.abs(value - correct) }))

/** Quienes están a la mayor distancia de la respuesta. */
export function farthest(answers, correct) {
  const list = distances(answers, correct)
  const max = Math.max(...list.map((d) => d.distance))
  return list.filter((d) => d.distance === max).map((d) => d.id)
}

/** Quienes están a la menor distancia de la respuesta. */
export function nearest(answers, correct) {
  const list = distances(answers, correct)
  const min = Math.min(...list.map((d) => d.distance))
  return list.filter((d) => d.distance === min).map((d) => d.id)
}

/**
 * Resuelve una pregunta numérica.
 * TIEBREAK: cae el más lejano. FINAL y NIGHT: gana el más cercano.
 * Quien no responde pierde por inactividad.
 */
export function resolveNumeric({ purpose, contenders, answers, correct }) {
  const valid = Object.fromEntries(Object.entries(answers).filter(([id]) => contenders.includes(id)))
  const answered = Object.keys(valid)
  const missing = contenders.filter((id) => !(id in valid))
  const base = { loserIds: [], byInactivity: [], tiedIds: [], winnerId: null }
  const minimum = purpose === 'TIEBREAK' && contenders.length > 2 ? 2 : 1
  if (answered.length < minimum) return { ...base, outcome: 'INVALID' }

  if (purpose === 'TIEBREAK') {
    if (missing.length) return { ...base, outcome: 'RESOLVED', byInactivity: missing }
    const far = farthest(valid, correct)
    if (far.length > 1) return { ...base, outcome: 'TIE', tiedIds: far }
    return { ...base, outcome: 'RESOLVED', loserIds: far }
  }

  const near = nearest(valid, correct)
  if (near.length > 1) return { ...base, outcome: 'TIE', tiedIds: near, byInactivity: missing }
  return {
    ...base,
    outcome: 'RESOLVED',
    winnerId: near[0],
    byInactivity: missing,
    loserIds: answered.filter((id) => id !== near[0]),
  }
}

/**
 * Puntos de un turno. Devuelve [{ playerId, reason, points }].
 * Una ronda sin bajas no está resuelta y no otorga puntos.
 */
export function scoreRound({ survivors, eliminated, strategistId = null, strategistChose = false, minorityCount = 0 }) {
  if (!eliminated.length) return []
  const entries = survivors.map((playerId) => ({ playerId, reason: 'SURVIVE', points: POINTS.survive }))
  if (strategistId && strategistChose && survivors.includes(strategistId)) {
    entries.push({ playerId: strategistId, reason: 'STRATEGIST', points: POINTS.strategist })
    const bonus = Math.min(minorityCount * POINTS.perElimination, POINTS.eliminationCap)
    if (bonus) entries.push({ playerId: strategistId, reason: 'ELIMINATIONS', points: bonus })
  }
  if (survivors.length === 1) entries.push({ playerId: survivors[0], reason: 'WIN', points: POINTS.win })
  return entries
}

/** Aciertos de los fantasmas: la opción más votada es la superviviente. */
export function scorePredictions(predictions, counts) {
  if (counts.A === counts.B) return []
  const surviving = counts.A > counts.B ? 'A' : 'B'
  return Object.entries(predictions)
    .filter(([, choice]) => choice === surviving)
    .map(([playerId]) => ({ playerId, reason: 'PREDICTION', points: POINTS.prediction }))
}

/** Siguiente paso después de revelar un turno. */
export function nextStep({ aliveCount, streak }) {
  if (aliveCount <= 1) return 'MATCH_END'
  if (aliveCount === 2) return 'FINAL'
  return streak >= STREAK_FOR_TIEBREAK ? 'TIEBREAK' : 'SELECTING'
}

/** Candidatos a estratega. Reinicia el ciclo si todos los vivos ya lo fueron. */
export function strategistPool(alive, used) {
  const fresh = alive.filter((id) => !used.includes(id))
  return fresh.length ? { pool: fresh, reset: false } : { pool: alive, reset: true }
}

/** Clasificación con puestos compartidos. `key` es nightPoints o spectatorPoints. */
export function ranking(players, key = 'nightPoints') {
  const sorted = [...players].sort((a, b) => b[key] - a[key] || a.name.localeCompare(b.name, 'es'))
  return sorted.map((p) => ({
    id: p.id,
    points: p[key],
    rank: 1 + sorted.filter((other) => other[key] > p[key]).length,
  }))
}

/** Empatados en el primer puesto (uno solo si hay líder único). */
export function leaders(players) {
  return ranking(players).filter((r) => r.rank === 1).map((r) => r.id)
}
