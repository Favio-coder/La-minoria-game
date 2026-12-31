import { useState } from 'react'
import { formatNumber, parseNumber, PURPOSE_LABELS } from '../../game/labels.js'
import { useBusy } from '../../hooks/useBusy.js'
import { play } from '../../services/sound.js'
import { Avatar } from '../Avatar.jsx'
import { Button } from '../Button.jsx'

function EstimateForm({ unit, current, onSend }) {
  const [text, setText] = useState('')
  const [busy, guard] = useBusy()
  const value = parseNumber(text)
  const valid = Number.isFinite(value)
  const submit = (event) => {
    event.preventDefault()
    if (valid) guard(async () => { if (await onSend(value)) { play('vote'); setText('') } })
  }
  return (
    <form className="stack" onSubmit={submit}>
      <label className="field field--number">
        <span>Tu respuesta en {unit}</span>
        <input inputMode="decimal" autoComplete="off" value={text} maxLength={16} onChange={(e) => setText(e.target.value)} placeholder="Escribe un número" />
      </label>
      {text && !valid && <p className="hint">Usa solo números, por ejemplo 1500.</p>}
      <Button type="submit" size="lg" disabled={!valid || busy}>
        {busy ? 'Enviando…' : valid ? `Enviar ${formatNumber(value)}` : 'Enviar respuesta'}
      </Button>
      <p className={`vote-status ${current !== undefined ? 'vote-status--ok' : ''}`} role="status">
        {current !== undefined ? `Respuesta registrada: ${formatNumber(Number(current))}. Puedes cambiarla hasta el cierre.` : 'Tu respuesta es secreta hasta el cierre.'}
      </p>
    </form>
  )
}

export function Numeric({ room, me, mine, run, playerOf }) {
  const { round } = room
  const { title, rule } = PURPOSE_LABELS[round.purpose]
  const contenders = round.contenders.map(playerOf).filter(Boolean)
  // `me` es nulo para el anfitrión y el tablero.
  const playerId = me?.id
  const playing = round.contenders.includes(playerId)
  const send = (value) => run('submitEstimate', { playerId, roundId: round.id, value })
  return (
    <>
      <h1 className="stage-title stage-title--gold">{title}</h1>
      {contenders.length === 2 ? (
        <div className="versus">
          {contenders.map((p) => <figure key={p.id}><Avatar id={p.avatar} size={76} /><figcaption>{p.name}</figcaption></figure>)}
          <b aria-hidden="true">VS</b>
        </div>
      ) : <p className="lead">Participan: {contenders.map((p) => p.name).join(', ')}</p>}
      <p className="rule">{rule}</p>
      {round.grace && <p className="ghost-banner">Falta una respuesta: segunda y última oportunidad.</p>}
      <h2 className="question">{round.question.text}</h2>
      {playing ? <EstimateForm key={`${round.id}${playerId}`} unit={round.question.unit} current={mine.actions[playerId]} onSend={send} />
        : <p className="lead">Esperando las respuestas secretas.</p>}
    </>
  )
}
