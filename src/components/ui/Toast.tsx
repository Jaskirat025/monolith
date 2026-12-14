import { Toaster } from 'sonner'

/** Sonner, tuned to the MONOLITH surface tokens (with Undo actions). */
export function MonolithToaster() {
  return (
    <Toaster
      theme="dark"
      position="top-center"
      offset={14}
      gap={8}
      visibleToasts={3}
      closeButton={false}
      toastOptions={{
        duration: 3200,
        className: 'monolith-toast',
      }}
    />
  )
}
