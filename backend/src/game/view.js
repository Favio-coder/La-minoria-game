// Vista pública de la sala: lista explícita de campos autorizados por fase.
// Todo lo que no se copia aquí permanece en el servidor.
import { effectivePhase, getQuestion } from './engine.js'
import { ranking } from './rules.js'

const RESULT_PHASES = ['REVEAL_RESULT', 'MATCH_END', 'NIGHT_END']

function publicQuestion(round, phase) {
  if (!round.questionId || phase === 'SELECTING') return null
  const q = getQuestion(round.questionId)
  return round.kind === 'VOTE'
    ? { text: q.text, optionA: q.optionA, optionB: q.optionB, category: q.category }
    : { text: q.text, unit: q.unit }
}

function publicResult({ kind, result }, phase) {
  if (!result) return null
  if (phase === 'REVEAL_COUNTS') return { outcome: result.outcome, counts: result.counts, minority: result.minority }
  if (!RESULT_PHASES.includes(phase)) return null
  const common = {
    outcome: result.outcome, eliminated: result.eliminated, byInactivity: result.byInactivity,
    entries: result.entries, ghostEntries: result.ghostEntries,
  }
  if (kind === 'VOTE') return { ...common, counts: result.counts, minority: result.minority, byMinority: result.byMinority }
  return {
    ...common, answer: result.answer, unit: result.unit, winnerId: result.winnerId,
    tiedIds: result.tiedIds, estimates: result.estimates,
  }
}

export function publicView(s) {
  const phase = effectivePhase(s)
  const { round, match } = s
  return {
    roomId: s.roomId,
    code: s.code,
    version: s.version,
    // El conteo interno se ve desde fuera como «votación cerrada».
    phase: s.phase === 'COUNTING' ? 'CLOSED' : s.phase,
    pausedFrom: s.paused?.from ?? null,
    pauseReason: s.paused?.reason ?? null,
    remainingMs: s.paused?.remainingMs ?? null,
    deadlineAt: s.deadlineAt,
    config: s.config,
    matchNumber: s.matchNumber,
    turn: match?.turn ?? 0,
    streak: match?.streak ?? 0,
    winnerId: RESULT_PHASES.includes(phase) ? match?.winnerId ?? null : null,
    nightWinnerIds: phase === 'NIGHT_END' ? s.nightWinnerIds : [],
    lastVoid: s.audit.length ? { turn: s.audit.at(-1).turn, reason: s.audit.at(-1).reason } : null,
    players: s.players.map((p) => ({
      id: p.id, name: p.name, avatar: p.avatar, ready: p.ready, connected: p.connected, linked: Boolean(p.device),
      status: p.status, nightPoints: p.nightPoints, spectatorPoints: p.spectatorPoints, wins: p.wins,
    })),
    ranking: ranking(s.players),
    ghostRanking: ranking(s.players, 'spectatorPoints').filter((r) => r.points > 0),
    round: round && {
      id: round.id, kind: round.kind, purpose: round.purpose, strategistId: round.strategistId,
      auto: round.auto, contenders: round.contenders, grace: round.grace,
      question: publicQuestion(round, phase),
      result: publicResult(round, phase),
    },
  }
}
