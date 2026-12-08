import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import '../../styles/modals.css'

const BaseGlassModal = ({
  children,
  eyebrow,
  onClose,
  open,
  size = 'regular',
  title,
}) => {
  const titleId = useId()
  const panelRef = useRef(null)
  const closeRef = useRef(onClose)

  useEffect(() => {
    closeRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return undefined

    const previousFocus = document.activeElement
    const panel = panelRef.current
    const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    const initialFocus = panel?.querySelector(focusableSelector)
    initialFocus?.focus()

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeRef.current?.()
        return
      }

      if (event.key !== 'Tab' || !panel) return
      const focusableItems = [...panel.querySelectorAll(focusableSelector)]
      const firstItem = focusableItems[0]
      const lastItem = focusableItems[focusableItems.length - 1]
      if (!firstItem || !lastItem) return

      if (event.shiftKey && document.activeElement === firstItem) {
        event.preventDefault()
        lastItem.focus()
      } else if (!event.shiftKey && document.activeElement === lastItem) {
        event.preventDefault()
        firstItem.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus()
    }
  }, [open])

  return createPortal(
    <div
      aria-hidden={!open}
      className={`glass-modal-backdrop${open ? ' glass-modal-backdrop--open' : ''}`}
      inert={!open}
      onClick={(event) => {
        if (event.target === event.currentTarget) closeRef.current?.()
      }}
    >
      <section
        aria-labelledby={titleId}
        aria-modal="true"
        className={`glass-modal glass-modal--${size}${open ? ' glass-modal--open' : ''}`}
        ref={panelRef}
        role="dialog"
        tabIndex="-1"
      >
        <header className="glass-modal-heading">
          <div>
            {eyebrow && <span className="pm-eyebrow">{eyebrow}</span>}
            <h2 id={titleId}>{title}</h2>
          </div>
          <button aria-label="Cerrar modal" className="glass-modal-close" onClick={() => closeRef.current?.()} type="button">
            <i aria-hidden="true" className="fa-solid fa-xmark" />
          </button>
        </header>
        {children}
      </section>
    </div>,
    document.body,
  )
}

export { BaseGlassModal }
