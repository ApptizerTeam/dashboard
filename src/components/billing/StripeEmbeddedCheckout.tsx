import { useCallback, useState } from 'react'
import { loadStripe } from '@stripe/stripe-js'
import {
  EmbeddedCheckout,
  EmbeddedCheckoutProvider,
} from '@stripe/react-stripe-js'
import { X } from 'lucide-react'

type Props = {
  clientSecret: string
  publishableKey: string
  onClose: () => void
}

export function StripeEmbeddedCheckout({
  clientSecret,
  publishableKey,
  onClose,
}: Props) {
  const [stripePromise] = useState(() => loadStripe(publishableKey))

  const fetchClientSecret = useCallback(async () => clientSecret, [clientSecret])

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-zinc-900/50 p-4 sm:p-8">
      <div className="relative w-full max-w-3xl rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3">
          <h2 className="text-sm font-semibold text-zinc-900">Pagamento seguro</h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800"
            aria-label="Fechar checkout"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-[480px] p-2 sm:p-4">
          <EmbeddedCheckoutProvider
            stripe={stripePromise}
            options={{ fetchClientSecret }}
          >
            <EmbeddedCheckout />
          </EmbeddedCheckoutProvider>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-zinc-100 px-4 py-3">
          <p className="text-xs text-zinc-500">
            Depois do Pix ou boleto, o Stripe redireciona de volta ao Apptizer. Se ficar
            na tela de confirmação, feche por aqui.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 cursor-pointer rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
          >
            Voltar ao site
          </button>
        </div>
      </div>
    </div>
  )
}
