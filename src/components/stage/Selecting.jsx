import { useState } from 'react'
import { CATEGORY_LABELS } from '../../game/labels.js'
import { useBusy } from '../../hooks/useBusy.js'
import { Avatar } from '../Avatar.jsx'
import { Button } from '../Button.jsx'
import { Panel } from '../Panel.jsx'

function Offers({ offers, onChoose }) {
  const [selected, setSelected] = useState(null)
  const [busy, guard] = useBusy()
  return (
    <>
      <h1 className="stage-title stage-title--gold">¡Eres el estratega!</h1>
      <p className="lead">Elige la pregunta para todos. No la muestres.</p>
      {offers.length === 0 && <p className="lead">Cargando tus preguntas…</p>}
      <div className="offers" role="radiogroup" aria-label="Preguntas disponibles">
        {offers.map((q) => (
          <button key={q.id} type="button" role="radio" aria-checked={selected === q.id} className="offer" onClick={() => setSelected(q.id)}>
            <small>{CATEGORY_LABELS[q.category]}</small>
            <strong>{q.text}</strong>
            <span><b>A</b> {q.optionA}</span>
            <span><b>B</b> {q.optionB}</span>
          </button>
        ))}
      </div>
      <div className="sticky-action">
        <Button size="lg" disabled={!selected || busy} onClick={() => guard(() => onChoose(selected))}>
          {busy ? 'Enviando…' : selected ? 'Confirmar pregunta' : 'Toca una pregunta'}
        </Button>
      </div>
    </>
  )
}

export function Selecting({ room, me, mine, run, playerOf }) {
  const { round } = room
  if (me && me.id === round.strategistId) {
    const choose = (questionId) => run('selectQuestion', { playerId: me.id, roundId: round.id, questionId })
    return <Offers offers={mine.offers} onChoose={choose} />
  }
  const strategist = playerOf(round.strategistId)
  return (
    <Panel className="center">
      <p className="eyebrow">Turno {room.turn}</p>
      <Avatar id={strategist?.avatar} size={112} />
      <h1 className="big-name">{strategist?.name}</h1>
      <p className="lead">es el estratega y está eligiendo la pregunta. ¡Prepárate para votar!</p>
    </Panel>
  )
}
