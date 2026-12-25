import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

interface OverlayModalProps {
  open: boolean
  onClose: () => void
  title: string
  eyebrow?: string
  closeLabel: string
  children: ReactNode
  className?: string
}

/** Centered modal that sits above Ambient Focus and the settings sheet. */
export function OverlayModal({
  open,
  onClose,
  title,
  eyebrow,
  closeLabel,
  children,
  className = '',
}: OverlayModalProps) {
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previous
    }
  }, [open, onClose])

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div className="overlay-modal-root" role="presentation">
      <div className="overlay-modal-backdrop" onClick={onClose} />
      <section
        className={`overlay-modal ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <header className="overlay-modal-head">
          <div>
            {eyebrow ? <span className="overlay-modal-eyebrow">{eyebrow}</span> : null}
            <h2 className="overlay-modal-title">{title}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={closeLabel}>
            <X size={19} strokeWidth={1.6} />
          </button>
        </header>
        <div className="overlay-modal-body">{children}</div>
      </section>
    </div>,
    document.body,
  )
}
