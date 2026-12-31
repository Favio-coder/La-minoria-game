import { Link } from 'react-router'
import { SoundToggle } from './SoundToggle.jsx'
import { Wordmark } from './Wordmark.jsx'

export function RoomHeader({ room, view, mine }) {
  return (
    <header className="room-header">
      <Link to="/" className="room-header__logo"><Wordmark /></Link>
      <span className="room-header__code">Sala {room.code}</span>
      <div className="room-header__actions">
        {view !== 'host' && view !== 'board' && mine.isHost && <Link className="chip-button" to={`/host/${room.code}`}>Anfitrión</Link>}
        {view === 'host' && mine.playerIds.length > 0 && <Link className="chip-button" to={`/play/${room.code}`}>Mi juego</Link>}
        <SoundToggle />
      </div>
    </header>
  )
}
