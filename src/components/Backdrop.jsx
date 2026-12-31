// Fondo de estrellas y confeti lento. Posiciones fijas calculadas una sola vez.
const COLORS = ['#51A7FF', '#FF5364', '#FFD447', '#55DF91']
const seeded = (i, salt) => ((Math.sin(i * 127.1 + salt * 311.7) * 43758.5453) % 1 + 1) % 1

const STARS = Array.from({ length: 46 }, (_, i) => ({
  left: `${(seeded(i, 1) * 100).toFixed(2)}%`,
  top: `${(seeded(i, 2) * 100).toFixed(2)}%`,
  '--size': `${i % 7 === 0 ? 4 : 2}px`,
  animationDelay: `${(seeded(i, 3) * -6).toFixed(2)}s`,
}))

const pieces = (count) => Array.from({ length: count }, (_, i) => ({
  left: `${(seeded(i, 4) * 100).toFixed(2)}%`,
  background: COLORS[i % COLORS.length],
  animationDuration: `${(4 + seeded(i, 5) * 4).toFixed(2)}s`,
  animationDelay: `${(seeded(i, 6) * -8).toFixed(2)}s`,
}))
const FEW = pieces(10)
const MANY = pieces(54)

export function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      {STARS.map((style, i) => <i key={i} className="star" style={style} />)}
      {FEW.map((style, i) => <i key={i} className="confetti confetti--dim" style={style} />)}
    </div>
  )
}

export function Confetti() {
  return (
    <div className="confetti-layer" aria-hidden="true">
      {MANY.map((style, i) => <i key={i} className="confetti" style={style} />)}
    </div>
  )
}
