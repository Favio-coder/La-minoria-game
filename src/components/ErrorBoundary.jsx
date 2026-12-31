import { Component } from 'react'

/** Si una pantalla falla, ofrece recargar: el servidor conserva la partida y el voto. */
export class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="screen center">
        <h1>Algo salió mal en esta pantalla</h1>
        <p>Tu partida y tu voto siguen guardados.</p>
        <button type="button" className="btn btn--primary btn--lg" onClick={() => window.location.reload()}>Volver a cargar</button>
      </main>
    )
  }
}
