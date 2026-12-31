/** Almacén en memoria para desarrollo local y pruebas. Misma interfaz que DynamoDB. */
export function createMemoryStore() {
  const rooms = new Map()
  const codes = new Map()
  const actions = new Map()
  const presence = new Map()
  const results = new Map()
  const rates = new Map()
  const copy = (value) => (value === undefined ? null : structuredClone(value))

  return {
    results,
    async createRoom(state) {
      if (codes.has(state.code)) return false
      codes.set(state.code, state.roomId)
      rooms.set(state.roomId, copy(state))
      return true
    },
    findRoom: async (code) => codes.get(code) ?? null,
    getState: async (roomId) => copy(rooms.get(roomId)),
    async putState(state, expectedVersion, result) {
      if (rooms.get(state.roomId)?.version !== expectedVersion) return false
      if (result) {
        if (results.has(result.roundId)) return false
        results.set(result.roundId, copy(result))
      }
      rooms.set(state.roomId, copy(state))
      return true
    },
    async putAction({ roomId, roundId, playerId, type, value, phase, now }) {
      const s = rooms.get(roomId)
      if (!s || s.phase !== phase || s.round?.id !== roundId || now() >= s.deadlineAt) return false
      actions.set(`${roomId}#${roundId}#${playerId}`, { roomId, roundId, playerId, type, value })
      return true
    },
    getAction: async (roomId, roundId, playerId) => copy(actions.get(`${roomId}#${roundId}#${playerId}`)),
    listActions: async (roomId, roundId) =>
      [...actions.values()].filter((a) => a.roomId === roomId && a.roundId === roundId).map(copy),
    async putPresence(roomId, identity, at) {
      presence.set(`${roomId}#${identity}`, { roomId, identity, at })
    },
    listPresence: async (roomId) => [...presence.values()].filter((p) => p.roomId === roomId),
    async hitRate(key, windowSec, now) {
      const id = `${key}#${Math.floor(now / 1000 / windowSec)}`
      rates.set(id, (rates.get(id) ?? 0) + 1)
      return rates.get(id)
    },
  }
}
