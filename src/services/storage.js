// Datos locales del dispositivo. Los códigos privados son de este jugador o de los
// perfiles que creó el anfitrión; nunca hay credenciales de AWS aquí.
const PREFIX = 'la-minoria'

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(`${PREFIX}:${key}`)) ?? fallback
  } catch {
    return fallback
  }
}

function write(key, value) {
  try {
    localStorage.setItem(`${PREFIX}:${key}`, JSON.stringify(value))
  } catch {
    // Sin almacenamiento (modo privado estricto) el juego sigue; solo no recuerda la sala.
  }
}

export const normalizeCode = (code) => String(code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)

export const getRoom = (code) => read(`room:${normalizeCode(code)}`, null)
export function saveRoom(code, patch) {
  const current = getRoom(code) ?? { roomId: null, hostSecret: null, secrets: {} }
  const secrets = { ...current.secrets, ...patch.secrets }
  write(`room:${normalizeCode(code)}`, { ...current, ...patch, secrets })
}

export const getLastRoom = () => read('last', null)
export const saveLastRoom = (last) => write('last', last)

export const getMuted = () => read('muted', false)
export const saveMuted = (muted) => write('muted', muted)
