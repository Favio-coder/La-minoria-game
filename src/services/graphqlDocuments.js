// Documentos GraphQL generados desde una tabla de argumentos. Una prueba los valida contra el esquema.
const SNAPSHOT = 'roomId version serverNow state mine secret'
const RECEIPT = 'roundId playerId value'
const ROOM = { roomId: 'ID!' }
const PLAYER = { ...ROOM, playerId: 'ID!' }
const ACTION = { ...PLAYER, roundId: 'ID!' }
const PROFILE = { name: 'String!', avatar: 'String!' }

const mutations = {
  createRoom: {},
  joinRoom: { code: 'String!', ...PROFILE, consent: 'Boolean!' },
  watchRoom: { code: 'String!' },
  claimProfile: { code: 'String!', accessCode: 'String!', consent: 'Boolean!' },
  recoverHost: { code: 'String!', hostSecret: 'String!' },
  addProfile: { ...ROOM, ...PROFILE },
  resetProfileCode: PLAYER,
  updateProfile: { ...PLAYER, ...PROFILE },
  setReady: { ...PLAYER, ready: 'Boolean!' },
  removePlayer: PLAYER,
  updateConfig: { ...ROOM, config: 'AWSJSON!' },
  startMatch: ROOM,
  pause: ROOM,
  resume: ROOM,
  advance: { ...ROOM, roundId: 'ID!', phase: 'String!' },
  voidRound: { ...ROOM, reason: 'String!' },
  nextMatch: ROOM,
  endNight: ROOM,
  selectQuestion: { ...ACTION, questionId: 'ID!' },
  castVote: { ...ACTION, choice: 'String!' },
  castPrediction: { ...ACTION, choice: 'String!' },
  submitEstimate: { ...ACTION, value: 'Float!' },
  tick: ROOM,
  heartbeat: ROOM,
}
const RECEIPTS = ['castVote', 'castPrediction', 'submitEstimate']

function build(kind, name, args, fields) {
  const keys = Object.keys(args)
  const declared = keys.length ? `(${keys.map((k) => `$${k}: ${args[k]}`).join(', ')})` : ''
  const passed = keys.length ? `(${keys.map((k) => `${k}: $${k}`).join(', ')})` : ''
  return `${kind} ${name}${declared} { ${name}${passed} { ${fields} } }`
}

export const DOCUMENTS = {
  ...Object.fromEntries(Object.entries(mutations).map(([name, args]) =>
    [name, build('mutation', name, args, RECEIPTS.includes(name) ? RECEIPT : SNAPSHOT)])),
  getRoomState: build('query', 'getRoomState', ROOM, SNAPSHOT),
  onRoomEvent: build('subscription', 'onRoomEvent', ROOM, 'roomId version serverNow state'),
}

/** Solo los argumentos que declara la operación. */
export function pickArgs(name, args) {
  const allowed = name === 'getRoomState' ? ROOM : mutations[name]
  return Object.fromEntries(Object.keys(allowed).map((k) => [k, args[k]]))
}
