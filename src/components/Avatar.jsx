import { AVATARS } from '../assets/sprites.js'
import { PixelSprite } from './PixelSprite.jsx'

export function Avatar({ id, size = 48, fallen = false }) {
  const sprite = AVATARS[id] ?? AVATARS.robot
  return (
    <span className={`avatar ${fallen ? 'avatar--fallen' : ''}`} style={{ background: sprite.background }}>
      <PixelSprite sprite={sprite} size={size} />
    </span>
  )
}
