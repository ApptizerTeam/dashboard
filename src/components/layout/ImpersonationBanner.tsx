import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'

export function ImpersonationBanner() {
  const { impersonation, endImpersonation, isEndingImpersonation } = useAuth()

  if (!impersonation) return null

  return (
    <div className="sticky top-0 z-[60] flex items-center justify-center gap-3 bg-red-600 px-4 py-2 text-sm text-white shadow-md">
      <span>
        Você está vendo como{' '}
        <strong className="font-semibold">{impersonation.restaurantName}</strong>
      </span>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={isEndingImpersonation}
        className="h-7 border-white/40 bg-white/10 text-white hover:bg-white/20 hover:text-white"
        onClick={() => void endImpersonation()}
      >
        {isEndingImpersonation ? 'Saindo...' : 'Sair'}
      </Button>
    </div>
  )
}
