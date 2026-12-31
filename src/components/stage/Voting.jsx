import { play } from '../../services/sound.js'
import { useBusy } from '../../hooks/useBusy.js'

function Choice({ option, text, chosen, disabled, onClick, note }) {
  return (
    <button type="button" className={`choice choice--${option}`} aria-pressed={chosen} disabled={disabled} onClick={onClick}>
      <span className="choice__letter" aria-hidden="true">{option}</span>
      <span className="choice__text"><span className="sr-only">Opción {option}: </span>{text}</span>
      {chosen && <span className="choice__mark">✔ {note}</span>}
    </button>
  )
}

export function Voting({ room, me, mine, run }) {
  const [busy, guard] = useBusy()
  const { round } = room
  const { question } = round
  const alive = me?.status === 'alive'
  const ghost = me?.status === 'dead'
  const current = me && mine.actions[me.id]

  if (!alive && !ghost) {
    return (
      <>
        <h1 className="question">{question.text}</h1>
        <div className="choices">
          {['A', 'B'].map((option) => (
            <div key={option} className={`choice choice--${option} choice--static`}>
              <span className="choice__letter">{option}</span>
              <span className="choice__text">{question[`option${option}`]}</span>
            </div>
          ))}
        </div>
        <p className="lead">Votación secreta en curso.</p>
      </>
    )
  }

  const playerId = me?.id
  const cast = (choice) => guard(async () => {
    const receipt = await run(alive ? 'castVote' : 'castPrediction', { playerId, roundId: round.id, choice })
    if (receipt) play('vote')
  })
  return (
    <>
      {ghost && <p className="ghost-banner">Modo fantasma: ¿qué opción sobrevivirá?</p>}
      <h1 className="question">{question.text}</h1>
      <div className="choices">
        {['A', 'B'].map((option) => (
          <Choice
            key={option} option={option} text={question[`option${option}`]} chosen={current === option} disabled={busy}
            note={alive ? 'Tu voto' : 'Tu predicción'} onClick={() => cast(option)}
          />
        ))}
      </div>
      <p className={`vote-status ${current ? 'vote-status--ok' : ''}`} role="status">
        {busy ? 'Enviando…' : current
          ? `${alive ? 'Voto registrado' : 'Predicción registrada'}: ${current}. Puedes cambiarlo hasta el cierre.`
          : alive ? 'Toca A o B. Sobrevive la opción con más votos.' : 'Toca A o B. Si aciertas, sumas 5 puntos de fantasma.'}
      </p>
    </>
  )
}
