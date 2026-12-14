import type { ReactNode } from 'react'
import { Drawer } from 'vaul'
import { X } from 'lucide-react'
import { useApp } from '../../store'

interface BottomSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: string
  ariaLabel?: string
  children: ReactNode
  className?: string
}

/** Native-feeling bottom sheet built on vaul. */
export function BottomSheet({
  open,
  onOpenChange,
  title,
  ariaLabel,
  children,
  className = '',
}: BottomSheetProps) {
  const { t } = useApp()
  const label = ariaLabel ?? t('common.panel')

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} shouldScaleBackground={false}>
      <Drawer.Portal>
        <Drawer.Overlay className="sheet-overlay" />
        <Drawer.Content
          className={`sheet ${className}`.trim()}
          aria-describedby={undefined}
        >
          <div className="sheet-grip" aria-hidden="true" />
          <div className="sheet-head">
            {title ? (
              <Drawer.Title className="sheet-title">{title}</Drawer.Title>
            ) : (
              <Drawer.Title className="sr-only">{label}</Drawer.Title>
            )}
            <button
              type="button"
              className="icon-btn sheet-close"
              aria-label={t('common.close')}
              onClick={() => onOpenChange(false)}
            >
              <X size={18} strokeWidth={1.6} />
            </button>
          </div>
          <div className="sheet-scroll">{children}</div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}
