import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

export function QrCode({ value, label }) {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    let active = true
    QRCode.toDataURL(value, { margin: 2, width: 360, color: { dark: '#141321', light: '#ffffff' } })
      .then((data) => active && setUrl(data))
    return () => { active = false }
  }, [value])
  return url && <img className="qr" src={url} alt={label} width="180" height="180" />
}
