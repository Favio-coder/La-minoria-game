// Casos de uso del servidor: identidad, permisos, plazos y persistencia.
// Independiente de AWS: recibe un almacén y una función de publicación.
import { createHash, randomInt, randomUUID } from 'node:crypto'
import { CATEGORIES, DILEMMAS } from './questions/dilemmas.js'
import { fail } from './errors.js'
import * as engine from './game/engine.js'
import { publicView } from './game/view.js'

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const ROOM_TTL_MS = 48 * 3600 * 1000
const PRESENCE_MS = 100 * 1000
const MAX_OBSERVERS = 30
const MIN_DILEMMAS = 24
const MAX_WRITE_ATTEMPTS = 40

const LIMITS = {
  // ámbito: [intentos por dispositivo, intentos por red, ventana en segundos]
  create: [6, 40, 3600],
  join: [30, 200, 600],
  secret: [10, 40, 600],
}

const secureRandom = () => randomInt(2 ** 32) / 2 ** 32
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const makeCode = (length) => Array.from({ length }, () => ALPHABET[randomInt(ALPHABET.length)]).join('')
const normalizeCode = (value) => String(value ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24)
const hashSecret = (roomId, secret) => createHash('sha256').update(`${roomId}:${secret}`).digest('hex')
const nameKey = (name) => name.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

// ---------- Validación de entradas ----------

function cleanName(value) {
  const name = String(value ?? '').normalize('NFC').trim().replace(/\s+/g, ' ')
  if (!/^[\p{L}\p{N}][\p{L}\p{N} .'-]{0,15}$/u.test(name)) {
    fail('BAD_NAME', 'Escribe un nombre de 1 a 16 letras o números.')
  }
  return name
}

function cleanAvatar(value) {
  if (!/^[a-z]{2,16}$/.test(String(value))) fail('BAD_AVATAR', 'Elige un avatar.')
  return value
}

function cleanConfig(input, current) {
  const next = { ...current }
  const ranges = { selectSec: [10, 60], voteSec: [10, 60], numericSec: [15, 90], matches: [1, 5] }
  for (const [key, [min, max]] of Object.entries(ranges)) {
    if (input[key] === undefined) continue
    if (!Number.isInteger(input[key]) || input[key] < min || input[key] > max) {
      fail('BAD_CONFIG', `El valor debe estar entre ${min} y ${max}.`)
    }
    next[key] = input[key]
  }
  if (input.autoAdvance !== undefined) next.autoAdvance = input.autoAdvance === true
  if (input.categories !== undefined) {
    if (!Array.isArray(input.categories)) fail('BAD_CONFIG', 'Categorías no válidas.')
    next.categories = CATEGORIES.map((c) => c.id).filter((id) => input.categories.includes(id))
    const available = DILEMMAS.filter((q) => next.categories.includes(q.category)).length
    if (available < MIN_DILEMMAS) fail('BAD_CONFIG', 'Deja activas al menos dos categorías.')
  }
  return next
}

// ---------- Permisos ----------

const isHost = (s, identity) => s.hostIdentity === identity
const ownIds = (s, identity) => s.players.filter((p) => p.device === identity).map((p) => p.id)
const isMember = (s, identity) => isHost(s, identity) || s.observers.includes(identity) || ownIds(s, identity).length > 0

function requireHost(s, identity) {
  if (!isHost(s, identity)) fail('FORBIDDEN', 'Solo el anfitrión puede hacer esto.')
}

function requireOwn(s, identity, playerId) {
  const player = s.players.find((p) => p.id === playerId)
  if (!player || player.device !== identity) fail('FORBIDDEN', 'Ese perfil no está vinculado a este celular.')
  return player
}

function requireLobby(s) {
  if (s.phase !== 'LOBBY') fail('BAD_PHASE', 'Solo se puede cambiar en la sala de espera.')
}

function requireRound(s, roundId, phase) {
  if (s.round?.id !== roundId || s.phase !== phase) fail('CLOSED', 'Ese turno ya cerró.')
}

export function createService({ store, publish, now = Date.now, random = secureRandom, onPublishError = () => {} }) {
  const context = () => ({ now: now(), random, newId: randomUUID })

  async function limit(scope, { identity, ip }) {
    const [perDevice, perNetwork, windowSec] = LIMITS[scope]
    const [device, network] = await Promise.all([
      store.hitRate(`${scope}#id#${identity}`, windowSec, now()),
      store.hitRate(`${scope}#ip#${ip}`, windowSec, now()),
    ])
    if (device > perDevice || network > perNetwork) {
      fail('RATE_LIMIT', 'Demasiados intentos. Espera unos minutos.')
    }
  }

  async function load(roomId) {
    const state = typeof roomId === 'string' ? await store.getState(roomId) : null
    if (!state || state.expiresAt <= now()) fail('NOT_FOUND', 'No encontramos esa sala.')
    return state
  }

  async function roomIdByCode(code) {
    const roomId = await store.findRoom(normalizeCode(code))
    return roomId ?? fail('NOT_FOUND', 'No encontramos esa sala. Revisa el código.')
  }

  async function announce(state) {
    // El estado ya está guardado: si publicar falla, los clientes lo recuperan al consultar.
    try {
      await publish({ roomId: state.roomId, version: state.version, serverNow: now(), state: publicView(state) })
    } catch (error) {
      onPublishError(error)
    }
  }

  /**
   * Lee, transforma y guarda con condición de versión; ante conflicto relee.
   * `change` devuelve false para no guardar, o { result } para auditar un resultado.
   */
  async function mutate(roomId, change, { silent = false } = {}) {
    for (let attempt = 0; attempt < MAX_WRITE_ATTEMPTS; attempt += 1) {
      const current = await load(roomId)
      const draft = structuredClone(current)
      const outcome = await change(draft)
      if (outcome === false) return current
      draft.version = current.version + 1
      if (await store.putState(draft, current.version, outcome?.result)) {
        if (!silent) await announce(draft)
        return draft
      }
      await sleep(10 + secureRandom() * Math.min(20 * (attempt + 1), 200))
    }
    return fail('BUSY', 'La sala está ocupada. Intenta otra vez.')
  }

  async function snapshot(s, identity, secret = null, secretFor = null) {
    const playerIds = ownIds(s, identity)
    const phase = engine.effectivePhase(s)
    const strategist = phase === 'SELECTING' && playerIds.includes(s.round.strategistId)
    const actions = {}
    if (s.round) {
      const found = await Promise.all(playerIds.map((id) => store.getAction(s.roomId, s.round.id, id)))
      for (const action of found) if (action) actions[action.playerId] = action.value
    }
    return {
      roomId: s.roomId,
      version: s.version,
      serverNow: now(),
      state: publicView(s),
      mine: {
        isHost: isHost(s, identity),
        playerIds,
        secretFor,
        roundId: s.round?.id ?? null,
        actions,
        offers: strategist
          ? s.round.offers.map((id) => {
              const { text, optionA, optionB, category } = engine.getQuestion(id)
              return { id, text, optionA, optionB, category }
            })
          : [],
      },
      secret,
    }
  }

  function addPlayer(s, { name, avatar, device }) {
    if (s.players.length >= engine.MAX_PLAYERS) fail('FULL', 'La sala ya tiene 20 jugadores.')
    const clean = cleanName(name)
    if (s.players.some((p) => nameKey(p.name) === nameKey(clean))) {
      fail('NAME_TAKEN', 'Ese nombre ya está en la sala. Prueba con otro.')
    }
    const code = makeCode(8)
    const player = {
      id: randomUUID(), name: clean, avatar: cleanAvatar(avatar), ready: false,
      status: s.phase === 'LOBBY' ? 'alive' : 'waiting', nightPoints: 0, spectatorPoints: 0, wins: 0,
      device, connected: Boolean(device), codeHash: hashSecret(s.roomId, code),
    }
    s.players.push(player)
    return { player, code }
  }

  function requireConsent(value) {
    if (value !== true) fail('CONSENT', 'Debes aceptar que se muestre tu nombre si quedas eliminado.')
  }

  /** Aplica la transición vencida que corresponda; repetirla no tiene efecto. */
  async function reconcile(roomId) {
    let state = await mutate(roomId, (s) => {
      const ctx = context()
      if (s.phase === 'COUNTING') return false
      if (s.deadlineAt === null || ctx.now < s.deadlineAt) return false
      if (s.phase === 'SELECTING') return void engine.autoSelect(s, ctx)
      if (s.phase === 'VOTING' || s.phase === 'NUMERIC') return void engine.beginCount(s, ctx)
      return { result: engine.advance(s, ctx) }
    })
    if (state.phase === 'COUNTING') {
      const roundId = state.round.id
      // La votación ya está cerrada, así que esta lectura consistente es definitiva.
      const actions = await store.listActions(roomId, roundId)
      state = await mutate(roomId, (s) => {
        if (s.phase !== 'COUNTING' || s.round.id !== roundId) return false
        return void engine.settle(s, context(), actions)
      })
    }
    return state
  }

  /** Guarda una acción privada solo si el turno sigue abierto. No publica nada. */
  async function act({ roomId, roundId, playerId }, identity, phase, type, value, status) {
    const s = await load(roomId)
    const player = requireOwn(s, identity, playerId)
    requireRound(s, roundId, phase)
    if (status && player.status !== status) fail('FORBIDDEN', 'Este perfil no puede participar en este turno.')
    if (type === 'ESTIMATE' && !s.round.contenders.includes(playerId)) {
      fail('FORBIDDEN', 'Este perfil no participa en este duelo.')
    }
    const saved = await store.putAction({ roomId, roundId, playerId, type, value, phase, now, ttl: s.expiresAt })
    if (!saved) fail('CLOSED', 'El tiempo terminó. Vale tu última respuesta confirmada.')
    return { roundId, playerId, value: String(value) }
  }

  const hostChange = (change) => async ({ roomId, ...args }, who) => {
    const state = await mutate(roomId, (s) => {
      requireHost(s, who.identity)
      return change(s, context(), args)
    })
    return snapshot(state, who.identity)
  }

  const operations = {
    async createRoom(_args, who) {
      await limit('create', who)
      const hostSecret = makeCode(12)
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const roomId = randomUUID()
        const state = {
          roomId, code: makeCode(6), version: 1, phase: 'LOBBY', deadlineAt: null,
          createdAt: now(), expiresAt: now() + ROOM_TTL_MS,
          hostIdentity: who.identity, hostSecretHash: hashSecret(roomId, hostSecret), observers: [],
          config: structuredClone(engine.DEFAULT_CONFIG), players: [], matchNumber: 0, match: null, round: null,
          paused: null, nightUsed: [], nightWinnerIds: [], audit: [],
        }
        if (await store.createRoom(state)) return snapshot(state, who.identity, hostSecret)
      }
      return fail('BUSY', 'No se pudo crear la sala. Intenta otra vez.')
    },

    async joinRoom({ code, name, avatar, consent }, who) {
      await limit('join', who)
      requireConsent(consent)
      const roomId = await roomIdByCode(code)
      let added
      const state = await mutate(roomId, (s) => {
        if (ownIds(s, who.identity).length >= 6) fail('FULL', 'Este celular ya tiene seis perfiles.')
        added = addPlayer(s, { name, avatar, device: who.identity })
      })
      await store.putPresence(roomId, who.identity, now(), state.expiresAt)
      return snapshot(state, who.identity, added.code, added.player.id)
    },

    async watchRoom({ code }, who) {
      await limit('join', who)
      const state = await mutate(await roomIdByCode(code), (s) => {
        if (isMember(s, who.identity)) return false
        if (s.observers.length >= MAX_OBSERVERS) s.observers.shift()
        return void s.observers.push(who.identity)
      }, { silent: true })
      return snapshot(state, who.identity)
    },

    async claimProfile({ code, accessCode, consent }, who) {
      await limit('secret', who)
      requireConsent(consent)
      const roomId = await roomIdByCode(code)
      const hash = hashSecret(roomId, normalizeCode(accessCode))
      const renewed = makeCode(8)
      let claimedId
      const state = await mutate(roomId, (s) => {
        const player = s.players.find((p) => p.codeHash === hash)
        if (!player) fail('BAD_SECRET', 'Ese código privado no es válido.')
        claimedId = player.id
        // El código es de un solo uso: quien lo conocía antes pierde el acceso.
        Object.assign(player, { device: who.identity, connected: true, codeHash: hashSecret(roomId, renewed) })
      })
      await store.putPresence(roomId, who.identity, now(), state.expiresAt)
      return snapshot(state, who.identity, renewed, claimedId)
    },

    async recoverHost({ code, hostSecret }, who) {
      await limit('secret', who)
      const roomId = await roomIdByCode(code)
      const hash = hashSecret(roomId, normalizeCode(hostSecret))
      const state = await mutate(roomId, (s) => {
        if (s.hostSecretHash !== hash) fail('BAD_SECRET', 'Esa clave de anfitrión no es válida.')
        s.hostIdentity = who.identity
      })
      return snapshot(state, who.identity)
    },

    async addProfile({ roomId, name, avatar }, who) {
      let added
      const state = await mutate(roomId, (s) => {
        requireHost(s, who.identity)
        requireLobby(s)
        added = addPlayer(s, { name, avatar, device: null })
      })
      return snapshot(state, who.identity, added.code, added.player.id)
    },

    async resetProfileCode({ roomId, playerId }, who) {
      const code = makeCode(8)
      const state = await mutate(roomId, (s) => {
        requireHost(s, who.identity)
        requireLobby(s)
        const player = s.players.find((p) => p.id === playerId) ?? fail('NOT_FOUND', 'No encontramos ese perfil.')
        // Desvincula el celular anterior: su dueño lo nota y nadie comparte el acceso en secreto.
        Object.assign(player, { device: null, connected: false, ready: false, codeHash: hashSecret(roomId, code) })
      })
      return snapshot(state, who.identity, code, playerId)
    },

    async updateProfile({ roomId, playerId, name, avatar }, who) {
      const state = await mutate(roomId, (s) => {
        const player = s.players.find((p) => p.id === playerId) ?? fail('NOT_FOUND', 'No encontramos ese perfil.')
        if (!isHost(s, who.identity)) requireOwn(s, who.identity, playerId)
        requireLobby(s)
        const clean = cleanName(name)
        if (s.players.some((p) => p.id !== playerId && nameKey(p.name) === nameKey(clean))) {
          fail('NAME_TAKEN', 'Ese nombre ya está en la sala. Prueba con otro.')
        }
        Object.assign(player, { name: clean, avatar: cleanAvatar(avatar) })
      })
      return snapshot(state, who.identity)
    },

    async setReady({ roomId, playerId, ready }, who) {
      const state = await mutate(roomId, (s) => {
        requireOwn(s, who.identity, playerId).ready = ready === true
        requireLobby(s)
      })
      return snapshot(state, who.identity)
    },

    removePlayer: hostChange((s, _ctx, { playerId }) => {
      requireLobby(s)
      s.players = s.players.filter((p) => p.id !== playerId)
    }),

    updateConfig: hostChange((s, _ctx, { config }) => {
      requireLobby(s)
      let input = config
      if (typeof config === 'string') {
        try { input = JSON.parse(config) } catch { fail('BAD_CONFIG', 'Configuración no válida.') }
      }
      s.config = cleanConfig(input ?? {}, s.config)
    }),

    startMatch: hostChange((s, ctx) => void engine.startMatch(s, ctx)),
    pause: hostChange((s, ctx) => void engine.pause(s, ctx)),
    resume: hostChange((s, ctx) => void engine.resume(s, ctx)),
    nextMatch: hostChange((s, ctx) => void engine.nextMatch(s, ctx)),
    endNight: hostChange((s, ctx) => void engine.endNight(s, ctx)),

    // El turno y la fase que veía el anfitrión evitan que un doble toque salte dos pantallas.
    advance: hostChange((s, ctx, { roundId, phase }) => {
      if (s.round?.id !== roundId || s.phase !== phase) return false
      if (phase === 'CLOSED') fail('BAD_PHASE', 'Espera a que termine el suspenso.')
      return { result: engine.advance(s, ctx) }
    }),

    voidRound: hostChange((s, ctx, { reason }) => {
      const text = String(reason ?? '').trim().slice(0, 120)
      if (text.length < 3) fail('BAD_REASON', 'Escribe el motivo de la anulación.')
      engine.voidRound(s, ctx, text)
    }),

    async selectQuestion({ roomId, playerId, roundId, questionId }, who) {
      const state = await mutate(roomId, (s) => {
        requireOwn(s, who.identity, playerId)
        requireRound(s, roundId, 'SELECTING')
        const ctx = context()
        if (s.round.strategistId !== playerId) fail('FORBIDDEN', 'No eres el estratega de este turno.')
        if (ctx.now >= s.deadlineAt) fail('CLOSED', 'El tiempo para elegir terminó.')
        engine.selectQuestion(s, ctx, questionId)
      })
      return snapshot(state, who.identity)
    },

    async castVote({ choice, ...ref }, who) {
      if (choice !== 'A' && choice !== 'B') fail('BAD_CHOICE', 'Elige A o B.')
      return act(ref, who.identity, 'VOTING', 'VOTE', choice, 'alive')
    },

    async castPrediction({ choice, ...ref }, who) {
      if (choice !== 'A' && choice !== 'B') fail('BAD_CHOICE', 'Elige A o B.')
      return act(ref, who.identity, 'VOTING', 'PREDICTION', choice, 'dead')
    },

    async submitEstimate({ value, ...ref }, who) {
      if (!Number.isFinite(value) || Math.abs(value) > 1e12) fail('BAD_VALUE', 'Escribe un número válido.')
      return act(ref, who.identity, 'NUMERIC', 'ESTIMATE', value, null)
    },

    async tick({ roomId }, who) {
      if (!isMember(await load(roomId), who.identity)) fail('FORBIDDEN', 'No perteneces a esta sala.')
      return snapshot(await reconcile(roomId), who.identity)
    },

    async heartbeat({ roomId }, who) {
      let state = await load(roomId)
      if (!isMember(state, who.identity)) fail('FORBIDDEN', 'No perteneces a esta sala.')
      await store.putPresence(roomId, who.identity, now(), state.expiresAt)
      const seen = await store.listPresence(roomId)
      const online = new Set(seen.filter((p) => p.at > now() - PRESENCE_MS).map((p) => p.identity))
      const connected = (p) => Boolean(p.device) && online.has(p.device)
      if (state.players.some((p) => p.connected !== connected(p))) {
        state = await mutate(roomId, (s) => {
          for (const p of s.players) p.connected = connected(p)
        })
      }
      return snapshot(state, who.identity)
    },

    async getRoomState({ roomId }, who) {
      const state = await load(roomId)
      if (!isMember(state, who.identity)) fail('FORBIDDEN', 'No perteneces a esta sala.')
      return snapshot(state, who.identity)
    },

    /** Se ejecuta al establecer la suscripción: rechaza a quien no es miembro. */
    async onRoomEvent({ roomId }, who) {
      if (!isMember(await load(roomId), who.identity)) fail('FORBIDDEN', 'No perteneces a esta sala.')
      return null
    },
  }

  return {
    async handle(operation, args, who) {
      if (!who?.identity) fail('UNAUTHENTICATED', 'Falta la identidad del dispositivo.')
      if (!Object.hasOwn(operations, operation)) fail('UNKNOWN', 'Operación desconocida.')
      return operations[operation](args ?? {}, who)
    },
  }
}
