// 20 dispositivos simultáneos contra un servidor local: node scripts/load-test.mjs [url]
// Sirve para comprobar votos concurrentes, eventos y tiempos de extremo a extremo.
const base = process.argv[2] ?? 'http://127.0.0.1:5173'
const stamp = Date.now()
const op = async (device, operation, args) => {
  const response = await fetch(`${base}/api/op`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-device': `${device}-${stamp}` },
    body: JSON.stringify({ operation, args }),
  })
  const { data, error } = await response.json()
  if (error) throw new Error(`${operation}: ${error.message}`)
  return data
}
const check = (ok, message) => { if (!ok) throw new Error(message) }
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const { roomId, state } = await op('host', 'createRoom')
const joined = await Promise.all(Array.from({ length: 20 }, (_, i) =>
  op(`d${i}`, 'joinRoom', { code: state.code, name: `Jugador ${i + 1}`, avatar: 'robot', consent: true })))
const players = joined.map((data, i) => ({ device: `d${i}`, playerId: data.mine.playerIds[0], events: [] }))
for (const p of players) {
  const response = await fetch(`${base}/api/events?${new URLSearchParams({ roomId, device: `${p.device}-${stamp}` })}`)
  ;(async () => {
    for await (const chunk of response.body.pipeThrough(new TextDecoderStream())) {
      for (const line of chunk.split('\n')) if (line.startsWith('data: ')) p.events.push(line)
    }
  })().catch(() => {})
}
await op('host', 'startMatch', { roomId })
let view = (await op('host', 'getRoomState', { roomId })).state
const strategist = players.find((p) => p.playerId === view.round.strategistId)
const { mine } = await op(strategist.device, 'getRoomState', { roomId })
await op(strategist.device, 'selectQuestion', { roomId, playerId: strategist.playerId, roundId: view.round.id, questionId: mine.offers[0].id })
const roundId = view.round.id
const started = performance.now()
await Promise.all(players.map((p, i) => op(p.device, 'castVote', { roomId, playerId: p.playerId, roundId, choice: i < 13 ? 'A' : 'B' })))
console.log(`20 votos simultáneos en ${Math.round(performance.now() - started)} ms`)
const advance = async (phase) => {
  do {
    view = (await op('host', 'getRoomState', { roomId })).state
    await sleep(Math.max(100, (view.deadlineAt ?? 0) - Date.now() + 20))
    await Promise.all(players.map((p) => op(p.device, 'tick', { roomId })))
    view = (await op('host', 'getRoomState', { roomId })).state
  } while (view.phase !== phase)
}
await advance('REVEAL_RESULT')
check(view.round.result.counts.A === 13 && view.round.result.counts.B === 7, 'conteo incorrecto')
check(view.players.filter((p) => p.status === 'alive').length === 13, 'supervivientes incorrectos')
const expected = players.indexOf(strategist) < 13 ? 165 : 130
check(view.players.reduce((sum, p) => sum + p.nightPoints, 0) === expected, 'puntos duplicados o perdidos')
check(new Set(players.map((p) => p.events.length)).size === 1, 'no todos recibieron los mismos eventos')
console.log(`Correcto: 13/7, ${expected} puntos en total, ${players[0].events.length} eventos por dispositivo.`)
process.exit(0)
