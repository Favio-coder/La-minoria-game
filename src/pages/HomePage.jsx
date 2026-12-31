import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { AVATARS, ICONS } from '../assets/sprites.js'
import { Button } from '../components/Button.jsx'
import { Notice } from '../components/Notice.jsx'
import { Panel } from '../components/Panel.jsx'
import { PixelSprite } from '../components/PixelSprite.jsx'
import { Wordmark } from '../components/Wordmark.jsx'
import { SoundToggle } from '../components/SoundToggle.jsx'
import { useBusy } from '../hooks/useBusy.js'
import { call } from '../services/api.js'
import { getLastRoom, saveLastRoom, saveRoom } from '../services/storage.js'

const CAST = ['abuela', 'llama', 'robot', 'gato', 'abuelo']

export function HomePage() {
  const navigate = useNavigate()
  const [busy, guard] = useBusy()
  const [notice, setNotice] = useState(null)
  const last = getLastRoom()

  const create = () => guard(async () => {
    try {
      const data = await call('createRoom')
      const { code } = data.state
      saveRoom(code, { roomId: data.roomId, hostSecret: data.secret })
      saveLastRoom({ code, view: 'host' })
      navigate(`/host/${code}`)
    } catch (error) {
      setNotice({ id: Date.now(), message: error.message })
    }
  })

  return (
    <main className="screen screen--home">
      <Notice notice={notice} onClose={() => setNotice(null)} />
      <div className="marquee">
        <p className="eyebrow">Edición familiar de Año Nuevo 2027</p>
        <h1 className="logo"><span><Wordmark /></span><em>SOBREVIVE</em></h1>
        <div className="cast" aria-hidden="true">
          {CAST.map((id, i) => <span key={id} style={{ '--i': i }}><PixelSprite sprite={AVATARS[id]} size={52} /></span>)}
        </div>
      </div>
      <div className="stack">
        <Button size="xl" onClick={create} disabled={busy}>{busy ? 'Creando…' : 'Crear sala'}</Button>
        <Link className="btn btn--blue btn--xl" to="/join">Unirse a sala</Link>
        {last && <Link className="btn btn--plain btn--md" to={`/${last.view}/${last.code}`}>Volver a la sala {last.code}</Link>}
      </div>
      <Panel title="Cómo se juega">
        <ol className="how-to">
          <li><PixelSprite sprite={ICONS.crown} size={36} /><span>Un estratega elige una pregunta con opciones A y B.</span></li>
          <li><PixelSprite sprite={ICONS.heart} size={36} /><span>Todos votan en secreto. Los que quedan en minoría caen.</span></li>
          <li><PixelSprite sprite={ICONS.trophy} size={36} /><span>El último con vida gana. Conversen, negocien y convenzan.</span></li>
        </ol>
      </Panel>
      <SoundToggle />
    </main>
  )
}
