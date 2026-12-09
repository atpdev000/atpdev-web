
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    console.error('[InteractivoMagic] Render error:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            background: '#09080f',
            color: '#f8f7fc',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2rem',
            textAlign: 'center',
            fontFamily: "'Outfit', system-ui, sans-serif",
            gap: '1rem',
          }}
        >
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, margin: 0 }}>
            Ocurrió un problema inesperado
          </h1>
          <p style={{ color: '#a6a2b8', maxWidth: '420px', lineHeight: 1.6, margin: 0 }}>
            No pudimos cargar la vista correctamente. Recarga la página para continuar creando tu tarjeta.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              marginTop: '0.5rem',
              padding: '0.85rem 1.75rem',
              borderRadius: '14px',
              border: 'none',
              background: 'linear-gradient(135deg, #f43f7f, #8b5cf6)',
              color: '#ffffff',
              fontSize: '0.95rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Recargar InteractivoMagic
          </button>
        </div>
      )
    }

    return this.props.children
  }
}

const rootEl = document.getElementById('root')
if (rootEl) {
  ReactDOM.createRoot(rootEl).render(
    <React.StrictMode>
      <AppErrorBoundary>
        <App />
      </AppErrorBoundary>
    </React.StrictMode>
  )
}
