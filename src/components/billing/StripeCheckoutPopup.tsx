type Props = {
  checkoutUrl: string
  onClose: () => void
  onReopen: () => void
}

export function StripeCheckoutPopup({ checkoutUrl, onClose, onReopen }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/50 p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
        <h2 className="text-base font-semibold text-zinc-900">Pagamento em andamento</h2>
        <p className="mt-2 text-sm text-zinc-600">
          O Stripe abriu em outra janela. Se escolher boleto ou Pix, salve o número/PDF e
          feche a janela do Stripe — o Apptizer continua aqui.
        </p>
        <p className="mt-2 text-xs text-zinc-500">
          A assinatura só libera depois da confirmação do pagamento.
        </p>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onReopen}
            className="cursor-pointer rounded-md border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Reabrir pagamento
          </button>
          <a
            href={checkoutUrl}
            target="_blank"
            rel="noreferrer"
            className="hidden"
            aria-hidden
          >
            link
          </a>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800"
          >
            Voltar ao site
          </button>
        </div>
      </div>
    </div>
  )
}
