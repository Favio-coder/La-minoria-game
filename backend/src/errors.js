/** Error esperado, con mensaje apto para mostrar al jugador. */
export class GameError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'GameError'
    this.code = code
  }
}

export const fail = (code, message) => {
  throw new GameError(code, message)
}
