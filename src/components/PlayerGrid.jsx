import { ICONS } from '../assets/sprites.js'
import { Avatar } from './Avatar.jsx'
import { Panel } from './Panel.jsx'
import { PixelSprite } from './PixelSprite.jsx'

const STATUS = { alive: 'Vivo', dead: 'Fantasma', waiting: 'Espera la siguiente' }

export function PlayerGrid({ room }) {
  const lobby = room.phase === 'LOBBY'
  const alive = room.players.filter((p) => p.status === 'alive').length
  return (
    <Panel title={lobby ? `Jugadores: ${room.players.length} de 20` : `Con vida: ${alive} de ${room.players.length}`}>
      {!room.players.length && <p>Todavía no hay jugadores. Compartan el código.</p>}
      <ul className="player-grid">
        {room.players.map((p) => (
          <li key={p.id} className={p.status === 'dead' ? 'is-dead' : ''}>
            <Avatar id={p.avatar} size={40} fallen={p.status === 'dead'} />
            <span className="player-grid__name">{p.name}</span>
            {lobby ? <LobbyStatus player={p} /> : (
              <small className="status">
                <PixelSprite sprite={p.status === 'alive' ? ICONS.heart : ICONS.ghost} size={16} /> {STATUS[p.status]}
              </small>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  )
}

export function LobbyStatus({ player }) {
  if (!player.linked) return <small className="status status--warn">○ Sin celular</small>
  if (!player.connected) return <small className="status status--warn">○ Desconectado</small>
  return player.ready
    ? <small className="status status--ok">✔ Listo</small>
    : <small className="status">● Conectado</small>
}
