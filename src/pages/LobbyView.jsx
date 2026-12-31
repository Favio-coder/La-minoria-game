import { useState } from 'react'
import { Link } from 'react-router'
import { Avatar } from '../components/Avatar.jsx'
import { Button } from '../components/Button.jsx'
import { Panel } from '../components/Panel.jsx'
import { PlayerForm } from '../components/PlayerForm.jsx'
import { PlayerGrid } from '../components/PlayerGrid.jsx'
import { formatSecret } from '../game/labels.js'
import { useBusy } from '../hooks/useBusy.js'
import { getRoom } from '../services/storage.js'

function MyProfile({ player, secret, run }) {
  const [editing, setEditing] = useState(false)
  const [busy, guard] = useBusy()
  if (editing) {
    return (
      <Panel title="Editar perfil">
        <PlayerForm initial={player} submitLabel="Guardar" onSubmit={async (data) => {
          const saved = await run('updateProfile', { playerId: player.id, name: data.name, avatar: data.avatar })
          if (saved) setEditing(false)
          return false
        }}>
          <Button tone="plain" onClick={() => setEditing(false)}>Cancelar</Button>
        </PlayerForm>
      </Panel>
    )
  }
  return (
    <Panel className="my-profile">
      <Avatar id={player.avatar} size={72} />
      <div>
        <p className="big-name">{player.name}</p>
        <button type="button" className="text-button" onClick={() => setEditing(true)}>Cambiar nombre o avatar</button>
      </div>
      <Button
        className="my-profile__ready" size="lg" tone={player.ready ? 'green' : 'primary'} disabled={busy} aria-pressed={player.ready}
        onClick={() => guard(() => run('setReady', { playerId: player.id, ready: !player.ready }))}
      >
        {player.ready ? '✔ Listo para jugar' : 'Estoy listo'}
      </Button>
      {secret && <p className="hint">Código privado de {player.name}: <strong>{formatSecret(secret)}</strong>. Guárdalo por si cambias de celular.</p>}
    </Panel>
  )
}

export function LobbyView({ room, profiles, run }) {
  const secrets = getRoom(room.code)?.secrets ?? {}
  const ready = room.players.filter((p) => p.ready).length
  return (
    <>
      <h1 className="stage-title">Sala de espera</h1>
      <p className="lead">{ready} de {room.players.length} listos. El anfitrión inicia la partida.</p>
      {profiles.map((p) => <MyProfile key={p.id} player={p} secret={secrets[p.id]} run={run} />)}
      <Link className="btn btn--plain btn--md" to={`/join/${room.code}`}>Agregar otro jugador en este celular</Link>
      <PlayerGrid room={room} />
    </>
  )
}
