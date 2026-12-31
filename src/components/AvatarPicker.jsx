import { AVATARS, AVATAR_NAMES } from '../assets/sprites.js'
import { Avatar } from './Avatar.jsx'

export function AvatarPicker({ value, onChange }) {
  return (
    <fieldset className="avatar-picker">
      <legend>Elige tu avatar</legend>
      <div className="avatar-picker__grid">
        {Object.keys(AVATARS).map((id) => (
          <label key={id} className="avatar-option">
            <input type="radio" name="avatar" value={id} checked={value === id} onChange={() => onChange(id)} />
            <Avatar id={id} size={44} />
            <span>{AVATAR_NAMES[id]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
