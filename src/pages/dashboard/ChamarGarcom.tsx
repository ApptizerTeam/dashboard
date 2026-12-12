import { useCallback, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Check,
  CheckCheck,
  MessagesSquare,
  Plus,
  Settings2,
  Trash2,
  X,
} from 'lucide-react'
import {
  DateRangePicker,
  defaultDateRange,
} from '@/components/DateRangePicker'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { getApiErrorMessage } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import {
  listSalonServiceRequests,
  updateSalonServiceRequestStatus,
  type SalonServiceRequest,
  type SalonServiceRequestStatus,
} from '@/services/salonServiceRequests'
import {
  getSalonTabletSettings,
  updateSalonTabletSettings,
  type SalonTabletSettings,
} from '@/services/salonTabletSettings'

type TabId = 'call_waiter' | 'close_account'

const STATUS_LABEL: Record<SalonServiceRequestStatus, string> = {
  pending: 'Pendente',
  acknowledged: 'Em atendimento',
  completed: 'Concluído',
  cancelled: 'Cancelado',
}

function formatWhen(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

function slugify(label: string): string {
  return label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)
}

function paymentLabel(method: string | null): string | null {
  if (!method) return null
  const map: Record<string, string> = {
    cashier: 'No caixa',
    cash: 'Dinheiro na mesa',
    credit: 'Crédito na mesa',
    debit: 'Débito na mesa',
    pix: 'PIX na mesa',
  }
  return map[method] ?? method
}

export default function ChamarGarcom() {
  const initialRange = useMemo(() => defaultDateRange(0), [])
  const [tab, setTab] = useState<TabId>('call_waiter')
  const [from, setFrom] = useState(initialRange.from)
  const [to, setTo] = useState(initialRange.to)
  const [requests, setRequests] = useState<SalonServiceRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [actingId, setActingId] = useState<string | null>(null)
  const [criteriaOpen, setCriteriaOpen] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const rows = await listSalonServiceRequests({
        request_type: tab,
        from: from.toISOString(),
        to: to.toISOString(),
        limit: 100,
      })
      setRequests(rows)
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'Não foi possível carregar os chamados.')
      )
    } finally {
      setLoading(false)
    }
  }, [tab, from, to])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    const timer = window.setInterval(() => {
      void load()
    }, 15000)
    return () => window.clearInterval(timer)
  }, [load])

  async function handleStatus(
    id: string,
    status: Extract<
      SalonServiceRequestStatus,
      'acknowledged' | 'completed' | 'cancelled'
    >
  ) {
    setActingId(id)
    try {
      const updated = await updateSalonServiceRequestStatus(id, status)
      setRequests((prev) =>
        prev.map((row) => (row.id === id ? updated : row))
      )
      toast.success(
        status === 'acknowledged'
          ? 'Chamado atendido.'
          : status === 'completed'
            ? 'Chamado concluído.'
            : 'Chamado cancelado.'
      )
      window.dispatchEvent(new Event('salon-notifications-refresh'))
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'Não foi possível atualizar o chamado.')
      )
    } finally {
      setActingId(null)
    }
  }

  const emptyLabel =
    tab === 'call_waiter'
      ? 'Sem chamados de garçom para o filtro'
      : 'Sem pedidos de fechamento de conta para o filtro'

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Chamar Garçom
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCriteriaOpen(true)}
            className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-700 shadow-sm transition-colors hover:bg-zinc-50"
          >
            <Settings2 size={14} className="text-zinc-500" />
            Critérios do Chamar Garçom
          </button>

          <DateRangePicker
            from={from}
            to={to}
            onChange={({ from: nextFrom, to: nextTo }) => {
              setFrom(nextFrom)
              setTo(nextTo)
            }}
            buttonClassName="h-9"
          />
        </div>
      </div>

      <div className="border-b border-zinc-200">
        <nav className="-mb-px flex flex-wrap gap-6">
          {(
            [
              { id: 'call_waiter' as const, label: 'Chamados' },
              { id: 'close_account' as const, label: 'Pedir a conta' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                'cursor-pointer border-b-2 pb-2.5 text-sm transition-colors',
                tab === item.id
                  ? 'border-violet-600 font-medium text-violet-700'
                  : 'border-transparent text-zinc-500 hover:text-zinc-700'
              )}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </div>

      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
        {loading ? (
          <div className="flex min-h-[360px] items-center justify-center text-sm text-zinc-400">
            Carregando…
          </div>
        ) : requests.length === 0 ? (
          <div className="flex min-h-[360px] flex-col items-center justify-center px-6 py-16">
            <MessagesSquare
              size={56}
              strokeWidth={1.25}
              className="text-zinc-300"
            />
            <p className="mt-4 text-sm text-zinc-400">{emptyLabel}</p>
          </div>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {requests.map((row) => (
              <RequestRow
                key={row.id}
                row={row}
                busy={actingId === row.id}
                onAcknowledge={() => void handleStatus(row.id, 'acknowledged')}
                onComplete={() => void handleStatus(row.id, 'completed')}
                onCancel={() => void handleStatus(row.id, 'cancelled')}
              />
            ))}
          </ul>
        )}
      </div>

      {criteriaOpen ? (
        <CriteriaModal
          onClose={() => setCriteriaOpen(false)}
          onSaved={() => {
            setCriteriaOpen(false)
            toast.success('Critérios salvos. O tablet atualiza no próximo sync.')
          }}
        />
      ) : null}
    </div>
  )
}

function RequestRow({
  row,
  busy,
  onAcknowledge,
  onComplete,
  onCancel,
}: {
  row: SalonServiceRequest
  busy: boolean
  onAcknowledge: () => void
  onComplete: () => void
  onCancel: () => void
}) {
  const isClose = row.request_type === 'close_account'
  const title = isClose
    ? `Fechar conta — Mesa ${row.table_number}`
    : `Chamar garçom — Mesa ${row.table_number}`

  const details: string[] = []
  if (row.order_type) details.push(row.order_type === 'comanda' ? 'Comanda' : 'Mesa')
  const pay = paymentLabel(row.payment_method)
  if (pay) details.push(pay)
  if (row.split_count && row.split_count > 1) {
    details.push(`Dividir em ${row.split_count}`)
  }
  if (row.notes) details.push(row.notes)

  return (
    <li className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold text-zinc-900">{title}</p>
          <StatusBadge status={row.status} />
          <span className="text-xs text-zinc-400">{formatWhen(row.created_at)}</span>
        </div>
        {details.length > 0 ? (
          <p className="text-sm leading-snug text-zinc-500">{details.join(' · ')}</p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {row.status === 'pending' ? (
          <>
            <Button
              type="button"
              size="sm"
              disabled={busy}
              onClick={onAcknowledge}
              className="gap-1.5"
            >
              <Check size={14} />
              Atender
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={onCancel}
            >
              Cancelar
            </Button>
          </>
        ) : null}
        {row.status === 'acknowledged' ? (
          <Button
            type="button"
            size="sm"
            disabled={busy}
            onClick={onComplete}
            className="gap-1.5"
          >
            <CheckCheck size={14} />
            Concluir
          </Button>
        ) : null}
      </div>
    </li>
  )
}

function StatusBadge({ status }: { status: SalonServiceRequestStatus }) {
  return (
    <span
      className={cn(
        'inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium',
        status === 'pending' && 'bg-amber-50 text-amber-700',
        status === 'acknowledged' && 'bg-sky-50 text-sky-700',
        status === 'completed' && 'bg-emerald-50 text-emerald-700',
        status === 'cancelled' && 'bg-zinc-100 text-zinc-500'
      )}
    >
      {STATUS_LABEL[status]}
    </span>
  )
}

function CriteriaModal({
  onClose,
  onSaved,
}: {
  onClose: () => void
  onSaved: () => void
}) {
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [reasons, setReasons] = useState<Array<{ id: string; label: string }>>(
    []
  )
  const [extraItems, setExtraItems] = useState<
    Array<{ id: string; label: string }>
  >([])
  const [newReason, setNewReason] = useState('')
  const [newItem, setNewItem] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setLoadError(null)
    ;(async () => {
      try {
        const settings = await getSalonTabletSettings()
        if (cancelled) return
        setReasons(settings.waiter_call_reasons ?? [])
        setExtraItems(settings.waiter_call_extra_items ?? [])
      } catch (error) {
        if (cancelled) return
        setLoadError(
          getApiErrorMessage(error, 'Não foi possível carregar os critérios.')
        )
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  async function handleSave() {
    setSaving(true)
    try {
      const patch: Partial<SalonTabletSettings> = {
        waiter_call_reasons: reasons,
        waiter_call_extra_items: extraItems,
      }
      await updateSalonTabletSettings(patch)
      onSaved()
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'Não foi possível salvar os critérios.')
      )
    } finally {
      setSaving(false)
    }
  }

  function addReason() {
    const label = newReason.trim()
    if (!label) return
    const id = slugify(label) || `motivo-${Date.now()}`
    if (reasons.some((r) => r.label.toLowerCase() === label.toLowerCase())) {
      toast.error('Esse motivo já existe.')
      return
    }
    setReasons((prev) => [...prev, { id, label }])
    setNewReason('')
  }

  function addItem() {
    const label = newItem.trim()
    if (!label) return
    const id = slugify(label) || `item-${Date.now()}`
    if (extraItems.some((i) => i.label.toLowerCase() === label.toLowerCase())) {
      toast.error('Esse item já existe.')
      return
    }
    setExtraItems((prev) => [...prev, { id, label: label.toUpperCase() }])
    setNewItem('')
  }

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Fechar"
        className="absolute inset-0 cursor-default bg-black/40"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="criteria-modal-title"
        className="relative z-10 flex max-h-[92vh] w-full max-w-[640px] flex-col overflow-hidden rounded-lg bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
          <h2
            id="criteria-modal-title"
            className="text-lg font-semibold text-zinc-800"
          >
            Critérios do Chamar Garçom
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="cursor-pointer text-zinc-400 transition-colors hover:text-zinc-600"
          >
            <X size={18} />
          </button>
        </div>

        {loading ? (
          <p className="px-6 py-16 text-center text-sm text-zinc-500">
            Carregando critérios...
          </p>
        ) : loadError ? (
          <div className="space-y-4 px-6 py-12 text-center">
            <p className="text-sm text-zinc-600">{loadError}</p>
            <Button
              type="button"
              variant="outline"
              onClick={() => setReloadKey((k) => k + 1)}
              className="h-10 cursor-pointer border-zinc-300 bg-white px-5 text-zinc-800 hover:bg-zinc-50"
            >
              Tentar de novo
            </Button>
          </div>
        ) : (
          <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
            <EditableList
              title="Motivos"
              hint="Opções com checkbox no tablet."
              items={reasons}
              onRemove={(id) =>
                setReasons((prev) => prev.filter((r) => r.id !== id))
              }
              value={newReason}
              onChangeValue={setNewReason}
              onAdd={addReason}
              placeholder="Novo motivo"
            />
            <EditableList
              title="Itens extras"
              hint="Itens com quantidade (ex.: copo extra)."
              items={extraItems}
              onRemove={(id) =>
                setExtraItems((prev) => prev.filter((i) => i.id !== id))
              }
              value={newItem}
              onChangeValue={setNewItem}
              onAdd={addItem}
              placeholder="Novo item"
            />
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-zinc-200 bg-zinc-50 px-6 py-4">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-10 cursor-pointer border-zinc-300 bg-white px-5 text-zinc-800 hover:bg-zinc-50"
          >
            FECHAR
          </Button>
          <Button
            type="button"
            disabled={loading || saving || !!loadError}
            onClick={() => void handleSave()}
            className="h-10 cursor-pointer bg-blue-600 px-6 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? 'Salvando...' : 'SALVAR'}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  )
}

function EditableList({
  title,
  hint,
  items,
  onRemove,
  value,
  onChangeValue,
  onAdd,
  placeholder,
}: {
  title: string
  hint: string
  items: Array<{ id: string; label: string }>
  onRemove: (id: string) => void
  value: string
  onChangeValue: (value: string) => void
  onAdd: () => void
  placeholder: string
}) {
  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-zinc-800">{title}</h3>
        <p className="mt-0.5 text-xs text-zinc-500">{hint}</p>
      </div>
      <ul className="overflow-hidden rounded-lg border border-zinc-200">
        {items.map((item, index) => (
          <li
            key={item.id}
            className={cn(
              'flex items-center justify-between gap-2 bg-white px-4 py-2.5 text-sm',
              index > 0 && 'border-t border-zinc-100'
            )}
          >
            <span className="truncate text-zinc-700">{item.label}</span>
            <button
              type="button"
              onClick={() => onRemove(item.id)}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600"
              aria-label={`Remover ${item.label}`}
            >
              <Trash2 size={14} />
            </button>
          </li>
        ))}
        {items.length === 0 ? (
          <li className="bg-zinc-50 px-4 py-6 text-center text-sm text-zinc-400">
            Nenhum item cadastrado
          </li>
        ) : null}
      </ul>
      <div className="flex gap-2">
        <Input
          value={value}
          onChange={(e) => onChangeValue(e.target.value)}
          placeholder={placeholder}
          className="h-10 border-zinc-300"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              onAdd()
            }
          }}
        />
        <Button
          type="button"
          variant="outline"
          onClick={onAdd}
          className="h-10 cursor-pointer gap-1.5 border-zinc-300 bg-white px-4 text-zinc-800 hover:bg-zinc-50"
        >
          <Plus size={14} />
          Adicionar
        </Button>
      </div>
    </section>
  )
}
