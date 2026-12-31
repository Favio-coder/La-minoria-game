import { useCallback, useState } from 'react'

/** Evita el doble toque: ignora nuevas llamadas mientras una está en curso. */
export function useBusy() {
  const [busy, setBusy] = useState(false)
  const guard = useCallback(async (task) => {
    setBusy(true)
    try {
      return await task()
    } finally {
      setBusy(false)
    }
  }, [])
  return [busy, guard]
}
