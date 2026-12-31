import { ICONS } from '../assets/sprites.js'
import { Avatar } from './Avatar.jsx'
import { PixelSprite } from './PixelSprite.jsx'

/** Clasificación. `entries` viene ordenada desde el servidor. */
export function Ranking({ entries, players, title, highlight, limit }) {
  const byId = new Map(players.map((p) => [p.id, p]))
  const shown = (limit ? entries.slice(0, limit) : entries).filter((e) => byId.has(e.id))
  if (!shown.length) return null
  return (
    <div className="ranking">
      <h3 className="ranking__title">{title}</h3>
      <ol>
        {shown.map(({ id, points, rank }) => {
          const player = byId.get(id)
          return (
            <li key={id} className={highlight === id ? 'is-me' : ''}>
              <span className="ranking__rank">
                {rank <= 3 && points > 0
                  ? <PixelSprite sprite={ICONS[`medal${rank}`]} size={28} label={`Puesto ${rank}`} />
                  : rank}
              </span>
              <Avatar id={player.avatar} size={30} />
              <span className="ranking__name">{player.name}</span>
              <strong className="ranking__points">{points}</strong>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
