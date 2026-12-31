import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Button } from '../components/Button.jsx'
import { Notice } from '../components/Notice.jsx'
import { Panel } from '../components/Panel.jsx'
import { CONSENT_TEXT, PlayerForm } from '../components/PlayerForm.jsx'
import { useBusy } from '../hooks/useBusy.js'
import { call } from '../services/api.js'
import { normalizeCode, saveLastRoom, saveRoom } from '../services/storage.js'

const MODES = [['new', 'Soy nuevo'], ['secret', 'Tengo un código privado']]

function SecretForm({ label, help, submitLabel, consentText, onSubmit }) {
  const [secret, setSecret] = useState('')
  const [consent, setConsent] = useState(false)
  const [busy, guard] = useBusy()
  const submit = (event) => {
    event.preventDefault()
    guard(() => onSubmit({ secret, consent }))
  }
  return (
    <form className="stack" onSubmit={submit}>
      <p>{help}</p>
      <label className="field">
        <span>{label}</span>
        <input value={secret} onChange={(e) => setSecret(e.target.value.toUpperCase())} required maxLength={20} autoComplete="off" autoCapitalize="characters" />
      </label>
      {consentText && (
        <label className="check">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required />
          <span>{consentText}</span>
        </label>
      )}
      <Button type="submit" size="lg" disabled={busy}>{busy ? 'Comprobando…' : submitLabel}</Button>
    </form>
  )
}

export function JoinPage() {
  const params = useParams()
  const navigate = useNavigate()
  const [code, setCode] = useState(() => normalizeCode(params.code))
  const [mode, setMode] = useState('new')
  const [notice, setNotice] = useState(null)

  async function enter(operation, args, view = 'room') {
    if (code.length !== 6) {
      setNotice({ id: Date.now(), message: 'El código de sala tiene 6 letras o números.' })
      return false
    }
    try {
      const data = await call(operation, { code, ...args })
      const secrets = data.mine.secretFor ? { [data.mine.secretFor]: data.secret } : {}
      saveRoom(code, { roomId: data.roomId, secrets, ...(operation === 'recoverHost' && { hostSecret: args.hostSecret }) })
      saveLastRoom({ code, view })
      navigate(`/${view}/${code}`)
      return true
    } catch (error) {
      setNotice({ id: Date.now(), message: error.message })
      return false
    }
  }

  return (
    <main className="screen">
      <Notice notice={notice} onClose={() => setNotice(null)} />
      <Link to="/" className="back-link">← Inicio</Link>
      <h1 className="stage-title">Unirse a sala</h1>
      <Panel>
        <label className="field field--code">
          <span>Código de sala</span>
          <input value={code} onChange={(e) => setCode(normalizeCode(e.target.value))} placeholder="ABC234" autoComplete="off" autoCapitalize="characters" spellCheck="false" />
        </label>
      </Panel>
      {mode !== 'host' && (
        <div className="tabs" role="group" aria-label="Forma de ingreso">
          {MODES.map(([id, label]) => <button key={id} type="button" aria-pressed={mode === id} onClick={() => setMode(id)}>{label}</button>)}
        </div>
      )}
      <Panel>
        {mode === 'new' && <PlayerForm submitLabel="Entrar a jugar" consentText={CONSENT_TEXT} onSubmit={(player) => enter('joinRoom', player)} />}
        {mode === 'secret' && (
          <SecretForm
            label="Código privado del perfil" submitLabel="Vincular a este celular" consentText={CONSENT_TEXT}
            help="Úsalo si el anfitrión creó tu perfil, si cambiaste de celular o si vas a ayudar a un familiar."
            onSubmit={({ secret, consent }) => enter('claimProfile', { accessCode: secret, consent })}
          />
        )}
        {mode === 'host' && (
          <SecretForm
            label="Clave de anfitrión" submitLabel="Recuperar control" help="Es la clave de 12 caracteres que apareció al crear la sala."
            onSubmit={({ secret }) => enter('recoverHost', { hostSecret: secret }, 'host')}
          />
        )}
      </Panel>
      <button type="button" className="text-button" onClick={() => setMode(mode === 'host' ? 'new' : 'host')}>
        {mode === 'host' ? 'Volver a entrar como jugador' : 'Soy el anfitrión y cambié de celular'}
      </button>
    </main>
  )
}
