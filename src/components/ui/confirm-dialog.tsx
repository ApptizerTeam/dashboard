import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Button } from '@/components/ui/button'

export function ConfirmDialog({
  title = 'Confirmação',
  message,
  confirmLabel = 'CONFIRMAR',
  cancelLabel = 'FECHAR',
  busy = false,
  onConfirm,
  onCancel,
}: {
  title?: string
  message: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onCancel()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onCancel])

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label={cancelLabel}
        className="absolute inset-0 cursor-default bg-black/40"
        onClick={onCancel}
      />
      <div
        role="alertdialog"
        aria-labelledby="confirm-dialog-title"
        className="relative z-10 w-full max-w-[440px] overflow-hidden rounded-lg bg-white shadow-xl"
      >
        <div className="border-b border-zinc-200 px-6 py-4">
          <h2 id="confirm-dialog-title" className="text-lg font-semibold text-zinc-800">
            {title}
          </h2>
        </div>

        <div className="space-y-4 px-6 py-8 text-center text-sm text-zinc-700">
          {message}
        </div>

        <div className="flex justify-end gap-2 border-t border-zinc-200 bg-zinc-50 px-6 py-4">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            className="h-10 cursor-pointer border-zinc-300 bg-white px-5 text-zinc-800 hover:bg-zinc-50"
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="h-10 cursor-pointer bg-blue-600 px-6 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? 'Salvando...' : confirmLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  )
}
