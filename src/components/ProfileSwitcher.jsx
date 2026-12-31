import { Avatar } from './Avatar.jsx'

/** Cambia entre los perfiles vinculados a este celular. */
export function ProfileSwitcher({ profiles, activeId, pending, onChange }) {
  if (profiles.length < 2) return null
  return (
    <nav className="switcher" aria-label="Cambiar jugador">
      <span className="switcher__label">¿Quién juega ahora?</span>
      <div className="switcher__list">
        {profiles.map((p) => (
          <button key={p.id} type="button" className="switcher__item" aria-pressed={p.id === activeId} onClick={() => onChange(p.id)}>
            <Avatar id={p.avatar} size={32} fallen={p.status === 'dead'} />
            <span>{p.name}</span>
            {pending.includes(p.id) && <em>Le toca</em>}
          </button>
        ))}
      </div>
    </nav>
  )
}
