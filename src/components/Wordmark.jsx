/** La fuente pixelada dibuja la Í como minúscula; se usa una I con tilde propia. */
export function Wordmark() {
  return (
    <>
      <span className="sr-only">La Minoría</span>
      <b aria-hidden="true" style={{ fontWeight: 400 }}>LA MINOR<i className="accent" style={{ fontStyle: 'normal' }}>I</i>A</b>
    </>
  )
}
