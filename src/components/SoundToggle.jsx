import { useState } from 'react'
import { isMuted, play, setMuted } from '../services/sound.js'

export function SoundToggle() {
  const [muted, setState] = useState(isMuted)
  const toggle = () => {
    setMuted(!muted)
    setState(!muted)
    if (muted) play('tap')
  }
  return (
    <button type="button" className="chip-button" onClick={toggle} aria-pressed={!muted}>
      Sonido: {muted ? 'no' : 'sí'}
    </button>
  )
}
