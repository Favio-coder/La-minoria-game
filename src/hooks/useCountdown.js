import { useEffect, useState } from 'react'

/** Milisegundos restantes según el reloj del servidor. Solo dibuja; no decide el cierre. */
export function useCountdown(deadlineAt, offset) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!deadlineAt) return undefined
    const timer = setInterval(() => setNow(Date.now()), 200)
    return () => clearInterval(timer)
  }, [deadlineAt])
  return deadlineAt ? Math.max(0, deadlineAt - (now + offset)) : null
}
