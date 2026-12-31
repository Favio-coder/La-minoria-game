import { useState } from 'react'
import { CATEGORY_LABELS } from '../game/labels.js'
import { useBusy } from '../hooks/useBusy.js'
import { Button } from './Button.jsx'

const NUMBERS = [
  ['selectSec', 'Segundos para elegir pregunta', 10, 60],
  ['voteSec', 'Segundos para votar', 10, 60],
  ['numericSec', 'Segundos para el duelo', 15, 90],
  ['matches', 'Partidas por noche', 1, 5],
]

export function HostSettings({ config, run }) {
  const [draft, setDraft] = useState(config)
  const [busy, guard] = useBusy()
  const set = (key, value) => setDraft({ ...draft, [key]: value })
  const toggle = (id) => set('categories', draft.categories.includes(id) ? draft.categories.filter((c) => c !== id) : [...draft.categories, id])
  const save = (event) => {
    event.preventDefault()
    guard(() => run('updateConfig', { config: { ...draft, suspenseSec: undefined } }))
  }
  return (
    <details className="more">
      <summary>Ajustes y categorías</summary>
      <form className="stack" onSubmit={save}>
        <fieldset className="checks">
          <legend>Categorías activas</legend>
          {Object.entries(CATEGORY_LABELS).map(([id, label]) => (
            <label key={id} className="check"><input type="checkbox" checked={draft.categories.includes(id)} onChange={() => toggle(id)} /><span>{label}</span></label>
          ))}
        </fieldset>
        {NUMBERS.map(([key, label, min, max]) => (
          <label key={key} className="field field--inline">
            <span>{label}</span>
            <input type="number" min={min} max={max} required value={draft[key]} onChange={(e) => set(key, Number(e.target.value))} />
          </label>
        ))}
        <label className="check">
          <input type="checkbox" checked={draft.autoAdvance} onChange={(e) => set('autoAdvance', e.target.checked)} />
          <span>Pasar solo a la siguiente ronda después de 10 segundos</span>
        </label>
        <Button type="submit" tone="blue" disabled={busy}>Guardar ajustes</Button>
      </form>
    </details>
  )
}
