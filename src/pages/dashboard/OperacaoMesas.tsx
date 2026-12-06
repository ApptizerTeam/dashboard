import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LayoutGrid, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getApiErrorMessage } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import {
  fetchSalonTablesBoard,
  type SalonTableBoardRow,
  type SalonTableBoardStatus,
} from '@/services/salonTablesBoard'
import { updateSalonServiceRequestStatus } from '@/services/salonServiceRequests'

const STATUS_META: Record<
  SalonTableBoardStatus,
  { label: string; className: string }
> = {
  free: {
    label: 'Livre',
    className: 'bg-zinc-100 text-zinc-600 border-zinc-200',
  },
  occupied: {
    label: 'Ocupada',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  calling_waiter: {
    label: 'Chamou garçom',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  closing_account: {
    label: 'Pediu a conta',
    className: 'bg-rose-50 text-rose-700 border-rose-200',
  },
}

function formatMoney(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
}

function formatWhen(iso: string | null): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

export default function OperacaoMesas() {
  const [tables, setTables] = useState<SalonTableBoardRow[]>([])
  const [loading, setLoading] = useState(true)
  const [actingId, setActingId] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const rows = await fetchSalonTablesBoard()
      setTables(rows)
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'Não foi possível carregar as mesas.')
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
    const timer = window.setInterval(() => {
      void load()
    }, 12000)
    return () => window.clearInterval(timer)
  }, [load])

  async function ack(requestId: string) {
    setActingId(requestId)
    try {
      await updateSalonServiceRequestStatus(requestId, 'acknowledged')
      toast.success('Chamado atendido.')
      window.dispatchEvent(new Event('salon-notifications-refresh'))
      await load()
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'Não foi possível atender o chamado.')
      )
    } finally {
      setActingId(null)
    }
  }

  const active = tables.filter((t) => t.status !== 'free')
  const free = tables.filter((t) => t.status === 'free')

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-zinc-900">
            Operação de Mesas
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Visão ao vivo de mesas com pedidos abertos, chamados e pedidos de
            conta.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          className="gap-1.5"
          onClick={() => {
            setLoading(true)
            void load()
          }}
        >
          <RefreshCw size={14} />
          Atualizar
        </Button>
      </div>

      {loading && tables.length === 0 ? (
        <div className="flex min-h-[280px] items-center justify-center rounded-lg border border-zinc-200 bg-white text-sm text-zinc-400">
          Carregando…
        </div>
      ) : tables.length === 0 ? (
        <div className="flex min-h-[280px] flex-col items-center justify-center rounded-lg border border-zinc-200 bg-white px-6 py-16">
          <LayoutGrid size={48} strokeWidth={1.25} className="text-zinc-300" />
          <p className="mt-4 text-sm text-zinc-500">
            Nenhuma mesa ativa no momento.
          </p>
          <p className="mt-1 max-w-md text-center text-xs text-zinc-400">
            Quando o tablet enviar pedidos ou chamados, as mesas aparecem aqui.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {active.length > 0 ? (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-zinc-700">
                Em atendimento ({active.length})
              </h3>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {active.map((row) => (
                  <TableCard
                    key={row.table_number}
                    row={row}
                    busy={
                      actingId === row.pending_waiter_call_id ||
                      actingId === row.pending_close_request_id
                    }
                    onAckWaiter={
                      row.pending_waiter_call_id
                        ? () => void ack(row.pending_waiter_call_id!)
                        : undefined
                    }
                    onAckClose={
                      row.pending_close_request_id
                        ? () => void ack(row.pending_close_request_id!)
                        : undefined
                    }
                  />
                ))}
              </div>
            </section>
          ) : null}

          {free.length > 0 ? (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-zinc-700">
                Livres / tablets ({free.length})
              </h3>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {free.map((row) => (
                  <TableCard key={row.table_number} row={row} busy={false} />
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}

      <p className="text-xs text-zinc-400">
        Chamados detalhados também em{' '}
        <Link
          to="/dashboard/operacao/chamar-garcom"
          className="font-medium text-indigo-600 hover:underline"
        >
          Operação → Chamar Garçom
        </Link>
        .
      </p>
    </div>
  )
}

function TableCard({
  row,
  busy,
  onAckWaiter,
  onAckClose,
}: {
  row: SalonTableBoardRow
  busy: boolean
  onAckWaiter?: () => void
  onAckClose?: () => void
}) {
  const meta = STATUS_META[row.status]
  return (
    <article
      className={cn(
        'rounded-lg border bg-white p-4 shadow-sm',
        meta.className.includes('amber') && 'ring-1 ring-amber-200',
        meta.className.includes('rose') && 'ring-1 ring-rose-200'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-lg font-semibold text-zinc-900">
            Mesa {row.table_number}
          </p>
          <p className="text-xs text-zinc-400">
            Atividade: {formatWhen(row.last_activity_at)}
          </p>
        </div>
        <span
          className={cn(
            'rounded-full border px-2 py-0.5 text-[11px] font-medium',
            meta.className
          )}
        >
          {meta.label}
        </span>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
        <div>
          <dt className="text-xs text-zinc-400">Pedidos abertos</dt>
          <dd className="font-medium text-zinc-800">{row.open_orders}</dd>
        </div>
        <div>
          <dt className="text-xs text-zinc-400">Total aberto</dt>
          <dd className="font-medium text-zinc-800">
            {formatMoney(row.open_total_cents)}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-xs text-zinc-400">Tablet</dt>
          <dd className="font-medium text-zinc-800">
            {row.device_online ? 'Online' : 'Sem sinal / sem pareamento'}
          </dd>
        </div>
      </dl>

      {(onAckWaiter || onAckClose) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {onAckWaiter ? (
            <Button
              type="button"
              size="sm"
              disabled={busy}
              onClick={onAckWaiter}
            >
              Atender garçom
            </Button>
          ) : null}
          {onAckClose ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={onAckClose}
            >
              Atender conta
            </Button>
          ) : null}
        </div>
      )}
    </article>
  )
}
