import { Button } from '@/components/ui/button'

export function UnsavedChangesModal({
  open,
  onClose,
  onLeave,
}: {
  open: boolean
  onClose: () => void
  onLeave: () => void
}) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="unsaved-changes-title"
        className="w-full max-w-lg overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-xl"
      >
        <div className="border-b border-zinc-100 px-5 py-4">
          <h2
            id="unsaved-changes-title"
            className="text-base font-semibold text-zinc-900"
          >
            Alterações não salvas
          </h2>
        </div>

        <div className="space-y-3 px-5 py-4 text-sm">
          <p className="font-semibold text-zinc-800">
            Você fez alterações que ainda não foram salvas. Se sair, essas
            mudanças serão perdidas.
          </p>
          <p className="text-zinc-600">
            Deseja sair sem salvar as alterações feitas nesta configuração?
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-zinc-100 px-5 py-3">
          <Button
            type="button"
            className="bg-zinc-500 hover:bg-zinc-600"
            onClick={onClose}
          >
            Fechar
          </Button>
          <Button
            type="button"
            className="bg-red-600 hover:bg-red-700"
            onClick={onLeave}
          >
            Sair sem salvar
          </Button>
        </div>
      </div>
    </div>
  )
}
