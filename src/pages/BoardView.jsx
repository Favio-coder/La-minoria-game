import { InvitePanel } from '../components/InvitePanel.jsx'
import { Panel } from '../components/Panel.jsx'
import { PlayerGrid } from '../components/PlayerGrid.jsx'
import { Ranking } from '../components/Ranking.jsx'
import { Stage } from '../components/stage/Stage.jsx'

/** Tablero para TV o celular adicional: solo información pública. */
export function BoardView({ room, mine, offset, run }) {
  if (room.phase === 'LOBBY') {
    return <div className="board"><InvitePanel code={room.code} /><PlayerGrid room={room} /></div>
  }
  const finished = ['MATCH_END', 'NIGHT_END'].includes(room.phase)
  return (
    <div className={finished ? '' : 'board'}>
      <Stage room={room} mine={mine} offset={offset} run={run} />
      {!finished && (
        <aside className="stack">
          <PlayerGrid room={room} />
          <Panel><Ranking title="Clasificación" entries={room.ranking} players={room.players} limit={8} /></Panel>
        </aside>
      )}
    </div>
  )
}
