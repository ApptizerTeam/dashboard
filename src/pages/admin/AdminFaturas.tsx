import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus, Search } from 'lucide-react'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { formatPriceCents } from '@/lib/money'
import {
  createInvoice,
  getInvoiceCounts,
  listInvoices,
  listPlans,
  markInvoicePaid,
  type Invoice,
  type InvoiceListStatus,
  type Plan,
} from '@/services/adminBilling'
import { listAdminRestaurants } from '@/services/adminRestaurants'

const TABS: Array<{ id: InvoiceListStatus; label: string }> = [
  { id: 'upcoming', label: 'A vencer' },
  { id: 'overdue', label: 'Vencidas' },
  { id: 'paid', label: 'Pagas' },
]

function formatDate(iso: string) {
  return new Date(iso + (iso.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('pt-BR')
}

function statusLabel(status: Invoice['status']) {
  switch (status) {
    case 'open':
      return 'A vencer'
    case 'overdue':
      return 'Vencida'
    case 'paid':
      return 'Paga'
    case 'void':
      return 'Cancelada'
    default:
      return status
  }
}

export default function AdminFaturas() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tabParam = searchParams.get('tab')
  const initialTab: InvoiceListStatus =
    tabParam === 'overdue' || tabParam === 'paid' || tabParam === 'upcoming'
      ? tabParam
      : 'upcoming'

  const [tab, setTab] = useState<InvoiceListStatus>(initialTab)
  const [items, setItems] = useState<Invoice[]>([])
  const [counts, setCounts] = useState({ upcoming: 0, overdue: 0, paid: 0 })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)

  useEffect(() => {
    setTab(initialTab)
  }, [initialTab])

  function updateTab(next: InvoiceListStatus) {
    setTab(next)
    setSearchParams({ tab: next })
  }

  async function load() {
    setLoading(true)
    try {
      const [invoices, invoiceCounts] = await Promise.all([
        listInvoices({ status: tab, search }),
        getInvoiceCounts(),
      ])
      setItems(invoices)
      setCounts(invoiceCounts)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível carregar as faturas.'))
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 250)
    return () => window.clearTimeout(timer)
  }, [tab, search])

  const totalOpen = useMemo(
    () => counts.upcoming + counts.overdue,
    [counts]
  )

  async function handleMarkPaid(invoice: Invoice) {
    if (!window.confirm(`Marcar fatura ${invoice.invoice_number ?? invoice.id.slice(0, 8)} como paga?`)) {
      return
    }
    setBusyId(invoice.id)
    try {
      await markInvoicePaid(invoice.id, { method: 'manual' })
      toast.success('Fatura marcada como paga.')
      await load()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível marcar como paga.'))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Faturas</h1>
          <p className="mt-1 text-sm text-zinc-500">
            A vencer, vencidas e pagas · {totalOpen} em aberto
          </p>
        </div>
        <Button type="button" className="gap-2 bg-[#E94B3C] text-white hover:bg-[#D03F32]" onClick={() => setCreateOpen(true)}>
          <Plus size={16} />
          Nova fatura
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => updateTab(item.id)}
            className={cn(
              'cursor-pointer rounded-lg border px-4 py-3 text-left transition-colors',
              tab === item.id
                ? 'border-[#E94B3C] bg-[#E94B3C] text-white'
                : 'border-zinc-200 bg-white hover:bg-[#FFF6EC]'
            )}
          >
            <p className="text-xs uppercase tracking-wide opacity-80">{item.label}</p>
            <p className="mt-1 text-2xl font-semibold">
              {counts[item.id as keyof typeof counts] ?? 0}
            </p>
          </button>
        ))}
      </div>

      <div className="relative max-w-md">
        <Search size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-zinc-400" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar loja, código ou nº da fatura..."
          className="pl-9"
        />
      </div>

      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm">
        {loading ? (
          <div className="px-6 py-16 text-center text-sm text-zinc-500">Carregando...</div>
        ) : items.length === 0 ? (
          <div className="px-6 py-16 text-center text-sm text-zinc-500">
            Nenhuma fatura nesta categoria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-left text-zinc-500">
                  <th className="px-4 py-3 font-medium">Fatura</th>
                  <th className="px-4 py-3 font-medium">Loja</th>
                  <th className="px-4 py-3 font-medium">Valor</th>
                  <th className="px-4 py-3 font-medium">Vencimento</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Ações</th>
                </tr>
              </thead>
              <tbody>
                {items.map((invoice) => (
                  <tr key={invoice.id} className="border-b border-zinc-100">
                    <td className="px-4 py-3">
                      <p className="font-medium text-zinc-900">
                        {invoice.invoice_number ?? '—'}
                      </p>
                      <p className="text-xs text-zinc-500">{invoice.description}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/admin/restaurantes/${invoice.restaurant_id}`}
                        className="font-medium text-zinc-800 hover:underline"
                      >
                        {invoice.restaurant_name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-medium text-zinc-800">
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
                            ? 'bg-[#FFF6EC] text-[#D03F32] ring-[#FFD0B0]'
                            : invoice.status === 'overdue'
                              ? 'bg-[#E94B3C]/10 text-[#A83228] ring-[#E94B3C]/30'
                              : 'bg-[#FFE8D4] text-[#D03F32] ring-[#FFB07A]'
                        )}
                      >
                        {statusLabel(invoice.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {invoice.status !== 'paid' && invoice.status !== 'void' && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busyId === invoice.id}
                          onClick={() => void handleMarkPaid(invoice)}
                        >
                          Marcar paga
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {createOpen && (
        <CreateInvoiceModal
          onClose={() => setCreateOpen(false)}
          onCreated={async () => {
            setCreateOpen(false)
            await load()
          }}
        />
      )}
    </div>
  )
}

function CreateInvoiceModal({
  onClose,
  onCreated,
}: {
  onClose: () => void
  onCreated: () => Promise<void>
}) {
  const [restaurants, setRestaurants] = useState<
    Awaited<ReturnType<typeof listAdminRestaurants>>
  >([])
  const [plans, setPlans] = useState<Plan[]>([])
  const [restaurantId, setRestaurantId] = useState('')
  const [planId, setPlanId] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void Promise.all([listAdminRestaurants(), listPlans()]).then(
      ([restaurantList, planList]) => {
        setRestaurants(restaurantList)
        setPlans(planList.filter((p) => p.is_active))
        if (restaurantList[0]) setRestaurantId(restaurantList[0].id)
        if (planList[0]) setPlanId(planList[0].id)
      }
    )
  }, [])

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!restaurantId || !dueDate) {
      toast.error('Selecione loja e vencimento.')
      return
    }
    setBusy(true)
    try {
      await createInvoice({
        restaurant_id: restaurantId,
        plan_id: planId || undefined,
        due_date: dueDate,
        description: description.trim() || null,
      })
      toast.success('Fatura criada.')
      await onCreated()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível criar a fatura.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-lg border border-zinc-200 bg-white shadow-lg">
        <div className="border-b border-zinc-100 px-4 py-3">
          <h2 className="text-sm font-semibold text-zinc-900">Nova fatura</h2>
        </div>
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 p-4">
          <div className="space-y-2">
            <Label>Loja</Label>
            <select
              value={restaurantId}
              onChange={(e) => setRestaurantId(e.target.value)}
              className="h-10 w-full rounded-md border border-zinc-200 px-3 text-sm"
            >
              {restaurants.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label>Plano (opcional — define valor)</Label>
            <select
              value={planId}
              onChange={(e) => setPlanId(e.target.value)}
              className="h-10 w-full rounded-md border border-zinc-200 px-3 text-sm"
            >
              <option value="">Valor manual depois</option>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {formatPriceCents(p.price_cents)}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="due-date">Vencimento</Label>
            <Input
              id="due-date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="inv-desc">Descrição</Label>
            <Input
              id="inv-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Assinatura mensal..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={busy} className="bg-[#E94B3C] text-white hover:bg-[#D03F32]">{busy ? 'Criando...' : 'Criar fatura'}</Button>
          </div>
        </form>
      </div>
    </div>
  )
}
