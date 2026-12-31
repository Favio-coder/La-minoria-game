// Efectos chiptune originales generados con Web Audio: [frecuencia Hz, duración s].
import { getMuted, saveMuted } from './storage.js'

const TUNES = {
  tap: [[660, 0.05]],
  vote: [[523, 0.07], [784, 0.1]],
  round: [[392, 0.08], [523, 0.08], [659, 0.14]],
  closed: [[330, 0.12], [262, 0.2]],
  counts: [[440, 0.08], [440, 0.08], [587, 0.16]],
  out: [[392, 0.12], [330, 0.12], [262, 0.12], [196, 0.28]],
  win: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.2], [784, 0.1], [1047, 0.35]],
}

let context
let muted = getMuted()

export const isMuted = () => muted
export function setMuted(value) {
  muted = value
  saveMuted(value)
}

export function play(name) {
  if (muted || !window.AudioContext) return
  // El navegador solo permite sonar después del primer toque; antes se ignora.
  if (!context && !navigator.userActivation?.hasBeenActive) return
  context ??= new AudioContext()
  let at = context.currentTime + 0.01
  for (const [frequency, duration] of TUNES[name]) {
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = 'square'
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0.05, at)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start(at)
    oscillator.stop(at + duration)
    at += duration
  }
}
