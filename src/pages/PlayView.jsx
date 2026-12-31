import { useState } from 'react'
import { ICONS } from '../assets/sprites.js'
import { Avatar } from '../components/Avatar.jsx'
import { Panel } from '../components/Panel.jsx'
import { PixelSprite } from '../components/PixelSprite.jsx'
import { ProfileSwitcher } from '../components/ProfileSwitcher.jsx'
import { Ranking } from '../components/Ranking.jsx'
import { GameOver } from '../components/stage/Endings.jsx'
import { Stage } from '../components/stage/Stage.jsx'

const LIFE = {
  alive: { icon: ICONS.heart, text: 'Con vida' },
  dead: { icon: ICONS.ghost, text: 'Fantasma' },
  waiting: { icon: ICONS.ghost, text: 'Entras en la siguiente' },
}

/** Perfiles de este celular que aún deben actuar en la fase actual. */
function pendingProfiles({ phase, round }, profiles, actions) {
  if (phase === 'SELECTING') return profiles.filter((p) => p.id === round.strategistId)
  const missing = profiles.filter((p) => !(p.id in actions))
  if (phase === 'VOTING') return missing.filter((p) => p.status === 'alive')
  if (phase === 'NUMERIC') return missing.filter((p) => round.contenders.includes(p.id))
  return []
}

export function PlayView({ room, mine, offset, run, profiles }) {
  const [chosenId, setChosenId] = useState(null)
  const [ghosts, setGhosts] = useState([])
  const me = profiles.find((p) => p.id === chosenId) ?? profiles[0]
  const pending = pendingProfiles(room, profiles, mine.actions).map((p) => p.id)
  const life = LIFE[me.status]
  const ghostKey = `${room.matchNumber}:${me.id}`
  const finished = ['MATCH_END', 'NIGHT_END'].includes(room.phase)
  // Se muestra al caer (después de ver el resultado) hasta que entra al modo fantasma.
  const showGameOver = me.status === 'dead' && !ghosts.includes(ghostKey) && !finished && room.phase !== 'REVEAL_RESULT'

  return (
    <>
      <ProfileSwitcher profiles={profiles} activeId={me.id} pending={pending} onChange={setChosenId} />
      <div className={`life life--${me.status}`}>
        <Avatar id={me.avatar} size={36} fallen={me.status === 'dead'} />
        <strong>{me.name}</strong>
        <span><PixelSprite sprite={life.icon} size={22} /> {life.text}</span>
        <span className="life__points">{me.nightPoints} pts</span>
      </div>
      {showGameOver
        ? <GameOver me={me} onEnterGhost={() => setGhosts([...ghosts, ghostKey])} />
        : <Stage room={room} offset={offset} me={me} mine={mine} run={run} />}
      {me.status === 'dead' && !finished && !showGameOver && (
        <Panel>
          <p>Tus puntos de fantasma: <strong>{me.spectatorPoints}</strong></p>
          <Ranking title="Fantasmas adivinos" entries={room.ghostRanking} players={room.players} highlight={me.id} limit={5} />
        </Panel>
      )}
    </>
  )
}
