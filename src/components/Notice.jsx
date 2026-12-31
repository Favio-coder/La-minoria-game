import { useEffect } from 'react'

export function Notice({ notice, onClose }) {
  const id = notice?.id
  useEffect(() => {
    if (!id) return undefined
    const timer = setTimeout(onClose, 6000)
    return () => clearTimeout(timer)
  }, [id, onClose])
  return (
    <div className="notice-region" role="status" aria-live="polite">
      {notice && (
        <div className="notice">
          <span>{notice.message}</span>
          <button type="button" className="chip-button" onClick={onClose}>Cerrar</button>
        </div>
      )}
    </div>
  )
}
