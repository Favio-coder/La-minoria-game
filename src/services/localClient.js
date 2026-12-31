import { ApiError, networkError } from './errors.js'

function deviceId() {
  const key = 'la-minoria:device'
  let id = localStorage.getItem(key)
  if (!id) {
    // randomUUID no existe en http:// fuera de localhost, y los celulares entran por la red local.
    id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
    localStorage.setItem(key, id)
  }
  return id
}

export async function send(operation, args) {
  let response
  try {
    response = await fetch('/api/op', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-device': deviceId() },
      body: JSON.stringify({ operation, args }),
    })
  } catch {
    throw networkError()
  }
  const { data, error } = await response.json()
  if (error) throw new ApiError(error.code, error.message)
  return data
}

export function subscribe(roomId, { onEvent, onConnected }) {
  const source = new EventSource(`/api/events?${new URLSearchParams({ roomId, device: deviceId() })}`)
  source.onopen = onConnected
  source.onmessage = (message) => onEvent(JSON.parse(message.data))
  return () => source.close()
}
