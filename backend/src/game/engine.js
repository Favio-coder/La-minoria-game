// Transiciones de estado de una sala. Cada función modifica el borrador `s`
// recibido; el servicio lo guarda con una escritura condicionada a la versión.
// `ctx` = { now, random, newId } mantiene el motor determinista en pruebas.
import { DILEMMAS, CATEGORIES } from '../questions/dilemmas.js'
import { NUMERIC } from '../questions/numeric.js'
import { fail } from '../errors.js'
import {
  leaders, nextStep, resolveNumeric, resolveVote, scorePredictions, scoreRound, strategistPool,
} from './rules.js'

export const MIN_PLAYERS = 5
export const MAX_PLAYERS = 20
export const OFFER_COUNT = 4
export const GRACE_SEC = 15
export const COUNTS_SEC = 6
export const AUTO_ADVANCE_SEC = 10
const MIN_RESUME_MS = 5000

export const DEFAULT_CONFIG = {
  selectSec: 20,
  voteSec: 15,
  suspenseSec: 3,
  numericSec: 30,
  matches: 3,
  autoAdvance: false,
  categories: CATEGORIES.map((c) => c.id),
}

const dilemmaById = new Map(DILEMMAS.map((q) => [q.id, q]))
const numericById = new Map(NUMERIC.map((q) => [q.id, q]))
export const getQuestion = (id) => dilemmaById.get(id) ?? numericById.get(id)

export const aliveIds = (s) => s.players.filter((p) => p.status === 'alive').map((p) => p.id)
/** Fase real, aunque la sala esté en pausa. */
export const effectivePhase = (s) => (s.phase === 'PAUSED' ? s.paused.from : s.phase)

const pick = (list, random) => list[Math.floor(random() * list.length)]
function sample(list, count, random) {
  const copy = [...list]
  const out = []
  while (copy.length && out.length < count) out.push(...copy.splice(Math.floor(random() * copy.length), 1))
  return out
}

function enter(s, phase, ctx, seconds = null) {
  s.phase = phase
  s.deadlineAt = seconds === null ? null : ctx.now + seconds * 1000
}

// ---------- Inicio y apertura de turnos ----------

export function startMatch(s, ctx) {
  if (s.phase !== 'LOBBY') fail('BAD_PHASE', 'La partida ya comenzó.')
  if (s.players.length < MIN_PLAYERS) fail('NOT_ENOUGH', `Se necesitan al menos ${MIN_PLAYERS} jugadores.`)
  const unlinked = s.players.filter((p) => !p.device)
  if (unlinked.length) {
    fail('UNLINKED', `Falta vincular un celular para: ${unlinked.map((p) => p.name).join(', ')}.`)
  }
  for (const p of s.players) p.status = 'alive'
  s.matchNumber += 1
  s.match = { id: ctx.newId(), number: s.matchNumber, turn: 0, strategists: [], used: [], streak: 0, winnerId: null }
  openTurn(s, ctx)
}

function offerQuestions(s, ctx) {
  const free = DILEMMAS.filter((q) => !s.match.used.includes(q.id))
  const enabled = free.filter((q) => s.config.categories.includes(q.category))
  const fresh = enabled.filter((q) => !s.nightUsed.includes(q.id))
  const offers = sample(fresh, OFFER_COUNT, ctx.random)
  // Si se agotan las preguntas nuevas se amplía el grupo, sin repetir dentro de la partida.
  for (const group of [enabled, free]) {
    const rest = group.filter((q) => !offers.includes(q))
    offers.push(...sample(rest, OFFER_COUNT - offers.length, ctx.random))
  }
  return offers.map((q) => q.id)
}

function openTurn(s, ctx) {
  const { pool, reset } = strategistPool(aliveIds(s), s.match.strategists)
  const strategistId = pick(pool, ctx.random)
  s.match.strategists = reset ? [strategistId] : [...s.match.strategists, strategistId]
  s.match.turn += 1
  s.round = {
    id: ctx.newId(), kind: 'VOTE', purpose: null, strategistId, auto: false,
    offers: offerQuestions(s, ctx), questionId: null, contenders: [], grace: false, result: null, before: null,
  }
  enter(s, 'SELECTING', ctx, s.config.selectSec)
}

function markUsed(s, questionId) {
  s.round.questionId = questionId
  s.match.used.push(questionId)
  s.nightUsed.push(questionId)
}

export function selectQuestion(s, ctx, questionId, { auto = false } = {}) {
  if (!s.round.offers.includes(questionId)) fail('BAD_QUESTION', 'Esa pregunta no está entre tus opciones.')
  markUsed(s, questionId)
  s.round.auto = auto
  enter(s, 'VOTING', ctx, s.config.voteSec)
}

function openNumeric(s, ctx, purpose, contenders) {
  const free = NUMERIC.filter((q) => !s.match.used.includes(q.id))
  const fresh = free.filter((q) => !s.nightUsed.includes(q.id))
  const pool = [fresh, free, NUMERIC].find((list) => list.length)
  s.match.turn += 1
  s.round = {
    id: ctx.newId(), kind: 'NUMERIC', purpose, strategistId: null, auto: false,
    offers: [], questionId: null, contenders, grace: false, result: null, before: null,
  }
  markUsed(s, pick(pool, ctx.random).id)
  enter(s, 'NUMERIC', ctx, s.config.numericSec)
}

// ---------- Cierre, cálculo y revelación ----------

/** Primer paso del cierre: desde aquí no entra ninguna acción más. */
export function beginCount(s, ctx) {
  enter(s, 'COUNTING', ctx)
}

/** Segundo paso: fija el resultado a partir de las acciones ya cerradas. */
export function settle(s, ctx, actions) {
  const { round } = s
  const of = (type) => Object.fromEntries(actions.filter((a) => a.type === type).map((a) => [a.playerId, a.value]))

  if (round.kind === 'VOTE') {
    const result = resolveVote({ alive: aliveIds(s), votes: of('VOTE') })
    if (result.outcome === 'INVALID') return pauseForConnectivity(s)
    const eliminated = [...result.byMinority, ...result.byInactivity]
    round.result = {
      ...result,
      eliminated,
      entries: scoreRound({
        survivors: result.survivors, eliminated,
        strategistId: round.strategistId, strategistChose: !round.auto, minorityCount: result.byMinority.length,
      }),
      ghostEntries: scorePredictions(of('PREDICTION'), result.counts),
    }
    return enter(s, 'CLOSED', ctx, s.config.suspenseSec)
  }

  const answers = of('ESTIMATE')
  const missing = round.contenders.filter((id) => !(id in answers))
  if (missing.length && !round.grace) {
    round.grace = true
    return enter(s, 'NUMERIC', ctx, GRACE_SEC)
  }
  const { answer, unit } = getQuestion(round.questionId)
  const result = resolveNumeric({ purpose: round.purpose, contenders: round.contenders, answers, correct: answer })
  if (result.outcome === 'INVALID') return pauseForConnectivity(s)
  const night = round.purpose === 'NIGHT'
  const eliminated = night || result.outcome === 'TIE' ? [] : [...result.loserIds, ...result.byInactivity]
  const survivors = aliveIds(s).filter((id) => !eliminated.includes(id))
  round.result = {
    ...result, answer, unit, eliminated,
    estimates: round.purpose === 'TIEBREAK' ? null : answers,
    entries: night ? [] : scoreRound({ survivors, eliminated }),
    ghostEntries: [],
  }
  return enter(s, 'CLOSED', ctx, s.config.suspenseSec)
}

function pauseForConnectivity(s) {
  s.phase = 'PAUSED'
  s.deadlineAt = null
  s.paused = { from: 'RETRY', remainingMs: 0, reason: 'CONNECTIVITY' }
}

/** Aplica vidas y puntos una sola vez, al revelar. Devuelve el registro de auditoría. */
function applyResult(s, ctx) {
  const { round, match } = s
  const { result } = round
  round.before = {
    streak: match.streak,
    players: s.players.map(({ id, status, nightPoints, spectatorPoints, wins }) =>
      ({ id, status, nightPoints, spectatorPoints, wins })),
  }
  const byId = new Map(s.players.map((p) => [p.id, p]))
  for (const id of result.eliminated) byId.get(id).status = 'dead'
  for (const e of result.entries) {
    byId.get(e.playerId).nightPoints += e.points
    if (e.reason === 'WIN') {
      byId.get(e.playerId).wins += 1
      match.winnerId = e.playerId
    }
  }
  for (const e of result.ghostEntries) byId.get(e.playerId).spectatorPoints += e.points
  if (round.purpose === 'NIGHT') {
    if (result.winnerId) s.nightWinnerIds = [result.winnerId]
  } else if (result.eliminated.length) match.streak = 0
  else if (round.kind === 'VOTE') match.streak += 1
  enter(s, 'REVEAL_RESULT', ctx, s.config.autoAdvance ? AUTO_ADVANCE_SEC : null)
  return {
    roundId: round.id, matchId: match.id, kind: round.kind, purpose: round.purpose, outcome: result.outcome,
    counts: result.counts ?? null, eliminated: result.eliminated, entries: result.entries,
    ghostEntries: result.ghostEntries, at: ctx.now,
  }
}

function afterResult(s, ctx) {
  const { round, match } = s
  if (round.purpose === 'NIGHT') {
    if (round.result.outcome === 'TIE') return openNumeric(s, ctx, 'NIGHT', round.result.tiedIds)
    return enter(s, 'NIGHT_END', ctx)
  }
  if (round.kind === 'NUMERIC' && round.result.outcome === 'TIE') {
    return openNumeric(s, ctx, round.purpose, round.result.tiedIds)
  }
  const alive = aliveIds(s)
  const step = nextStep({ aliveCount: alive.length, streak: match.streak })
  if (step === 'MATCH_END') return enter(s, 'MATCH_END', ctx)
  if (step === 'SELECTING') return openTurn(s, ctx)
  return openNumeric(s, ctx, step, alive)
}

/** Avance de la revelación. Devuelve el registro de resultado cuando se aplica. */
export function advance(s, ctx) {
  if (s.phase === 'CLOSED' && s.round.kind === 'VOTE') return enter(s, 'REVEAL_COUNTS', ctx, COUNTS_SEC)
  if (s.phase === 'CLOSED' || s.phase === 'REVEAL_COUNTS') return applyResult(s, ctx)
  if (s.phase === 'REVEAL_RESULT') return afterResult(s, ctx)
  return fail('BAD_PHASE', 'Todavía no se puede continuar.')
}

/** Selección automática cuando el estratega no eligió a tiempo. */
export const autoSelect = (s, ctx) => selectQuestion(s, ctx, pick(s.round.offers, ctx.random), { auto: true })

// ---------- Control del anfitrión ----------

const PAUSABLE = ['SELECTING', 'VOTING', 'NUMERIC', 'CLOSED', 'REVEAL_COUNTS', 'REVEAL_RESULT']

export function pause(s, ctx) {
  if (!PAUSABLE.includes(s.phase)) fail('BAD_PHASE', 'Ahora no se puede pausar.')
  if (s.deadlineAt !== null && ctx.now >= s.deadlineAt) fail('TOO_LATE', 'El tiempo ya terminó.')
  s.paused = {
    from: s.phase,
    remainingMs: s.deadlineAt === null ? null : s.deadlineAt - ctx.now,
    reason: 'HOST',
  }
  s.phase = 'PAUSED'
  s.deadlineAt = null
}

export function resume(s, ctx) {
  if (s.phase !== 'PAUSED') fail('BAD_PHASE', 'La partida no está en pausa.')
  const { from, remainingMs } = s.paused
  s.paused = null
  if (from === 'RETRY') return repeatRound(s, ctx)
  s.phase = from
  s.deadlineAt = remainingMs === null ? null : ctx.now + Math.max(remainingMs, MIN_RESUME_MS)
}

function repeatRound(s, ctx) {
  if (s.round.kind === 'NUMERIC') return openNumeric(s, ctx, s.round.purpose, s.round.contenders)
  return openTurn(s, ctx)
}

/** Anula el turno actual con motivo auditado y lo repite con otra pregunta. */
export function voidRound(s, ctx, reason) {
  if (![...PAUSABLE, 'PAUSED'].includes(s.phase)) fail('BAD_PHASE', 'No hay un turno que anular.')
  const { round, match } = s
  if (round.before) {
    match.streak = round.before.streak
    match.winnerId = null
    s.nightWinnerIds = []
    for (const saved of round.before.players) Object.assign(s.players.find((p) => p.id === saved.id) ?? {}, saved)
  }
  s.audit.push({ roundId: round.id, turn: match.turn, reason, at: ctx.now })
  s.paused = null
  repeatRound(s, ctx)
}

export function nextMatch(s) {
  if (s.phase === 'NIGHT_END') {
    for (const p of s.players) Object.assign(p, { nightPoints: 0, spectatorPoints: 0, wins: 0 })
    s.matchNumber = 0
    s.nightWinnerIds = []
    s.nightUsed = []
  } else if (s.phase !== 'MATCH_END') fail('BAD_PHASE', 'La partida todavía no termina.')
  else if (s.matchNumber >= s.config.matches) fail('NIGHT_OVER', 'Ya se jugaron todas las partidas. Corona al campeón de la noche.')
  for (const p of s.players) Object.assign(p, { status: 'alive', ready: false })
  Object.assign(s, { phase: 'LOBBY', deadlineAt: null, match: null, round: null, paused: null })
}

export function endNight(s, ctx) {
  const allowed = ['MATCH_END', 'PAUSED'].includes(s.phase) || (s.phase === 'LOBBY' && s.matchNumber > 0)
  if (!allowed) fail('BAD_PHASE', 'Termina o pausa la partida antes de finalizar la noche.')
  const stuckDuel = s.phase === 'PAUSED' && s.round.purpose === 'NIGHT'
  s.paused = null
  const top = s.players.some((p) => p.nightPoints > 0) ? leaders(s.players) : []
  if (stuckDuel || top.length < 2) {
    s.nightWinnerIds = stuckDuel ? s.round.contenders : top
    return enter(s, 'NIGHT_END', ctx)
  }
  // Al finalizar desde la sala de espera no queda partida; el duelo usa una propia.
  s.match ??= { id: ctx.newId(), number: s.matchNumber, turn: 0, strategists: [], used: [], streak: 0, winnerId: null }
  return openNumeric(s, ctx, 'NIGHT', top)
}
