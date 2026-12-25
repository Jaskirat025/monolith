import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import qrcode from 'qrcode-generator'
import { Check, Copy, ExternalLink, Printer, Smartphone } from 'lucide-react'
import { toast } from 'sonner'
import { OverlayModal } from './ui/OverlayModal'
import { MonolithLogo } from './ui/MonolithLogo'
import { useApp } from '../store'

const CARD_MINUTES = [25, 40, 60, 90]

interface QrData {
  viewBox: string
  path: string
}

const buildQr = (text: string): QrData => {
  const qr = qrcode(0, 'M')
  qr.addData(text, 'Byte')
  qr.make()
  const count = qr.getModuleCount()
  const quiet = 4
  const size = count + quiet * 2
  let path = ''
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (qr.isDark(row, col)) {
        path += `M${col + quiet} ${row + quiet}h1v1h-1z`
      }
    }
  }
  return { viewBox: `0 0 ${size} ${size}`, path }
}

/** Printable QR / NFC focus card that starts Monolith Mode on Android or the web. */
export function MonolithCardSheet() {
  const { cardOpen, setCardOpen, monolithMinutes, t } = useApp()
  const [minutes, setMinutes] = useState(monolithMinutes)
  const [copied, setCopied] = useState<'app' | 'web' | null>(null)

  const links = useMemo(() => {
    const origin = typeof window === 'undefined' ? '' : window.location.origin
    return {
      app: `monolith://focus?min=${minutes}&monolith=1`,
      web: `${origin}/?action=monolith&min=${minutes}`,
    }
  }, [minutes])

  const appQr = useMemo(() => buildQr(links.app), [links.app])
  const webQr = useMemo(() => buildQr(links.web), [links.web])

  const copy = async (kind: 'app' | 'web') => {
    try {
      await navigator.clipboard.writeText(kind === 'app' ? links.app : links.web)
      setCopied(kind)
      toast.success(t('card.copied'))
      window.setTimeout(() => setCopied(null), 1800)
    } catch {
      toast.error(t('card.copyFailed'))
    }
  }

  const printRoot = typeof document !== 'undefined' ? document.getElementById('print-root') : null

  return (
    <>
      <OverlayModal
        open={cardOpen}
        onClose={() => setCardOpen(false)}
        title={t('card.title')}
        eyebrow="MONOLITH · NFC / QR"
        closeLabel={t('common.close')}
        className="card-modal"
      >
        <p className="share-hint">{t('card.hint')}</p>

        <div className="field">
          <span className="field-label">{t('card.minutes')}</span>
          <div className="chip-row">
            {CARD_MINUTES.map((item) => (
              <button
                key={item}
                type="button"
                className={`chip${minutes === item ? ' is-active' : ''}`}
                onClick={() => setMinutes(item)}
              >
                {item} {t('units.min')}
              </button>
            ))}
          </div>
        </div>

        <div className="card-preview-grid">
          <div className="card-preview">
            <div className="card-preview-head">
              <span className="card-preview-brand">
                <MonolithLogo size={22} withWordmark />
              </span>
              <span className="card-preview-tag">{t('card.printTitle')}</span>
            </div>
            <div className="card-preview-qr">
              <svg viewBox={appQr.viewBox} role="img" aria-label={links.app} shapeRendering="crispEdges">
                <rect width="100%" height="100%" fill="#F4EFE6" />
                <path d={appQr.path} fill="#0E1E1B" />
              </svg>
            </div>
            <div className="card-preview-caption">{t('card.tapNfc')}</div>
            <div className="card-preview-duration">
              {minutes} {t('units.min')} · MONOLITH MODE
            </div>
          </div>

          <div className="card-link-list">
            <div className="card-link-row">
              <Smartphone size={16} strokeWidth={1.7} />
              <div className="card-link-copy">
                <span className="field-label">{t('card.deepLink')}</span>
                <code>{links.app}</code>
                <span className="settings-meta">{t('card.deepLinkHint')}</span>
              </div>
              <button
                type="button"
                className="icon-btn icon-btn--bordered"
                onClick={() => void copy('app')}
                aria-label={t('card.copy')}
              >
                {copied === 'app' ? <Check size={15} /> : <Copy size={15} />}
              </button>
            </div>
            <div className="card-link-row">
              <ExternalLink size={16} strokeWidth={1.7} />
              <div className="card-link-copy">
                <span className="field-label">{t('card.webLink')}</span>
                <code>{links.web}</code>
                <span className="settings-meta">{t('card.webLinkHint')}</span>
              </div>
              <button
                type="button"
                className="icon-btn icon-btn--bordered"
                onClick={() => void copy('web')}
                aria-label={t('card.copy')}
              >
                {copied === 'web' ? <Check size={15} /> : <Copy size={15} />}
              </button>
            </div>
          </div>
        </div>

        <div className="card-preview-web">
          <svg viewBox={webQr.viewBox} role="img" aria-label={links.web} shapeRendering="crispEdges">
            <rect width="100%" height="100%" fill="#F4EFE6" />
            <path d={webQr.path} fill="#0E1E1B" />
          </svg>
          <div>
            <span className="field-label">{t('card.webQr')}</span>
            <p className="settings-meta">{t('card.webQrHint')}</p>
          </div>
        </div>

        <div className="share-actions">
          <button
            type="button"
            className="btn btn--primary btn--wide"
            onClick={() => window.print()}
          >
            <Printer size={16} strokeWidth={1.8} />
            {t('card.print')}
          </button>
        </div>
      </OverlayModal>

      {cardOpen && printRoot
        ? createPortal(
            <div className="print-card">
              <div className="print-card-brand">
                <MonolithLogo size={34} withWordmark />
              </div>
              <div className="print-card-rule" />
              <div className="print-card-kicker">{t('card.printTitle')}</div>
              <div className="print-card-qr">
                <svg viewBox={appQr.viewBox} aria-label={links.app} shapeRendering="crispEdges">
                  <rect width="100%" height="100%" fill="#ffffff" />
                  <path d={appQr.path} fill="#000000" />
                </svg>
              </div>
              <div className="print-card-minutes">
                {minutes} {t('units.min')} · MONOLITH
              </div>
              <p className="print-card-copy">{t('card.printInstruction')}</p>
              <div className="print-card-rule" />
              <div className="print-card-foot">
                <span>{t('card.tapNfc')}</span>
                <code>{links.app}</code>
              </div>
              <div className="print-card-web">
                <svg viewBox={webQr.viewBox} aria-label={links.web} shapeRendering="crispEdges">
                  <rect width="100%" height="100%" fill="#ffffff" />
                  <path d={webQr.path} fill="#000000" />
                </svg>
                <div>
                  <strong>{t('card.webQr')}</strong>
                  <code>{links.web}</code>
                </div>
              </div>
            </div>,
            printRoot,
          )
        : null}
    </>
  )
}
