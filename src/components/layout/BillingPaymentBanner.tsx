import { Link } from 'react-router-dom'
import { useStoreEntitlements } from '@/hooks/useStoreEntitlements'

function formatDate(iso: string) {
  return new Date(iso + (iso.length === 10 ? 'T12:00:00' : '')).toLocaleDateString(
    'pt-BR'
  )
}

export function BillingPaymentBanner() {
  const { paymentWarning, loading } = useStoreEntitlements()

  if (loading || !paymentWarning) return null

  const dueLabel = formatDate(paymentWarning.due_date)
  const accessLabel = formatDate(paymentWarning.access_until)
  const isSuspended = paymentWarning.status === 'suspended'

  return (
    <div
      className={
        isSuspended
          ? 'sticky top-0 z-[55] flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-rose-700 px-4 py-2 text-sm text-white shadow-md'
          : 'sticky top-0 z-[55] flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-amber-500 px-4 py-2 text-sm text-zinc-950 shadow-md'
      }
    >
      <span className="text-center">
        {isSuspended ? (
          <>
            Pagamento em atraso desde <strong>{dueLabel}</strong>. O acesso à
            plataforma está suspenso até a regularização.
          </>
        ) : (
          <>
            Seu pagamento venceu em <strong>{dueLabel}</strong>. Regularize até{' '}
            <strong>{accessLabel}</strong> (5 dias após o vencimento). Depois
            disso o acesso à plataforma será bloqueado
            {paymentWarning.days_remaining <= 1
              ? ' — este é o prazo final.'
              : ` — restam ${paymentWarning.days_remaining} dias.`}
          </>
        )}
      </span>
      <Link
        to="/dashboard/loja/planos"
        className={
          isSuspended
            ? 'rounded-md bg-white/15 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/25'
            : 'rounded-md bg-zinc-900/90 px-2.5 py-1 text-xs font-semibold text-white hover:bg-zinc-900'
        }
      >
        Ver cobranças
      </Link>
    </div>
  )
}
