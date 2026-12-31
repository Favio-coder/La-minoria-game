import { ICONS } from '../../assets/sprites.js'
import { Avatar } from '../Avatar.jsx'
import { Confetti } from '../Backdrop.jsx'
import { Button } from '../Button.jsx'
import { Panel } from '../Panel.jsx'
import { PixelSprite } from '../PixelSprite.jsx'
import { Ranking } from '../Ranking.jsx'

export function GameOver({ me, onEnterGhost }) {
  return (
    <Panel tone="red" className="center game-over">
      <h1 className="game-over__title">GAME OVER</h1>
      <Avatar id={me.avatar} size={104} fallen />
      <p className="big-name">{me.name}</p>
      <p className="lead">Quedaste fuera de esta partida, pero tus {me.nightPoints} puntos se conservan.</p>
      <Button tone="blue" size="lg" onClick={onEnterGhost}>
        <PixelSprite sprite={ICONS.ghost} size={32} /> Entrar al modo fantasma
      </Button>
    </Panel>
  )
}

export function Podium({ room, me, playerOf }) {
  const night = room.phase === 'NIGHT_END'
  const champions = (night ? room.nightWinnerIds : [room.winnerId]).map(playerOf).filter(Boolean)
  return (
    <>
      <Confetti />
      <Panel tone="gold" className="center">
        <p className="eyebrow">{night ? 'Edición Año Nuevo 2027' : `Partida ${room.matchNumber} de ${room.config.matches}`}</p>
        <h1 className="stage-title stage-title--gold">{night ? 'Campeón de la noche' : '¡Tenemos campeón!'}</h1>
        <PixelSprite sprite={ICONS.trophy} size={84} className="trophy" />
        {champions.map((p) => (
          <div key={p.id} className="champion"><Avatar id={p.avatar} size={96} /><p className="big-name">{p.name}</p></div>
        ))}
        {!champions.length && <p className="lead">Nadie sumó puntos esta noche.</p>}
        {me && champions.some((p) => p.id === me.id) && <p className="lead">¡Eres tú! Felicitaciones.</p>}
      </Panel>
      <Panel>
        <Ranking title="Clasificación de la noche" entries={room.ranking} players={room.players} highlight={me?.id} />
        <Ranking title="Fantasmas adivinos" entries={room.ghostRanking} players={room.players} highlight={me?.id} />
      </Panel>
    </>
  )
}

export function Paused({ room }) {
  const lost = room.pauseReason === 'CONNECTIVITY'
  return (
    <Panel className="center">
      <h1 className="stage-title">Pausa</h1>
      <p className="lead">
        {lost ? 'Llegaron muy pocas respuestas. Revisen el internet: el turno no cuenta y se repetirá con otra pregunta.'
          : 'El anfitrión detuvo el juego. El tiempo restante se conserva.'}
      </p>
    </Panel>
  )
}
