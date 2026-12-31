import { useCallback, useEffect, useReducer } from 'react'
import { call, subscribe } from '../services/api.js'
import { NETWORK } from '../services/errors.js'
import { getRoom, saveRoom } from '../services/storage.js'
import { initialRoom, roomReducer } from '../game/roomReducer.js'

const HEARTBEAT_MS = 45_000
const RETRY_TICK_MS = 3000

/** Conexión en vivo a una sala: consulta inicial, suscripción, plazos y presencia. */
export function useRoom(code, { watch }) {
  const [state, dispatch] = useReducer(roomReducer, initialRoom)
  const { room, mine, offset } = state
  const roomId = room?.roomId

  const receive = useCallback((type, data) => dispatch({ type, data, receivedAt: Date.now() }), [])

  // Entrada: recupera la sala con la identidad de este dispositivo.
  useEffect(() => {
    let active = true
    let timer
    async function open() {
      try {
        const saved = getRoom(code)?.roomId
        let data = null
        if (saved) {
          data = await call('getRoomState', { roomId: saved }).catch((error) => {
            if (error.code === 'FORBIDDEN' || error.code === 'NOT_FOUND') return null
            throw error
          })
        }
        if (!data && watch) data = await call('watchRoom', { code })
        if (!active) return
        if (!data) return dispatch({ type: 'status', status: 'outsider' })
        saveRoom(code, { roomId: data.roomId })
        receive('snapshot', data)
      } catch (error) {
        if (!active) return
        if (error.code !== NETWORK) return dispatch({ type: 'status', status: 'missing' })
        dispatch({ type: 'status', status: 'offline' })
        timer = setTimeout(open, RETRY_TICK_MS)
      }
    }
    open()
    return () => {
      active = false
      clearTimeout(timer)
      dispatch({ type: 'reset' })
    }
  }, [code, watch, receive])

  // Suscripción y recuperación tras reconectar o volver a la pestaña.
  useEffect(() => {
    if (!roomId) return undefined
    const sync = (operation) => call(operation, { roomId }).then((data) => receive('snapshot', data), () => {})
    const refresh = () => sync('getRoomState')
    const onVisible = () => document.visibilityState === 'visible' && sync('heartbeat')
    const stop = subscribe(roomId, { onEvent: (data) => receive('event', data), onConnected: refresh })
    sync('heartbeat')
    const beat = setInterval(onVisible, HEARTBEAT_MS)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', refresh)
    return () => {
      stop()
      clearInterval(beat)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', refresh)
    }
  }, [roomId, receive])

  // Al vencer un plazo se solicita la transición; el servidor decide si corresponde.
  const { deadlineAt, phase } = room ?? {}
  const counting = phase === 'CLOSED' && deadlineAt === null
  const isHost = mine?.isHost
  useEffect(() => {
    if (!roomId || (!deadlineAt && !counting)) return undefined
    const wait = counting ? RETRY_TICK_MS : Math.max(0, deadlineAt - (Date.now() + offset))
    // El anfitrión se adelanta; los demás se reparten para no pedirlo todos a la vez.
    const jitter = isHost ? 60 : 250 + Math.random() * 1200
    let timer = setTimeout(function request() {
      timer = setTimeout(request, RETRY_TICK_MS)
      call('tick', { roomId }).then((data) => receive('snapshot', data), () => {})
    }, wait + jitter)
    return () => clearTimeout(timer)
  }, [roomId, deadlineAt, counting, offset, isHost, receive])

  // Las ofertas son privadas y no viajan en el evento: el estratega las pide.
  const needsOffers = phase === 'SELECTING' && !mine?.offers.length && mine?.playerIds.includes(room.round.strategistId)
  useEffect(() => {
    if (needsOffers) call('getRoomState', { roomId }).then((data) => receive('snapshot', data), () => {})
  }, [needsOffers, roomId, receive])

  const notify = useCallback((message) => dispatch({ type: 'notice', message }), [])

  /** Ejecuta una operación. Devuelve los datos, o null si falló (y muestra el motivo). */
  const run = useCallback(async (operation, args) => {
    try {
      const data = await call(operation, { roomId, ...args })
      if (data?.state) receive('snapshot', data)
      else if (data) dispatch({ type: 'receipt', data })
      return data
    } catch (error) {
      notify(error.message)
      return null
    }
  }, [roomId, receive, notify])

  return { ...state, run, notify }
}
