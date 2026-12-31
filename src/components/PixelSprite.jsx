/** Dibuja un sprite de 12x12 como SVG nítido a cualquier tamaño. */
export function PixelSprite({ sprite, size = 48, label, className = '' }) {
  const paths = {}
  sprite.rows.forEach((half, y) => {
    const row = half + [...half].reverse().join('')
    for (let x = 0; x < row.length; x += 1) {
      if (row[x] !== '.') (paths[row[x]] ??= []).push(`M${x} ${y}h1v1h-1z`)
    }
  })
  return (
    <svg
      className={`sprite ${className}`} width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges"
      role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}
    >
      {Object.entries(paths).map(([key, d]) => <path key={key} fill={sprite.colors[key]} d={d.join('')} />)}
    </svg>
  )
}
