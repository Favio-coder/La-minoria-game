import { useState } from 'react'
import { formatSecret } from '../game/labels.js'
import { useBusy } from '../hooks/useBusy.js'
import { getRoom, saveRoom } from '../services/storage.js'
import { Avatar } from './Avatar.jsx'
import { Button } from './Button.jsx'
import { Panel } from './Panel.jsx'
import { PlayerForm } from './PlayerForm.jsx'
import { LobbyStatus } from './PlayerGrid.jsx'

function RosterItem({ player, secret, run, onSecret }) {
  const [mode, setMode] = useState(null)
  const [busy, guard] = useBusy()
  const newCode = () => guard(async () => {
    const data = await run('resetProfileCode', { playerId: player.id })
    if (data) {
      onSecret(player.id, data.secret)
      setMode(null)
    }
  })
  return (
    <li className="roster__item">
      <div className="roster__row">
        <Avatar id={player.avatar} size={44} />
        <span className="player-grid__name">{player.name}</span>
        <LobbyStatus player={player} />
        <button type="button" className="chip-button" aria-expanded={mode !== null} onClick={() => setMode(mode ? null : 'menu')}>
          {mode ? 'Cerrar' : 'Opciones'}<span className="sr-only"> de {player.name}</span>
        </button>
      </div>
      {!player.linked && secret && <p className="secret">Código privado: <strong>{formatSecret(secret)}</strong></p>}
      {mode === 'menu' && (
        <div className="link-row">
          <Button tone="plain" onClick={() => setMode('edit')}>Editar</Button>
          <Button tone="plain" onClick={() => setMode('code')}>Nuevo código privado</Button>
          <Button tone="red" disabled={busy} onClick={() => guard(() => run('removePlayer', { playerId: player.id }))}>Retirar</Button>
        </div>
      )}
      {mode === 'code' && (
        <div className="stack">
          <p>{player.linked ? `El celular actual de ${player.name} quedará desvinculado.` : 'El código anterior dejará de servir.'}</p>
          <Button disabled={busy} onClick={newCode}>Generar código</Button>
        </div>
      )}
      {mode === 'edit' && (
        <PlayerForm initial={player} submitLabel="Guardar cambios" onSubmit={async ({ name, avatar }) => {
          if (await run('updateProfile', { playerId: player.id, name, avatar })) setMode(null)
          return false
        }} />
      )}
    </li>
  )
}

/** Lista editable de participantes para el anfitrión. */
export function Roster({ room, run }) {
  const [secrets, setSecrets] = useState(() => getRoom(room.code)?.secrets ?? {})
  const keepSecret = (id, secret) => {
    saveRoom(room.code, { secrets: { [id]: secret } })
    setSecrets((current) => ({ ...current, [id]: secret }))
  }
  const add = async ({ name, avatar }) => {
    const data = await run('addProfile', { name, avatar })
    if (data) keepSecret(data.mine.secretFor, data.secret)
    return data
  }
  return (
    <Panel title={`Jugadores: ${room.players.length} de 20`}>
      <ul className="roster">
        {room.players.map((p) => <RosterItem key={p.id} player={p} secret={secrets[p.id]} run={run} onSecret={keepSecret} />)}
      </ul>
      <details className="more">
        <summary>Agregar participante</summary>
        <p className="hint">Crea el perfil y dale el código privado a quien lo usará, por ejemplo al familiar que ayuda a un abuelo.</p>
        <PlayerForm submitLabel="Agregar" onSubmit={add} />
      </details>
    </Panel>
  )
}
