export class ApiError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'ApiError'
    this.code = code
  }
}

export const NETWORK = 'NETWORK'
export const THROTTLED = 'THROTTLED'
export const networkError = () => new ApiError(NETWORK, 'Sin conexión. Revisa tu internet; seguimos intentando.')
