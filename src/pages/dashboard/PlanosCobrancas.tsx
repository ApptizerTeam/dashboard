import { useEffect, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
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
  const [saving, setSaving] = useState(false)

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
    const checkout = searchParams.get('checkout')
    if (!checkout) return
    if (checkout === 'success') {
      toast.success('Pagamento confirmado. A assinatura atualiza em instantes.')
    }
    if (checkout === 'cancel') {
      toast.info('Pagamento cancelado.')
    }
    const next = new URLSearchParams(searchParams)
    next.delete('checkout')
    setSearchParams(next, { replace: true })
    void load()
  }, [searchParams, setSearchParams])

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
      const result = await startBillingCheckout(tabletQuantity, billingCycle)
      if (result.url) {
        window.location.assign(result.url)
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
      <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-zinc-900">Plano atual</h2>
        {planName ? (
          <div className="mt-4 space-y-4">
            <div>
              <p className="text-xl font-bold text-zinc-900">{planName}</p>
              {subscriptionStatus && (
                <p className="mt-1 text-sm text-zinc-600">
                  Status:{' '}
                  <span className="font-medium">
                    {subscriptionStatusLabel(subscriptionStatus)}
                  </span>
                </p>
              )}
              {periodEnd && (
                <p className="text-xs text-zinc-400">
                  Válido até {formatDate(periodEnd.slice(0, 10))}
                </p>
              )}
            </div>

            {pricing && (
              <BillingSummary
                pricing={pricing}
                billingCycle={billingCycle}
                tabletQuantity={tabletQuantity}
                saving={saving}
                onCycleChange={setBillingCycle}
                onQuantityChange={setTabletQuantity}
                onConfirm={() => {
                  void handleBilling()
                }}
              />
            )}
          </div>
        ) : (
          <p className="mt-2 text-sm text-zinc-500">
            Nenhum plano vinculado ainda. Entre em contato com o suporte Apptizer.
          </p>
        )}
      </section>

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
  tabletQuantity,
  saving,
  onCycleChange,
  onQuantityChange,
  onConfirm,
}: {
  pricing: BillingPricing
  billingCycle: BillingCycle
  tabletQuantity: number
  saving: boolean
  onCycleChange: (cycle: BillingCycle) => void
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
      {billingCycle === 'yearly' && savings > 0 && (
        <p className="mt-2 text-xs text-emerald-700">
          Economia de {formatPriceCents(savings)}: um mês do plano. O tablet é cobrado nos 12 meses.
        </p>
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
            : pricing.has_stripe_subscription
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
      <section className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm">
        <div className="px-5 py-4">
          <h2 className="text-sm font-semibold text-zinc-900">Dados de cobrança</h2>
          <dl className="mt-4 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-zinc-600">E-mail</dt>
              <dd className="text-right text-zinc-800">{account.email ?? 'Não informado'}</dd>
            </div>
          </dl>
          <h3 className="mt-5 text-sm font-semibold text-zinc-900">Forma de pagamento</h3>
          <p className="mt-3 text-sm text-zinc-700">
            {account.payment_method ?? 'Não cadastrada'}
          </p>
        </div>
        <button
          type="button"
          disabled={openingPortal}
          onClick={() => {
            void changePaymentMethod()
          }}
          className="w-full cursor-pointer border-t border-zinc-200 px-5 py-3 text-left text-sm font-medium text-indigo-600 hover:bg-zinc-50 disabled:opacity-60"
        >
          {openingPortal ? 'Abrindo...' : 'Alterar forma de pagamento'}
        </button>
      </section>

      <section className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm">
        <div className="px-5 py-4">
          <h2 className="text-sm font-semibold text-zinc-900">Status da assinatura</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-zinc-600">Status</dt>
              <dd className="text-zinc-800">
                {accountStatusLabel(status, account.cancel_at_period_end)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-zinc-600">Data de início</dt>
              <dd className="text-zinc-800">
                {account.started_at
                  ? formatDate(account.started_at.slice(0, 10))
                  : '—'}
              </dd>
            </div>
            {account.cancel_at_period_end && account.cancels_at && (
              <div className="flex items-center justify-between gap-4">
                <dt className="text-zinc-600">Encerra em</dt>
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
            className="w-full cursor-pointer border-t border-zinc-200 px-5 py-3 text-left text-sm font-medium text-indigo-600 hover:bg-zinc-50"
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
      <p className="mt-3 text-xs text-zinc-500">
        {minimum > 0
          ? `${minimum} já cadastrado(s) no salão. A quantidade não pode ficar abaixo disso.`
          : 'Nenhum tablet cadastrado ainda. Você pode contratar a partir de 0 e aumentar quando vincular os aparelhos.'}
      </p>
    </div>
  )
}
