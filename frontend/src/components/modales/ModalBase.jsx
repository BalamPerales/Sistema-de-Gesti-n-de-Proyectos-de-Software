import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'

const ModalBase = ({
  children,
  encabezadoSuperior,
  eyebrow,
  alCerrar,
  onClose,
  abierto,
  open,
  tamano,
  size = 'regular',
  titulo,
  title,
}) => {
  const idTitulo = useId()
  const panelRef = useRef(null)
  const manejarCierre = alCerrar ?? onClose
  const estaAbierto = Boolean(abierto ?? open)
  const textoSuperior = encabezadoSuperior ?? eyebrow
  const textoTitulo = titulo ?? title
  const claseTamano = (tamano ?? size) === 'amplio' ? 'wide' : (tamano ?? size)
  const cerrarRef = useRef(manejarCierre)

  useEffect(() => {
    cerrarRef.current = manejarCierre
  }, [manejarCierre])

  useEffect(() => {
    if (!estaAbierto) return undefined

    const focoPrevio = document.activeElement
    const panel = panelRef.current
    const selectorEnfocables = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    const focoInicial = panel?.querySelector(selectorEnfocables)
    focoInicial?.focus()

    const manejarTecla = (evento) => {
      if (evento.key === 'Escape') {
        evento.preventDefault()
        cerrarRef.current?.()
        return
      }

      if (evento.key !== 'Tab' || !panel) return
      const elementos = [...panel.querySelectorAll(selectorEnfocables)]
      const primero = elementos[0]
      const ultimo = elementos[elementos.length - 1]
      if (!primero || !ultimo) return

      if (evento.shiftKey && document.activeElement === primero) {
        evento.preventDefault()
        ultimo.focus()
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault()
        primero.focus()
      }
    }

    document.addEventListener('keydown', manejarTecla)
    return () => {
      document.removeEventListener('keydown', manejarTecla)
      if (focoPrevio instanceof HTMLElement && focoPrevio.isConnected) focoPrevio.focus()
    }
  }, [estaAbierto])

  return createPortal(
    <div
      aria-hidden={!estaAbierto}
      className={`glass-modal-backdrop${estaAbierto ? ' glass-modal-backdrop--open' : ''}`}
      inert={!estaAbierto}
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) cerrarRef.current?.()
      }}
    >
      <section
        aria-labelledby={idTitulo}
        aria-modal="true"
        className={`glass-modal glass-modal--${claseTamano}${estaAbierto ? ' glass-modal--open' : ''}`}
        ref={panelRef}
        role="dialog"
        tabIndex="-1"
      >
        <header className="glass-modal-heading">
          <div>
            {textoSuperior && <span className="pm-eyebrow">{textoSuperior}</span>}
            <h2 id={idTitulo}>{textoTitulo}</h2>
          </div>
          <button aria-label="Cerrar modal" className="glass-modal-close" onClick={() => cerrarRef.current?.()} type="button">
            <i aria-hidden="true" className="fa-solid fa-xmark" />
          </button>
        </header>
        {children}
      </section>
    </div>,
    document.body,
  )
}

export { ModalBase, ModalBase as BaseGlassModal }
export default ModalBase
