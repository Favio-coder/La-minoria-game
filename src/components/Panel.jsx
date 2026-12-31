export function Panel({ title, tone = '', className = '', children }) {
  return (
    <section className={`panel ${tone && `panel--${tone}`} ${className}`}>
      {title && <h2 className="panel__title">{title}</h2>}
      {children}
    </section>
  )
}
