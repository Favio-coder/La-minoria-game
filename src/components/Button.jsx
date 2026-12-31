/** Botón arcade. tone: primary | blue | red | green | plain */
export function Button({ tone = 'primary', size = 'md', className = '', type = 'button', ...props }) {
  return <button type={type} className={`btn btn--${tone} btn--${size} ${className}`} {...props} />
}
