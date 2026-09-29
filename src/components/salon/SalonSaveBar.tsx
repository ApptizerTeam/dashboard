import { Info } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function SalonSaveBar({
  onSave,
  saving,
}: {
  onSave: () => void
  saving?: boolean
}) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-end p-0">
      <div className="pointer-events-auto flex w-full items-center justify-between gap-4 border-t border-zinc-200 bg-white px-6 py-3 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
        <div className="flex min-w-0 items-center gap-2 text-sm text-zinc-500">
          <Info size={16} className="shrink-0 text-zinc-400" />
          <span>Salve as alterações antes de sair da página</span>
        </div>
        <Button
          type="button"
          className="shrink-0 bg-blue-600 hover:bg-blue-700"
          disabled={saving}
          onClick={onSave}
        >
          {saving ? 'Salvando...' : 'Salvar alterações'}
        </Button>
      </div>
    </div>
  )
}
