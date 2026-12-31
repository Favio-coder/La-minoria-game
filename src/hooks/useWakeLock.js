import { useEffect } from 'react'

/** Mantiene la pantalla encendida durante la partida, si el navegador lo permite. */
export function useWakeLock(active) {
  useEffect(() => {
    if (!active || !navigator.wakeLock) return undefined
    let lock = null
    let released = false
    const request = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        lock = await navigator.wakeLock.request('screen')
        if (released) lock.release()
      } catch {
        // Batería baja o permiso denegado: el juego continúa igual.
      }
    }
    request()
    document.addEventListener('visibilitychange', request)
    return () => {
      released = true
      document.removeEventListener('visibilitychange', request)
      lock?.release()
    }
  }, [active])
}
