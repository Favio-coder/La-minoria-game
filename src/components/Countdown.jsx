import { useCountdown } from '../hooks/useCountdown.js'

const SEGMENTS = 15

export function Countdown({ deadlineAt, offset, total, label }) {
  const ms = useCountdown(deadlineAt, offset)
  if (ms === null) return null
  const seconds = Math.ceil(ms / 1000)
  const filled = Math.min(SEGMENTS, Math.ceil((ms / (total * 1000)) * SEGMENTS))
  const low = seconds <= 5
  return (
    <div className={`countdown ${low ? 'countdown--low' : ''}`} role="timer" aria-label={`${label}: ${seconds} segundos`}>
      <span className="countdown__label">{seconds === 0 ? 'Tiempo cumplido' : label}</span>
      <strong className="countdown__number">{seconds}</strong>
      <div className="countdown__bar" aria-hidden="true">
        {Array.from({ length: SEGMENTS }, (_, i) => <i key={i} className={i < filled ? 'on' : ''} />)}
      </div>
    </div>
  )
}
