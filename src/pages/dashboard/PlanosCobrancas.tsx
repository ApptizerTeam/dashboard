import { useEffect, useRef, useState } from 'react'
import { Check, Minus, Plus } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { formatPriceCents } from '@/lib/money'
import {
  cancelBillingSubscription,
  getStoreBilling,
  openBillingPortal,
  startBillingCheckout,
  type BillingAccount,
  type BillingCycle,
  type BillingPricing,
} from '@/services/billing'
import { StripeCheckoutPopup } from '@/components/billing/StripeCheckoutPopup'
import type { Invoice } from '@/services/adminBilling'

function formatDate(iso: string) {
  return new Date(iso + (iso.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('pt-BR')
}

function subscriptionStatusLabel(status: string) {
  switch (status) {
    case 'active':
      return 'Ativa'
    case 'trialing':
      return 'Em teste'
    case 'past_due':
      return 'Em atraso'
    case 'canceled':
      return 'Cancelada'
    case 'suspended':
      return 'Suspensa'
    default:
      return status
  }
}

function formatInvoiceNumber(value: string | null) {
  if (!value) return '—'
  const sequence = value.split('-').pop()
  if (sequence && /^\d+$/.test(sequence)) {
    return String(Number(sequence))
  }
  return value
}

function invoiceStatusLabel(status: Invoice['status']) {
  switch (status) {
    case 'open':
      return 'A vencer'
    case 'overdue':
      return 'Vencida'
    case 'paid':
      return 'Paga'
    default:
      return status
  }
}

export default function PlanosCobrancas() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [loading, setLoading] = useState(true)
  const [planName, setPlanName] = useState<string | null>(null)
  const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(null)
  const [periodEnd, setPeriodEnd] = useState<string | null>(null)
  const [startedAt, setStartedAt] = useState<string | null>(null)
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [pricing, setPricing] = useState<BillingPricing | null>(null)
  const [account, setAccount] = useState<BillingAccount | null>(null)
  const [tabletQuantity, setTabletQuantity] = useState(0)
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly')
  const [installments, setInstallments] = useState(1)
  const [saving, setSaving] = useState(false)
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null)
  const checkoutWindowRef = useRef<Window | null>(null)

  async function load() {
    setLoading(true)
    try {
      const data = await getStoreBilling()
      setPlanName(data.plan?.name ?? 'Completo')
      setSubscriptionStatus(data.subscription?.status ?? data.pricing.status)
      setPeriodEnd(data.subscription?.current_period_end ?? null)
      setStartedAt(data.subscription?.created_at ?? data.subscription?.current_period_start ?? null)
      setInvoices(data.invoices)
      setPricing(data.pricing)
      setAccount(data.billing_account ?? null)
      setTabletQuantity(data.pricing.tablet_quantity)
      setBillingCycle(data.pricing.billing_cycle === 'yearly' ? 'yearly' : 'monthly')
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'Não foi possível carregar planos e cobranças.')
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  useEffect(() => {
    const checkoutParam = searchParams.get('checkout')
    if (!checkoutParam) return

    // Cartão (e cancelamento) podem carregar nesta aba dentro do popup do Stripe.
    if (window.opener && !window.opener.closed) {
      try {
        window.opener.postMessage(
          { type: 'apptizer-checkout', status: checkoutParam },
          window.location.origin
        )
      } catch {
        // ignore cross-window errors
      }
      window.close()
      return
    }

    if (checkoutParam === 'success' || checkoutParam === 'return') {
      toast.success(
        'Pagamento confirmado ou em processamento. A assinatura atualiza em instantes.'
      )
      setCheckoutUrl(null)
      void load()
    }
    if (checkoutParam === 'cancel') {
      toast.info('Pagamento cancelado.')
      setCheckoutUrl(null)
    }
    const next = new URLSearchParams(searchParams)
    next.delete('checkout')
    next.delete('session_id')
    setSearchParams(next, { replace: true })
  }, [searchParams, setSearchParams])

  useEffect(() => {
    if (!checkoutUrl) return

    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return
      if (event.data?.type !== 'apptizer-checkout') return
      setCheckoutUrl(null)
      if (event.data.status === 'cancel') {
        toast.info('Pagamento cancelado.')
      } else {
        toast.success(
          'Pagamento confirmado ou em processamento. A assinatura atualiza em instantes.'
        )
      }
      void load()
    }

    const timer = window.setInterval(() => {
      const win = checkoutWindowRef.current
      if (win && win.closed) {
        checkoutWindowRef.current = null
        setCheckoutUrl((current) => {
          if (!current) return current
          toast.info(
            'Janela do Stripe fechada. Se gerou boleto ou Pix, a assinatura libera após a confirmação.'
          )
          void load()
          return null
        })
      }
    }, 700)

    window.addEventListener('message', onMessage)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('message', onMessage)
    }
  }, [checkoutUrl])

  function openCheckoutWindow(url: string) {
    const win = window.open(
      url,
      'apptizer_stripe_checkout',
      'popup=yes,width=520,height=760,scrollbars=yes,resizable=yes'
    )
    if (!win) {
      toast.error(
        'O navegador bloqueou a janela do pagamento. Permita pop-ups para este site e tente de novo.'
      )
      return null
    }
    checkoutWindowRef.current = win
    return win
  }

  async function handleBilling() {
    if (!pricing) return
    if (tabletQuantity < pricing.devices_in_use) {
      toast.error(
        `Há ${pricing.devices_in_use} tablet(s) cadastrado(s). A quantidade não pode ficar abaixo disso.`
      )
      return
    }
    setSaving(true)
    try {
      const result = await startBillingCheckout(
        tabletQuantity,
        billingCycle,
        billingCycle === 'yearly' ? installments : 1
      )
      if (result.url) {
        const win = openCheckoutWindow(result.url)
        if (win) setCheckoutUrl(result.url)
        return
      }
      toast.success('Quantidade de tablets atualizada na cobrança.')
      await load()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível atualizar a cobrança.'))
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-white px-6 py-16 text-center text-sm text-zinc-500">
        Carregando plano e faturas...
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {checkoutUrl && (
        <StripeCheckoutPopup
          checkoutUrl={checkoutUrl}
          onReopen={() => {
            openCheckoutWindow(checkoutUrl)
          }}
          onClose={() => {
            setCheckoutUrl(null)
            void load()
          }}
        />
      )}

      <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-zinc-900">Alterar plano e cobrança</h2>
        {planName && pricing ? (
          <div className="mt-4">
            <BillingSummary
              pricing={pricing}
              billingCycle={billingCycle}
              installments={installments}
              tabletQuantity={tabletQuantity}
              saving={saving}
              onCycleChange={(cycle) => {
                setBillingCycle(cycle)
                if (cycle === 'monthly') setInstallments(1)
              }}
              onInstallmentsChange={setInstallments}
              onQuantityChange={setTabletQuantity}
              onConfirm={() => {
                void handleBilling()
              }}
            />
          </div>
        ) : (
          <p className="mt-2 text-sm text-zinc-500">
            Nenhum plano vinculado ainda. Entre em contato com o suporte Apptizer.
          </p>
        )}
      </section>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <SubscriptionDetailsCard
          planName={planName}
          status={subscriptionStatus}
          pricing={pricing}
          periodEnd={periodEnd}
        />

        <BillingAccountCard
          account={
            account ?? {
              cnpj: null,
              email: null,
              payment_method: null,
              started_at: startedAt,
              cancel_at_period_end: false,
              cancels_at: null,
            }
          }
          status={subscriptionStatus}
          onChanged={() => {
            void load()
          }}
        />
      </div>

      <section className="rounded-lg border border-zinc-200 bg-white shadow-sm">
        <div className="border-b border-zinc-100 px-4 py-3">
          <h2 className="text-sm font-semibold text-zinc-800">Faturas</h2>
          <p className="text-xs text-zinc-500">Histórico de cobranças da sua loja</p>
        </div>
        {invoices.length === 0 ? (
          <div className="px-4 py-12 text-center text-sm text-zinc-500">
            Nenhuma fatura registrada.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-100 bg-zinc-50 text-left text-zinc-500">
                  <th className="px-4 py-3 font-medium">Nº</th>
                  <th className="px-4 py-3 font-medium">Descrição</th>
                  <th className="px-4 py-3 font-medium">Valor</th>
                  <th className="px-4 py-3 font-medium">Vencimento</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">2ª via</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => (
                  <tr key={invoice.id} className="border-b border-zinc-100">
                    <td className="px-4 py-3 text-zinc-700">
                      {formatInvoiceNumber(invoice.invoice_number)}
                    </td>
                    <td className="px-4 py-3 text-zinc-700">
                      {invoice.description ?? '—'}
                    </td>
                    <td className="px-4 py-3 font-medium text-zinc-900">
                      {formatPriceCents(invoice.amount_cents)}
                    </td>
                    <td className="px-4 py-3 text-zinc-600">
                      {formatDate(invoice.due_date)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
                          invoice.status === 'paid'
                            ? 'bg-emerald-50 text-emerald-700 ring-emerald-100'
                            : invoice.status === 'overdue'
                              ? 'bg-rose-50 text-rose-700 ring-rose-100'
                              : 'bg-amber-50 text-amber-800 ring-amber-100'
                        )}
                      >
                        {invoiceStatusLabel(invoice.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {invoice.hosted_invoice_url ? (
                        <a
                          href={invoice.hosted_invoice_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-medium text-indigo-600 hover:underline"
                        >
                          Abrir
                        </a>
                      ) : (
                        <span className="text-xs text-zinc-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

function SubscriptionDetailsCard({
  planName,
  status,
  pricing,
  periodEnd,
}: {
  planName: string | null
  status: string | null
  pricing: BillingPricing | null
  periodEnd: string | null
}) {
  const currentCycle: BillingCycle =
    pricing?.billing_cycle === 'yearly' ? 'yearly' : 'monthly'
  const prices = pricing ? cyclePrices(pricing, currentCycle) : null
  const tabletQuantity = pricing?.tablet_quantity ?? 0
  const totalCents = prices
    ? prices.base_cents + prices.tablet_unit_cents * tabletQuantity
    : null
  const installmentPlan = pricing?.installment_plan ?? null
  const periodLabel = currentCycle === 'yearly' ? 'ano' : 'mês'

  return (
    <section className="flex h-full flex-col rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
      <h2 className="text-base font-semibold text-zinc-900">Detalhes da assinatura</h2>
      {!planName || !pricing ? (
        <p className="mt-4 text-sm text-zinc-500">
          Nenhuma assinatura ativa no momento.
        </p>
      ) : (
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-zinc-500">Plano {planName}</dt>
            <dd className="font-medium text-zinc-800">
              {status ? subscriptionStatusLabel(status) : '—'}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-zinc-500">Período de cobrança</dt>
            <dd className="text-zinc-800">
              {installmentPlan
                ? `Anual em ${installmentPlan.total_installments}x`
                : currentCycle === 'yearly'
                  ? 'Anual'
                  : 'Mensal'}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-zinc-500">
              Cardápio em Tablet
              {tabletQuantity > 0 ? ` (${tabletQuantity})` : ''}
            </dt>
            <dd className="inline-flex items-center gap-1.5 text-zinc-800">
              {tabletQuantity > 0 ? 'Incluso' : 'Não contratado'}
              {tabletQuantity > 0 && (
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white">
                  <Check size={10} strokeWidth={3} />
                </span>
              )}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="font-semibold text-zinc-900">
              {installmentPlan ? 'Parcela atual' : 'Total da fatura'}
            </dt>
            <dd className="font-semibold text-zinc-900">
              {installmentPlan
                ? `${formatPriceCents(installmentPlan.current_monthly_cents)}/mês`
                : totalCents != null
                  ? `${formatPriceCents(totalCents)}/${periodLabel}`
                  : '—'}
            </dd>
          </div>
          {installmentPlan && totalCents != null && (
            <div className="flex items-center justify-between gap-4">
              <dt className="text-zinc-500">Total do plano anual</dt>
              <dd className="text-zinc-800">{formatPriceCents(totalCents)}</dd>
            </div>
          )}
          {installmentPlan && (
            <div className="flex items-center justify-between gap-4">
              <dt className="text-zinc-500">Parcelas</dt>
              <dd className="text-zinc-800">
                {installmentPlan.paid_installments} de{' '}
                {installmentPlan.total_installments} pagas
              </dd>
            </div>
          )}
          <div className="flex items-center justify-between gap-4">
            <dt className="text-zinc-500">Próxima cobrança em</dt>
            <dd className="text-zinc-800">
              {periodEnd ? formatDate(periodEnd.slice(0, 10)) : '—'}
            </dd>
          </div>
        </dl>
      )}
    </section>
  )
}

function monthlyPrices(pricing: BillingPricing): {
  base_cents: number
  tablet_unit_cents: number
} {
  if (pricing.monthly) return pricing.monthly
  if (pricing.billing_cycle === 'yearly') {
    return {
      base_cents: Math.round(pricing.base_cents / 11),
      tablet_unit_cents: Math.round(pricing.tablet_unit_cents / 12),
    }
  }
  return {
    base_cents: pricing.base_cents,
    tablet_unit_cents: pricing.tablet_unit_cents,
  }
}

function cyclePrices(
  pricing: BillingPricing,
  cycle: BillingCycle
): { base_cents: number; tablet_unit_cents: number } {
  const monthly = monthlyPrices(pricing)
  if (cycle === 'monthly') return monthly
  return {
    base_cents: monthly.base_cents * 11,
    tablet_unit_cents: monthly.tablet_unit_cents * 12,
  }
}

function BillingSummary({
  pricing,
  billingCycle,
  installments,
  tabletQuantity,
  saving,
  onCycleChange,
  onInstallmentsChange,
  onQuantityChange,
  onConfirm,
}: {
  pricing: BillingPricing
  billingCycle: BillingCycle
  installments: number
  tabletQuantity: number
  saving: boolean
  onCycleChange: (cycle: BillingCycle) => void
  onInstallmentsChange: (value: number) => void
  onQuantityChange: (quantity: number) => void
  onConfirm: () => void
}) {
  const prices = cyclePrices(pricing, billingCycle)
  const total = prices.base_cents + prices.tablet_unit_cents * tabletQuantity
  const monthlyEquivalent = cyclePrices(pricing, 'monthly')
  const yearlyBillIfMonthly =
    (monthlyEquivalent.base_cents +
      monthlyEquivalent.tablet_unit_cents * tabletQuantity) *
    12
  const yearlyTotal = cyclePrices(pricing, 'yearly').base_cents +
    cyclePrices(pricing, 'yearly').tablet_unit_cents * tabletQuantity
  const savings = yearlyBillIfMonthly - yearlyTotal
  const unchanged =
    pricing.has_stripe_subscription &&
    tabletQuantity === pricing.tablet_quantity &&
    billingCycle === (pricing.billing_cycle ?? 'monthly')
  const periodLabel = billingCycle === 'yearly' ? 'ano' : 'mês'
  const installmentPlan = pricing.installment_plan ?? null
  const isInstallmentUpgrade =
    Boolean(installmentPlan) &&
    billingCycle === 'yearly' &&
    pricing.billing_cycle === 'yearly' &&
    tabletQuantity !== pricing.tablet_quantity
  const extraTablets = Math.max(0, tabletQuantity - pricing.tablet_quantity)
  const remaining = installmentPlan?.remaining_installments ?? 1
  const upgradeDeltaCents =
    extraTablets > 0
      ? Math.round(
          (extraTablets * cyclePrices(pricing, 'yearly').tablet_unit_cents * remaining) /
            12
        )
      : 0
  const upgradeParcelCents =
    remaining > 0 ? Math.round(upgradeDeltaCents / remaining) : upgradeDeltaCents
  const installmentOptions = isInstallmentUpgrade
    ? [1, remaining]
    : [1, 2, 3, 4, 6, 10, 12]
  const installmentCents =
    billingCycle === 'yearly' && installments > 1
      ? isInstallmentUpgrade
        ? upgradeParcelCents
        : Math.round(total / installments)
      : isInstallmentUpgrade
        ? upgradeDeltaCents
        : total

  return (
    <div className="rounded-md border border-zinc-100 bg-zinc-50 p-4">
      <div className="grid grid-cols-2 gap-2 rounded-lg bg-white p-1 ring-1 ring-zinc-200">
        {(
          [
            { id: 'monthly' as const, label: 'Mensal' },
            { id: 'yearly' as const, label: 'Anual' },
          ]
        ).map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => onCycleChange(option.id)}
            className={cn(
              'cursor-pointer rounded-md px-3 py-2 text-sm font-medium',
              billingCycle === option.id
                ? 'bg-indigo-600 text-white'
                : 'text-zinc-600 hover:bg-zinc-50'
            )}
          >
            {option.label}
            {option.id === 'yearly' && (
              <span
                className={cn(
                  'ml-2 text-xs',
                  billingCycle === 'yearly' ? 'text-indigo-100' : 'text-emerald-700'
                )}
              >
                1 mês grátis no plano
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="mt-4 flex justify-between text-sm text-zinc-700">
        <span>{billingCycle === 'yearly' ? 'Plano anual' : 'Plano mensal'}</span>
        <span>{formatPriceCents(prices.base_cents)}</span>
      </div>
      <div className="mt-2 flex justify-between text-sm text-zinc-700">
        <span>
          Tablets ({tabletQuantity} × {formatPriceCents(prices.tablet_unit_cents)})
        </span>
        <span>{formatPriceCents(prices.tablet_unit_cents * tabletQuantity)}</span>
      </div>
      <div className="mt-3 flex justify-between border-t border-zinc-200 pt-3 text-sm font-semibold text-zinc-900">
        <span>Total {billingCycle === 'yearly' ? 'anual' : 'mensal'}</span>
        <span>{formatPriceCents(total)}</span>
      </div>
      {billingCycle === 'yearly' && savings > 0 && !isInstallmentUpgrade && (
        <p className="mt-2 text-xs text-emerald-700">
          Economia de {formatPriceCents(savings)}: um mês do plano. O tablet é cobrado nos 12 meses.
        </p>
      )}

      {installmentPlan && billingCycle === 'yearly' && (
        <p className="mt-3 rounded-md bg-white px-3 py-2 text-xs text-zinc-600 ring-1 ring-zinc-200">
          Parcelamento ativo: {installmentPlan.paid_installments} de{' '}
          {installmentPlan.total_installments} pagas. Restam{' '}
          {installmentPlan.remaining_installments} cobrança(s) de{' '}
          {formatPriceCents(installmentPlan.current_monthly_cents)}.
        </p>
      )}

      {isInstallmentUpgrade && extraTablets > 0 && (
        <p className="mt-3 rounded-md bg-indigo-50 px-3 py-2 text-xs text-indigo-800 ring-1 ring-indigo-100">
          Você já pagou parte do plano com {pricing.tablet_quantity} tablet(s). Ao adicionar{' '}
          {extraTablets}, cobramos só a diferença ({formatPriceCents(upgradeDeltaCents)}), sem
          reiniciar as {installmentPlan?.total_installments}x.
        </p>
      )}

      {billingCycle === 'yearly' && (
        <div className="mt-4">
          <label className="text-sm font-medium text-zinc-800" htmlFor="installments">
            {isInstallmentUpgrade
              ? 'Como pagar a diferença dos tablets'
              : 'Forma de cobrança do anual'}
          </label>
          <select
            id="installments"
            value={
              isInstallmentUpgrade
                ? installments > 1
                  ? remaining
                  : 1
                : installments
            }
            onChange={(event) => onInstallmentsChange(Number(event.target.value))}
            className="mt-1.5 h-10 w-full rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-800"
          >
            {installmentOptions.map((option) => (
              <option key={option} value={option}>
                {isInstallmentUpgrade
                  ? option === 1
                    ? `À vista — ${formatPriceCents(upgradeDeltaCents)}`
                    : `Parcelar nas ${remaining}x restantes — ${formatPriceCents(upgradeParcelCents)}/mês`
                  : option === 1
                    ? `À vista — ${formatPriceCents(total)}`
                    : `${option}x de ${formatPriceCents(Math.round(total / option))}`}
              </option>
            ))}
          </select>
          {isInstallmentUpgrade ? (
            <p className="mt-1.5 text-xs text-zinc-500">
              {installments > 1
                ? `A diferença entra nas ${remaining} cobranças que faltam. O valor já pago das parcelas anteriores não é cobrado de novo.`
                : 'Paga a diferença agora; as parcelas originais dos tablets já contratados continuam iguais.'}
            </p>
          ) : installments > 1 ? (
            <p className="mt-1.5 text-xs text-zinc-500">
              {installments} cobranças mensais de {formatPriceCents(installmentCents)} (cartão ou
              boleto a cada mês). Acesso por 12 meses. Boleto não parcela o valor em um único
              documento.
            </p>
          ) : (
            <p className="mt-1.5 text-xs text-zinc-500">
              Um único pagamento do valor anual (cartão, Pix ou boleto). No boleto, o valor sai
              inteiro em um só documento.
            </p>
          )}
        </div>
      )}

      <TabletQuantityStepper
        quantity={tabletQuantity}
        unitCents={prices.tablet_unit_cents}
        minimum={pricing.devices_in_use}
        periodLabel={periodLabel}
        onChange={onQuantityChange}
      />

      <button
        type="button"
        disabled={saving || !pricing.stripe_configured || unchanged}
        onClick={onConfirm}
        className="mt-4 h-11 w-full cursor-pointer rounded-md bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {saving
          ? 'Salvando...'
          : unchanged
            ? 'Cobrança atualizada'
            : isInstallmentUpgrade && extraTablets > 0
              ? installments > 1
                ? `Parcelar diferença em ${remaining}x de ${formatPriceCents(upgradeParcelCents)}`
                : `Pagar diferença ${formatPriceCents(upgradeDeltaCents)}`
              : isInstallmentUpgrade
                ? 'Atualizar quantidade de tablets'
                : billingCycle === 'yearly' && installments > 1
                  ? `Pagar ${installments}x de ${formatPriceCents(installmentCents)}`
                  : pricing.has_stripe_subscription &&
                      billingCycle === (pricing.billing_cycle ?? 'monthly')
                    ? `Atualizar para ${formatPriceCents(total)} / ${periodLabel}`
                    : `Pagar ${formatPriceCents(total)} / ${periodLabel}`}
      </button>
      {!pricing.stripe_configured && (
        <p className="mt-2 text-xs text-amber-700">
          A cobrança pelo Stripe ainda não está ativa neste ambiente.
        </p>
      )}
    </div>
  )
}

function accountStatusLabel(status: string | null, scheduled: boolean) {
  if (scheduled && status === 'active') return 'Ativo'
  if (!status) return 'Sem assinatura'
  if (status === 'active') return 'Ativo'
  return subscriptionStatusLabel(status)
}

function BillingAccountCard({
  account,
  status,
  onChanged,
}: {
  account: BillingAccount
  status: string | null
  onChanged: () => void
}) {
  const [openingPortal, setOpeningPortal] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [canceling, setCanceling] = useState(false)

  async function changePaymentMethod() {
    setOpeningPortal(true)
    try {
      const url = await openBillingPortal()
      window.location.assign(url)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível abrir a forma de pagamento.'))
      setOpeningPortal(false)
    }
  }

  async function confirmCancel() {
    setCanceling(true)
    try {
      await cancelBillingSubscription()
      setCancelOpen(false)
      toast.success('A assinatura não será renovada ao fim do período já pago.')
      onChanged()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível cancelar a assinatura.'))
    } finally {
      setCanceling(false)
    }
  }

  return (
    <>
      <section className="flex h-full flex-col overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm">
        <div className="flex flex-1 flex-col px-5 py-4">
          <h2 className="text-base font-semibold text-zinc-900">Dados de cobrança</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-zinc-500">E-mail</dt>
              <dd className="text-right text-zinc-800">{account.email ?? 'Não informado'}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-zinc-500">Forma de pagamento</dt>
              <dd className="text-right text-zinc-800">
                {account.payment_method ?? 'Não cadastrada'}
              </dd>
            </div>
          </dl>
        </div>
        <button
          type="button"
          disabled={openingPortal}
          onClick={() => {
            void changePaymentMethod()
          }}
          className="mt-auto w-full cursor-pointer border-t border-zinc-200 px-5 py-3 text-left text-sm font-medium text-indigo-600 hover:bg-zinc-50 disabled:opacity-60"
        >
          {openingPortal ? 'Abrindo...' : 'Alterar forma de pagamento'}
        </button>
      </section>

      <section className="flex h-full flex-col overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm">
        <div className="flex flex-1 flex-col px-5 py-4">
          <h2 className="text-base font-semibold text-zinc-900">Status da assinatura</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-zinc-500">Status</dt>
              <dd className="text-zinc-800">
                {accountStatusLabel(status, account.cancel_at_period_end)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-zinc-500">Data de início</dt>
              <dd className="text-zinc-800">
                {account.started_at
                  ? formatDate(account.started_at.slice(0, 10))
                  : '—'}
              </dd>
            </div>
            {account.cancel_at_period_end && account.cancels_at && (
              <div className="flex items-center justify-between gap-4">
                <dt className="text-zinc-500">Encerra em</dt>
                <dd className="text-zinc-800">
                  {formatDate(account.cancels_at.slice(0, 10))}
                </dd>
              </div>
            )}
          </dl>
        </div>
        {status && status !== 'canceled' && !account.cancel_at_period_end && (
          <button
            type="button"
            onClick={() => setCancelOpen(true)}
            className="mt-auto w-full cursor-pointer border-t border-zinc-200 px-5 py-3 text-left text-sm font-medium text-indigo-600 hover:bg-zinc-50"
          >
            Cancelar assinatura
          </button>
        )}
      </section>

      {cancelOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-lg bg-white p-5 shadow-xl">
            <h3 className="text-base font-semibold text-zinc-900">Cancelar assinatura</h3>
            <p className="mt-2 text-sm text-zinc-600">
              O plano continua até o fim do período já pago e não renova depois disso.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelOpen(false)}
                className="cursor-pointer rounded-md px-3 py-2 text-sm text-zinc-600 hover:bg-zinc-100"
              >
                Voltar
              </button>
              <button
                type="button"
                disabled={canceling}
                onClick={() => {
                  void confirmCancel()
                }}
                className="cursor-pointer rounded-md bg-rose-600 px-3 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {canceling ? 'Cancelando...' : 'Cancelar assinatura'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function TabletQuantityStepper({
  quantity,
  unitCents,
  minimum,
  periodLabel,
  onChange,
}: {
  quantity: number
  unitCents: number
  minimum: number
  periodLabel: string
  onChange: (value: number) => void
}) {
  const atMinimum = quantity <= minimum

  function setQuantity(next: number) {
    const clamped = Math.min(500, Math.max(minimum, next))
    onChange(clamped)
  }

  return (
    <div className="mt-4 rounded-lg border border-zinc-200 bg-white p-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-medium text-zinc-900">Tablets contratados</p>
          <p className="mt-1 text-sm text-zinc-500">
            {formatPriceCents(unitCents)} por tablet, a cada {periodLabel}.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            aria-label="Diminuir tablets"
            disabled={atMinimum}
            onClick={() => setQuantity(quantity - 1)}
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-md border border-zinc-300 text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus size={16} />
          </button>
          <input
            aria-label="Quantidade de tablets"
            inputMode="numeric"
            value={quantity}
            onChange={(event) => {
              const digits = event.target.value.replace(/\D/g, '')
              setQuantity(digits === '' ? minimum : Number(digits))
            }}
            className="h-11 w-16 rounded-md border border-zinc-300 text-center text-lg font-semibold text-zinc-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
          />
          <button
            type="button"
            aria-label="Aumentar tablets"
            disabled={quantity >= 500}
            onClick={() => setQuantity(quantity + 1)}
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-md border border-zinc-300 text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>
      {minimum > 0 && (
        <p className="mt-3 text-xs text-zinc-500">
          {minimum} já cadastrado(s) no salão. A quantidade não pode ficar abaixo disso.
        </p>
      )}
    </div>
  )
}
