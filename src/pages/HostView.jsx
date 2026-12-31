import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../components/Button.jsx'
import { HostSettings } from '../components/HostSettings.jsx'
import { InvitePanel } from '../components/InvitePanel.jsx'
import { Panel } from '../components/Panel.jsx'
import { PlayerGrid } from '../components/PlayerGrid.jsx'
import { Ranking } from '../components/Ranking.jsx'
import { Roster } from '../components/Roster.jsx'
import { Stage } from '../components/stage/Stage.jsx'
import { formatSecret } from '../game/labels.js'
import { useBusy } from '../hooks/useBusy.js'
import { getRoom } from '../services/storage.js'

/** Acción principal del anfitrión según la fase: siempre hay una sola. */
function mainAction(room) {
  const lastMatch = room.matchNumber >= room.config.matches
  switch (room.phase) {
    case 'REVEAL_COUNTS': return ['advance', 'Continuar revelación']
    case 'REVEAL_RESULT': return ['advance', room.winnerId || room.round.purpose === 'NIGHT' ? 'Continuar' : 'Siguiente ronda']
    case 'PAUSED': return ['resume', 'Reanudar']
    case 'MATCH_END': return lastMatch ? ['endNight', 'Coronar campeón de la noche'] : ['nextMatch', 'Nueva partida']
    case 'NIGHT_END': return ['nextMatch', 'Empezar otra noche']
    default: return null
  }
}

function MoreOptions({ room, act, busy }) {
  const [reason, setReason] = useState('')
  const [confirming, setConfirming] = useState(false)
  const canVoid = !['MATCH_END', 'NIGHT_END', 'CLOSED'].includes(room.phase)
  const canEnd = room.phase === 'PAUSED' || (room.phase === 'MATCH_END' && room.matchNumber < room.config.matches)
  if (!canVoid && !canEnd) return null
  return (
    <details className="more">
      <summary>Más opciones</summary>
      {canVoid && (
        <form className="stack" onSubmit={async (e) => { e.preventDefault(); if (await act('voidRound', { reason })) setReason('') }}>
          <label className="field">
            <span>Anular este turno por una falla. Motivo (lo verán todos):</span>
            <input value={reason} onChange={(e) => setReason(e.target.value)} minLength={3} maxLength={120} required placeholder="Ejemplo: se cayó el wifi" />
          </label>
          <Button type="submit" tone="plain" disabled={busy}>Anular y repetir turno</Button>
        </form>
      )}
      {canEnd && (confirming
        ? <Button tone="red" disabled={busy} onClick={() => act('endNight')}>Sí, finalizar la noche</Button>
        : <Button tone="plain" onClick={() => setConfirming(true)}>Finalizar noche</Button>)}
      {!canEnd && <p className="hint">Para finalizar la noche antes de tiempo, primero pausa la partida.</p>}
    </details>
  )
}

function HostLobby({ room, mine, act, busy, run }) {
  const missing = Math.max(0, 5 - room.players.length)
  const unlinked = room.players.filter((p) => !p.linked)
  const notReady = room.players.filter((p) => p.linked && !p.ready).length
  const hostSecret = getRoom(room.code)?.hostSecret
  let help = notReady ? `${notReady} todavía no marcan que están listos.` : 'Todos están listos.'
  if (missing) help = `Faltan ${missing} para empezar (mínimo 5).`
  else if (unlinked.length) help = `Sin celular: ${unlinked.map((p) => p.name).join(', ')}. Vincúlalos o retíralos.`
  return (
    <>
      <h1 className="stage-title">Sala de espera</h1>
      <InvitePanel code={room.code} />
      <Roster room={room} run={run} />
      <div className="link-row">
        <Link className="btn btn--plain btn--md" to={`/join/${room.code}`}>Jugar también en este celular</Link>
        <Link className="btn btn--plain btn--md" to={`/board/${room.code}`} target="_blank">Abrir tablero para TV</Link>
      </div>
      <HostSettings key={JSON.stringify(room.config)} config={room.config} run={run} />
      {hostSecret && (
        <details className="more"><summary>Mi clave de anfitrión</summary>
          <p>Si cambias de celular, recupera el control con: <strong>{formatSecret(hostSecret)}</strong>. No la compartas.</p>
        </details>
      )}
      {mine.playerIds.length === 0 && <p className="hint">Este celular controla la sala y no vota. Puedes jugar desde otro.</p>}
      {room.matchNumber > 0 && <Button tone="plain" disabled={busy} onClick={() => act('endNight')}>Finalizar noche</Button>}
      <div className="sticky-action">
        <p>{help}</p>
        <Button size="lg" disabled={busy || missing > 0 || unlinked.length > 0} onClick={() => act('startMatch')}>
          Iniciar partida {room.matchNumber + 1}
        </Button>
      </div>
    </>
  )
}

export function HostView({ room, mine, offset, run }) {
  const [busy, guard] = useBusy()
  const act = (operation, args) => guard(() => run(operation, args))
  if (room.phase === 'LOBBY') return <HostLobby room={room} mine={mine} act={act} busy={busy} run={run} />

  const main = mainAction(room)
  const pausable = ['SELECTING', 'VOTING', 'NUMERIC', 'REVEAL_COUNTS', 'REVEAL_RESULT'].includes(room.phase)
  const args = main?.[0] === 'advance' ? { roundId: room.round.id, phase: room.phase } : {}
  const finished = ['MATCH_END', 'NIGHT_END'].includes(room.phase)
  return (
    <>
      <Stage room={room} mine={mine} offset={offset} run={run} />
      {room.lastVoid && <p className="hint">Último turno anulado: {room.lastVoid.turn}. Motivo: {room.lastVoid.reason}</p>}
      <div className="sticky-action">
        {main && <Button size="lg" disabled={busy} onClick={() => act(main[0], args)}>{main[1]}</Button>}
        {pausable && <Button tone={main ? 'plain' : 'blue'} size={main ? 'md' : 'lg'} disabled={busy} onClick={() => act('pause')}>Pausar</Button>}
      </div>
      <MoreOptions key={room.phase} room={room} act={act} busy={busy} />
      {!finished && (
        <>
          <PlayerGrid room={room} />
          <Panel><Ranking title="Clasificación" entries={room.ranking} players={room.players} /></Panel>
        </>
      )}
    </>
  )
}
