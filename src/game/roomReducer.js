// Estado del cliente a partir de respuestas y eventos del servidor.
export const initialRoom = { status: 'loading', room: null, mine: null, offset: -Infinity, notice: null }

const emptyMine = (mine, roundId) => ({ ...mine, roundId, actions: {}, offers: [] })

export function roomReducer(s, action) {
  switch (action.type) {
    case 'snapshot':
    case 'event': {
      const { data, receivedAt } = action
      // La latencia solo puede restar, por eso el mayor desfase observado es el más exacto.
      const offset = Math.max(s.offset, data.serverNow - receivedAt)
      const current = s.room?.version ?? 0
      // Descarta mensajes duplicados o atrasados.
      if (data.version < current || (action.type === 'event' && data.version === current)) return { ...s, offset }
      const roundId = data.state.round?.id ?? null
      let mine = data.mine ?? s.mine
      if (!data.mine && mine && mine.roundId !== roundId) mine = emptyMine(mine, roundId)
      // Un voto ya confirmado no debe perderse por una consulta que salió antes que él.
      if (data.mine && s.mine?.roundId === roundId) mine = { ...mine, actions: { ...mine.actions, ...s.mine.actions } }
      return { ...s, status: 'ready', room: data.state, mine, offset }
    }
    case 'receipt': {
      const { roundId, playerId, value } = action.data
      if (s.mine?.roundId !== roundId) return s
      return { ...s, mine: { ...s.mine, actions: { ...s.mine.actions, [playerId]: value } } }
    }
    case 'status':
      return { ...s, status: action.status }
    case 'notice':
      return { ...s, notice: action.message && { message: action.message, id: (s.notice?.id ?? 0) + 1 } }
    case 'reset':
      return initialRoom
    default:
      return s
  }
}
