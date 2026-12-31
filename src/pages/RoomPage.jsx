import { useEffect } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { Notice } from '../components/Notice.jsx'
import { Panel } from '../components/Panel.jsx'
import { RoomHeader } from '../components/RoomHeader.jsx'
import { useRoom } from '../hooks/useRoom.js'
import { useWakeLock } from '../hooks/useWakeLock.js'
import { play } from '../services/sound.js'
import { normalizeCode } from '../services/storage.js'
import { BoardView } from './BoardView.jsx'
import { HostView } from './HostView.jsx'
import { LobbyView } from './LobbyView.jsx'
import { PlayView } from './PlayView.jsx'

const VIEWS = ['room', 'play', 'host', 'board']
const PHASE_SOUND = {
  SELECTING: 'round', NUMERIC: 'round', CLOSED: 'closed', REVEAL_COUNTS: 'counts', REVEAL_RESULT: 'out',
  MATCH_END: 'win', NIGHT_END: 'win',
}

function Message({ title, children }) {
  return <main className="screen"><Panel title={title} className="center">{children}</Panel></main>
}

export function RoomPage() {
  const params = useParams()
  const { view } = params
  const code = normalizeCode(params.code)
  const live = useRoom(code, { watch: view === 'board' })
  const { status, room, mine, notice, notify } = live
  const phase = room?.phase
  const quiet = phase === 'REVEAL_RESULT' && !room.round.result.eliminated.length

  useWakeLock(status === 'ready')
  useEffect(() => {
    if (PHASE_SOUND[phase]) play(quiet ? 'counts' : PHASE_SOUND[phase])
  }, [phase, quiet])

  if (!VIEWS.includes(view)) return <Navigate to="/" replace />
  if (status === 'missing') {
    return <Message title="Sala no disponible"><p>No encontramos la sala {code}. Puede haber vencido.</p><Link className="btn btn--primary btn--md" to="/">Ir al inicio</Link></Message>
  }
  if (status === 'outsider') return <Navigate to={`/join/${code}`} replace />
  if (status !== 'ready') {
    return <Message title="Conectando"><p className="loading">{status === 'offline' ? 'Sin conexión. Seguimos intentando…' : 'Entrando a la sala…'}</p></Message>
  }

  const profiles = mine.playerIds.map((id) => room.players.find((p) => p.id === id)).filter(Boolean)
  if (view === 'host' && !mine.isHost) return <Navigate to={`/join/${code}`} replace />
  if ((view === 'room' || view === 'play') && !profiles.length) {
    return mine.isHost ? <Navigate to={`/host/${code}`} replace /> : <Navigate to={`/join/${code}`} replace />
  }
  const inLobby = phase === 'LOBBY'
  if (view === 'play' && inLobby) return <Navigate to={`/room/${code}`} replace />
  if (view === 'room' && !inLobby) return <Navigate to={`/play/${code}`} replace />

  return (
    <main className={`screen screen--${view}`}>
      <RoomHeader room={room} view={view} mine={mine} />
      <Notice notice={notice} onClose={() => notify(null)} />
      {view === 'room' && <LobbyView {...live} profiles={profiles} />}
      {view === 'play' && <PlayView {...live} profiles={profiles} />}
      {view === 'host' && <HostView {...live} />}
      {view === 'board' && <BoardView {...live} />}
    </main>
  )
}
