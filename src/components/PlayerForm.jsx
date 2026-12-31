import { useState } from 'react'
import { AVATARS } from '../assets/sprites.js'
import { useBusy } from '../hooks/useBusy.js'
import { AvatarPicker } from './AvatarPicker.jsx'
import { Button } from './Button.jsx'

export const CONSENT_TEXT = 'Acepto que se muestre mi nombre si caigo. Eso permite saber qué opción voté.'

/** Nombre y avatar. `onSubmit` devuelve algo verdadero si se guardó. */
export function PlayerForm({ initial, submitLabel, consentText, onSubmit, children }) {
  const [name, setName] = useState(initial?.name ?? '')
  const [avatar, setAvatar] = useState(() => initial?.avatar ?? Object.keys(AVATARS)[Math.floor(Math.random() * 12)])
  const [consent, setConsent] = useState(false)
  const [busy, guard] = useBusy()
  const submit = (event) => {
    event.preventDefault()
    guard(async () => {
      if (await onSubmit({ name, avatar, consent: !consentText || consent })) setName('')
    })
  }
  return (
    <form className="stack" onSubmit={submit}>
      <label className="field">
        <span>Nombre o apodo</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={16} required autoComplete="off" placeholder="Ejemplo: Tío Jorge" />
      </label>
      <AvatarPicker value={avatar} onChange={setAvatar} />
      {consentText && (
        <label className="check">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required />
          <span>{consentText}</span>
        </label>
      )}
      <Button type="submit" size="lg" disabled={busy}>{busy ? 'Guardando…' : submitLabel}</Button>
      {children}
    </form>
  )
}
