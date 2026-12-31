import { ICONS } from '../../assets/sprites.js'
import { formatNumber, POINT_LABELS } from '../../game/labels.js'
import { useCountdown } from '../../hooks/useCountdown.js'
import { Avatar } from '../Avatar.jsx'
import { Panel } from '../Panel.jsx'
import { PixelSprite } from '../PixelSprite.jsx'

export function Closed({ room, offset }) {
  const ms = useCountdown(room.deadlineAt, offset)
  const number = ms === null ? '…' : Math.min(3, Math.max(1, Math.ceil(ms / 1000)))
  return (
    <Panel className="center">
      <h1 className="stage-title">{room.round.kind === 'VOTE' ? 'Votación cerrada' : 'Respuestas cerradas'}</h1>
      <p key={number} className="suspense" aria-hidden="true">{number}</p>
      <p className="lead">Contando en secreto…</p>
    </Panel>
  )
}

export function VoteBars({ room }) {
  const { question, result } = room.round
  const total = result.counts.A + result.counts.B
  return (
    <div className="bars">
      {['A', 'B'].map((option) => {
        const count = result.counts[option]
        const tag = result.minority && (result.minority === option ? 'Minoría' : 'Mayoría')
        return (
          <div key={option} className={`bar bar--${option} ${result.minority === option ? 'bar--minority' : ''}`}>
            <div className="bar__head">
              <span className="choice__letter">{option}</span>
              <span className="bar__text">{question[`option${option}`]}</span>
              <strong className="bar__count">{count}</strong>
            </div>
            <div className="bar__track"><i style={{ '--fill': total ? count / total : 0 }} /></div>
            {tag && <span className="bar__tag">{tag}</span>}
          </div>
        )
      })}
    </div>
  )
}

export function Counts({ room }) {
  const { outcome } = room.round.result
  const title = { MINORITY: 'Estos son los votos', TIE: '¡Empate!', UNANIMOUS: '¡Todos votaron igual!' }[outcome]
  return (
    <>
      <h1 className="stage-title">{title}</h1>
      <VoteBars room={room} />
    </>
  )
}

function Fallen({ ids, title, playerOf }) {
  const players = ids.map(playerOf).filter(Boolean)
  if (!players.length) return null
  return (
    <div className="fallen">
      <h2>{title}</h2>
      <ul>
        {players.map((p, i) => (
          <li key={p.id} style={{ '--i': i }}><Avatar id={p.avatar} size={40} fallen /><span>{p.name}</span></li>
        ))}
      </ul>
    </div>
  )
}

function MyPoints({ me, result }) {
  if (!me) return null
  const mine = result.entries.filter((e) => e.playerId === me.id)
  const ghost = result.ghostEntries.some((e) => e.playerId === me.id)
  if (ghost) return <Panel tone="green"><p className="points-total">Acertaste: +5 puntos de fantasma</p></Panel>
  if (!mine.length) return null
  return (
    <Panel tone="green">
      <p className="points-total">Ganaste +{mine.reduce((sum, e) => sum + e.points, 0)} puntos</p>
      <ul className="points-list">
        {mine.map((e) => <li key={e.reason}><span>{POINT_LABELS[e.reason]}</span><strong>+{e.points}</strong></li>)}
      </ul>
    </Panel>
  )
}

function headline(room) {
  const { kind, purpose, result } = room.round
  if (kind === 'VOTE') {
    if (result.byMinority.length) return '¡La minoría ha caído!'
    if (result.byInactivity.length) return 'Cayeron por no votar'
    return 'Nadie cae esta vez'
  }
  if (result.outcome === 'TIE') return '¡Empate! Se repite'
  return purpose === 'TIEBREAK' ? 'Desempate resuelto' : '¡Hay ganador del duelo!'
}

export function Result({ room, me, playerOf }) {
  const { round, players } = room
  const { result, kind, purpose } = round
  const winner = playerOf(result.winnerId)
  const alive = players.filter((p) => p.status === 'alive').length
  const quiet = kind === 'VOTE' && !result.eliminated.length
  return (
    <>
      <h1 className="stage-title">{headline(room)}</h1>
      {kind === 'VOTE' ? <VoteBars room={room} /> : (
        <Panel className="center">
          <p>{round.question.text}</p>
          <p className="answer"><small>Respuesta correcta</small><strong>{formatNumber(result.answer)}</strong> {result.unit}</p>
          {result.estimates && (
            <ul className="estimates">
              {Object.entries(result.estimates).map(([id, value]) => (
                <li key={id} className={id === result.winnerId ? 'is-winner' : ''}>
                  <span>{playerOf(id)?.name}</span><strong>{formatNumber(value)}</strong>
                  <small>a {formatNumber(Math.abs(value - result.answer))} de distancia</small>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}
      {winner && (
        <p className="winner-line"><PixelSprite sprite={ICONS.trophy} size={40} /> Gana {winner.name}</p>
      )}
      {quiet && <p className="lead">{room.streak >= 2 ? 'Dos turnos sin bajas: ¡viene un desempate!' : 'Sin puntos en este turno. Viene otra pregunta.'}</p>}
      <Fallen title="Votaron con la minoría" ids={result.byMinority ?? []} playerOf={playerOf} />
      {purpose === 'TIEBREAK' && result.outcome === 'RESOLVED' &&
        <Fallen title="Más lejos de la respuesta" ids={result.eliminated.filter((id) => !result.byInactivity.includes(id))} playerOf={playerOf} />}
      <Fallen title={kind === 'VOTE' ? 'No votaron a tiempo' : 'No respondieron a tiempo'} ids={result.byInactivity} playerOf={playerOf} />
      <MyPoints me={me} result={result} />
      {purpose !== 'NIGHT' && <p className="lead">Quedan <strong>{alive}</strong> con vida.</p>}
    </>
  )
}
