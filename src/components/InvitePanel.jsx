import { useState } from 'react'
import { Button } from './Button.jsx'
import { Panel } from './Panel.jsx'
import { QrCode } from './QrCode.jsx'

export function InvitePanel({ code }) {
  const [copied, setCopied] = useState(false)
  const url = `${window.location.origin}/join/${code}`
  const share = async () => {
    try {
      if (navigator.share) return await navigator.share({ title: 'La Minoría: Sobrevive', text: `Únete a la sala ${code}`, url })
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      // La persona canceló o el navegador no lo permite: el enlace queda visible abajo.
    }
    return undefined
  }
  return (
    <Panel className="center invite">
      <p>Código de sala</p>
      <p className="room-code">{code}</p>
      <QrCode value={url} label={`Código QR para unirse a la sala ${code}`} />
      <p className="invite__url">{url}</p>
      <Button tone="blue" onClick={share}>{copied ? 'Enlace copiado' : 'Compartir enlace'}</Button>
    </Panel>
  )
}
