import { Countdown } from '../Countdown.jsx'
import { Selecting } from './Selecting.jsx'
import { Voting } from './Voting.jsx'
import { Closed, Counts, Result } from './Reveal.jsx'
import { Numeric } from './Numeric.jsx'
import { Paused, Podium } from './Endings.jsx'

const VIEWS = {
  SELECTING: Selecting, VOTING: Voting, NUMERIC: Numeric, CLOSED: Closed, REVEAL_COUNTS: Counts,
  REVEAL_RESULT: Result, PAUSED: Paused, MATCH_END: Podium, NIGHT_END: Podium,
}
const TIMED = {
  SELECTING: ['selectSec', 'Tiempo para elegir'],
  VOTING: ['voteSec', 'Tiempo para votar'],
  NUMERIC: ['numericSec', 'Tiempo para responder'],
}

/** Escena de la fase actual. Sin `me` (anfitrión o tablero) solo muestra lo público. */
export function Stage({ room, offset, me = null, mine, run }) {
  const View = VIEWS[room.phase]
  const playerOf = (id) => room.players.find((p) => p.id === id)
  const timed = TIMED[room.phase]
  return (
    <div className="stage" key={`${room.round?.id}${room.phase}`}>
      {timed && <Countdown deadlineAt={room.deadlineAt} offset={offset} total={room.config[timed[0]]} label={timed[1]} />}
      <View room={room} offset={offset} me={me} mine={mine} run={run} playerOf={playerOf} />
    </div>
  )
}
