import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Download,
  GripVertical,
  Info,
  LayoutGrid,
  Search,
  ShoppingCart,
  Wallet,
  DollarSign,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { Input } from '@/components/ui/input'
import {
  DateRangePicker,
  defaultDateRange,
} from '@/components/DateRangePicker'
import {
  fetchAllOrderHistory,
  fetchOrderHistory,
  type OrderHistoryPeriod,
  type OrderHistoryResult,
  type OrderHistoryRow,
  type OrderHistorySortKey,
} from '@/services/orderHistory'
import { formatBrl } from '@/services/salesAnalytics'
import { downloadCsv } from '@/lib/csv'
import {
  loadOrderHistoryColumnPrefs,
  ORDER_HISTORY_COLUMNS,
  saveOrderHistoryColumnPrefs,
  visibleOrderHistoryColumns,
  type OrderHistoryColumnId,
  type OrderHistoryColumnPrefs,
} from '@/types/orderHistoryColumns'

const PERIODS: Array<{ id: OrderHistoryPeriod; label: string; icon?: boolean }> = [
  { id: 'yesterday', label: 'Ontem' },
  { id: 'today', label: 'Hoje' },
  { id: 'month', label: 'Este mês' },
  { id: 'custom', label: 'Personalizar', icon: true },
]

function emptyCell(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

function exportOrdersCsv(rows: OrderHistoryRow[], filename: string) {
  downloadCsv(
    [
      [
        'Código',
        'Origem',
        'Tipo',
        'Nº Comanda',
        'Qtd. itens',
        'Criado em',
        'Status',
        'Total',
      ],
      ...rows.map((row) => [
        row.code,
        row.origin,
        row.type,
        row.comanda_number,
        row.item_count,
        row.created_at_label,
        row.status,
        row.total.toFixed(2),
      ]),
    ],
    filename
  )
}

export function HistoricoPedidosTab() {
  const initialRange = useMemo(() => defaultDateRange(), [])
  const [period, setPeriod] = useState<OrderHistoryPeriod>('month')
  const [customFrom, setCustomFrom] = useState(initialRange.from)
  const [customTo, setCustomTo] = useState(initialRange.to)
  const [customPickerKey, setCustomPickerKey] = useState(0)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [sort, setSort] = useState<{
    key: OrderHistorySortKey
    dir: 'asc' | 'desc'
  }>({ key: 'created_at', dir: 'desc' })
  const [data, setData] = useState<OrderHistoryResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [columnsOpen, setColumnsOpen] = useState(false)
  const [columnPrefs, setColumnPrefs] = useState<OrderHistoryColumnPrefs>(() =>
    loadOrderHistoryColumnPrefs()
  )
  const [columnDraft, setColumnDraft] = useState<OrderHistoryColumnPrefs>(columnPrefs)

  const visibleColumns = useMemo(
    () => visibleOrderHistoryColumns(columnPrefs),
    [columnPrefs]
  )

  useEffect(() => {
    let active = true
    setLoading(true)
    fetchOrderHistory({
      period,
      from: period === 'custom' ? customFrom : undefined,
      to: period === 'custom' ? customTo : undefined,
      search,
      page,
      pageSize,
      sortBy: sort.key,
      sortDir: sort.dir,
    })
      .then((result) => {
        if (active) setData(result)
      })
      .catch((error) => {
        if (!active) return
        toast.error(
          getApiErrorMessage(error, 'Não foi possível carregar os pedidos.')
        )
        setData(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [period, customFrom, customTo, search, page, pageSize, sort])

  function toggleSort(key: OrderHistorySortKey) {
    setPage(1)
    setSort((current) =>
      current.key === key
        ? { key, dir: current.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'desc' }
    )
  }

  async function handleExport() {
    setExporting(true)
    try {
      const rows = await fetchAllOrderHistory({
        period,
        from: period === 'custom' ? customFrom : undefined,
        to: period === 'custom' ? customTo : undefined,
        search,
        sortBy: sort.key,
        sortDir: sort.dir,
      })
      exportOrdersCsv(rows, `pedidos-${new Date().toISOString().slice(0, 10)}.csv`)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível exportar os pedidos.'))
    } finally {
      setExporting(false)
    }
  }

  function renderCell(columnId: OrderHistoryColumnId, row: OrderHistoryRow) {
    switch (columnId) {
      case 'code':
        return row.code
      case 'origin':
        return emptyCell(row.origin)
      case 'type':
        return 'Comanda'
      case 'comanda_number':
        return (
          <span className="inline-flex min-w-8 items-center justify-center rounded-md bg-zinc-100 px-2 py-1 font-medium text-zinc-700">
            {row.comanda_number}
          </span>
        )
      case 'item_count':
        return (
          <span className="inline-flex min-w-8 items-center justify-center rounded-md bg-zinc-100 px-2 py-1 text-zinc-700">
            {row.item_count}
          </span>
        )
      case 'created_at':
        return (
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays size={13} className="text-zinc-400" />
            {row.created_at_label}
          </span>
        )
      case 'status':
        return (
          <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
            {row.status}
          </span>
        )
      case 'total':
        return formatBrl(row.total)
      default:
        return '—'
    }
  }

  if (loading && !data) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-white px-6 py-16 text-center text-sm text-zinc-500">
        Carregando pedidos...
      </div>
    )
  }

  if (!data) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-white px-6 py-16 text-center text-sm text-zinc-500">
        Não foi possível carregar os pedidos.
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {PERIODS.map((item) => {
            if (item.id === 'custom') {
              if (period === 'custom') {
                return (
                  <DateRangePicker
                    key={customPickerKey}
                    from={customFrom}
                    to={customTo}
                    defaultOpen
                    buttonClassName="h-9"
                    onChange={(range) => {
                      setPage(1)
                      setCustomFrom(range.from)
                      setCustomTo(range.to)
                    }}
                  />
                )
              }
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setPeriod('custom')
                    setCustomPickerKey((value) => value + 1)
                  }}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-violet-300 bg-white px-3 text-sm font-medium text-violet-700 hover:bg-violet-50"
                >
                  <CalendarDays size={14} />
                  {item.label}
                </button>
              )
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setPage(1)
                  setPeriod(item.id)
                }}
                className={cn(
                  'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border px-3 text-sm font-medium transition-colors',
                  period === item.id
                    ? 'border-violet-600 bg-violet-600 text-white'
                    : 'border-violet-300 bg-white text-violet-700 hover:bg-violet-50'
                )}
              >
                {item.label}
              </button>
            )
          })}
        </div>

        <button
          type="button"
          disabled={exporting}
          onClick={handleExport}
          className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-zinc-200 bg-white px-3 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
        >
          <Download size={14} />
          {exporting ? 'Exportando...' : 'Exportar'}
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard
          icon={<DollarSign size={16} className="text-white" />}
          iconClass="bg-blue-500"
          label="Faturamento total"
          value={formatBrl(data.kpis.revenue)}
        />
        <KpiCard
          icon={<Wallet size={16} className="text-white" />}
          iconClass="bg-orange-500"
          label="Ticket médio"
          value={formatBrl(data.kpis.average_ticket)}
        />
        <KpiCard
          icon={<ShoppingCart size={16} className="text-white" />}
          iconClass="bg-rose-500"
          label="Total de pedidos"
          value={String(data.kpis.total_orders)}
        />
      </div>

      <p className="flex items-center gap-2 text-sm text-zinc-500">
        <Info size={14} className="text-sky-500" />
        As informações correspondem ao{' '}
        <span className="font-semibold text-zinc-700">período selecionado</span>
      </p>

      <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-zinc-800">Pedidos</h2>
          <div className="flex items-center gap-2">
            <div className="relative w-full min-w-[240px] sm:w-72">
              <Search
                size={14}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-400"
              />
              <Input
                value={search}
                onChange={(event) => {
                  setPage(1)
                  setSearch(event.target.value)
                }}
                placeholder="Buscar por comanda ou código..."
                className="h-9 pl-9"
              />
            </div>
            <button
              type="button"
              aria-label="Personalizar colunas"
              onClick={() => {
                setColumnDraft(columnPrefs)
                setColumnsOpen(true)
              }}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-violet-300 text-violet-700 hover:bg-violet-50"
            >
              <LayoutGrid size={16} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-zinc-600">
                {visibleColumns.map((column) => (
                  <th
                    key={column.id}
                    className="px-3 py-3 text-left font-medium whitespace-nowrap"
                  >
                    <button
                      type="button"
                      disabled={!column.sortable}
                      onClick={() =>
                        column.sortable && toggleSort(column.id as OrderHistorySortKey)
                      }
                      className={cn(
                        'inline-flex items-center gap-1',
                        column.sortable && 'cursor-pointer hover:text-zinc-800'
                      )}
                    >
                      {column.label}
                      {column.sortable && sort.key === column.id && (
                        <span className="text-xs text-violet-600">
                          {sort.dir === 'asc' ? '↑' : '↓'}
                        </span>
                      )}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.orders.map((row) => (
                <tr key={row.id} className="border-b border-zinc-100">
                  {visibleColumns.map((column) => (
                    <td
                      key={column.id}
                      className="px-3 py-3 whitespace-nowrap text-zinc-800"
                    >
                      {renderCell(column.id, row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <OrderHistoryPagination
          page={page}
          totalPages={data.pagination.total_pages}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size)
            setPage(1)
          }}
        />
      </section>

      <OrderHistoryColumnsModal
        open={columnsOpen}
        draft={columnDraft}
        applied={columnPrefs}
        onClose={() => setColumnsOpen(false)}
        onChange={setColumnDraft}
        onSave={() => {
          setColumnPrefs(columnDraft)
          saveOrderHistoryColumnPrefs(columnDraft)
          setColumnsOpen(false)
        }}
      />
    </div>
  )
}

function KpiCard({
  icon,
  iconClass,
  label,
  value,
}: {
  icon: React.ReactNode
  iconClass: string
  label: string
  value: string
}) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <div
          className={cn(
            'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
            iconClass
          )}
        >
          {icon}
        </div>
        <div>
          <div className="flex items-center gap-1 text-sm text-zinc-500">
            <span>{label}</span>
            <CircleHelp size={13} className="text-zinc-400" />
          </div>
          <p className="mt-1 text-xl font-semibold text-zinc-900">{value}</p>
        </div>
      </div>
    </div>
  )
}

function OrderHistoryPagination({
  page,
  totalPages,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: {
  page: number
  totalPages: number
  pageSize: number
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
}) {
  const pages = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, index) => index + 1)
    }
    if (page > 5 && page < totalPages - 1) {
      return [1, '...', page - 1, page, page + 1, '...', totalPages] as const
    }
    return [1, 2, 3, 4, 5, '...', totalPages] as const
  }, [page, totalPages])

  return (
    <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 disabled:opacity-40"
      >
        <ChevronLeft size={16} />
      </button>
      {pages.map((item, index) =>
        item === '...' ? (
          <span key={`ellipsis-${index}`} className="px-1 text-zinc-400">
            ...
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onPageChange(item)}
            className={cn(
              'inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-md px-2 text-sm',
              page === item
                ? 'bg-violet-600 text-white'
                : 'text-zinc-600 hover:bg-zinc-100'
            )}
          >
            {item}
          </button>
        )
      )}
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 disabled:opacity-40"
      >
        <ChevronRight size={16} />
      </button>
      <label className="relative ml-2 inline-flex">
        <select
          value={pageSize}
          onChange={(event) => onPageSizeChange(Number(event.target.value))}
          className="h-8 cursor-pointer appearance-none rounded-md border border-zinc-200 bg-white py-1 pr-7 pl-2 text-sm"
        >
          {[10, 20, 50].map((size) => (
            <option key={size} value={size}>
              {size} / página
            </option>
          ))}
        </select>
        <ChevronDown
          size={14}
          className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-zinc-400"
        />
      </label>
    </div>
  )
}

function OrderHistoryColumnsModal({
  open,
  draft,
  applied,
  onClose,
  onChange,
  onSave,
}: {
  open: boolean
  draft: OrderHistoryColumnPrefs
  applied: OrderHistoryColumnPrefs
  onClose: () => void
  onChange: (prefs: OrderHistoryColumnPrefs) => void
  onSave: () => void
}) {
  const canSave = JSON.stringify(draft) !== JSON.stringify(applied)

  if (!open) return null

  const hidden = new Set(draft.hidden)

  function toggleColumn(id: OrderHistoryColumnId) {
    const column = ORDER_HISTORY_COLUMNS.find((item) => item.id === id)
    if (column?.locked) return
    const nextHidden = new Set(draft.hidden)
    if (nextHidden.has(id)) nextHidden.delete(id)
    else nextHidden.add(id)
    onChange({ ...draft, hidden: Array.from(nextHidden) })
  }

  function moveColumn(id: OrderHistoryColumnId, direction: -1 | 1) {
    const order =
      draft.order.length > 0
        ? [...draft.order]
        : ORDER_HISTORY_COLUMNS.map((column) => column.id)
    const index = order.indexOf(id)
    if (index < 0) return
    const target = index + direction
    if (target < 0 || target >= order.length) return
    ;[order[index], order[target]] = [order[target], order[index]]
    onChange({ ...draft, order })
  }

  const orderedColumns = (
    draft.order.length > 0
      ? draft.order
      : ORDER_HISTORY_COLUMNS.map((column) => column.id)
  )
    .map((id) => ORDER_HISTORY_COLUMNS.find((column) => column.id === id))
    .filter(Boolean) as typeof ORDER_HISTORY_COLUMNS

  return createPortal(
    <>
      <div className="fixed inset-0 z-[60] bg-black/20" onClick={onClose} />
      <aside className="fixed inset-y-0 right-0 z-[70] flex w-full max-w-[420px] flex-col bg-white shadow-xl">
        <div className="flex h-14 items-center justify-between border-b border-zinc-200 px-4">
          <button type="button" onClick={onClose} className="text-zinc-500">
            <X size={18} />
          </button>
          <h2 className="font-semibold text-zinc-800">Tabela</h2>
          <button
            type="button"
            disabled={!canSave}
            onClick={onSave}
            className="rounded-md bg-violet-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
          >
            Salvar
          </button>
        </div>
        <div className="border-b border-zinc-100 px-5 py-4">
          <p className="font-medium text-zinc-800">Personalize a visualização dos dados</p>
          <p className="mt-1 text-xs text-zinc-500">
            Ajuste a visualização da sua tabela ocultando, exibindo e reordenando
            colunas conforme sua necessidade
          </p>
        </div>
        <ul className="flex-1 overflow-y-auto py-2">
          {orderedColumns.map((column) => {
            const visible = !hidden.has(column.id)
            return (
              <li
                key={column.id}
                className="flex items-center gap-3 border-b border-zinc-50 px-4 py-3"
              >
                <div className="flex items-center gap-1 text-zinc-400">
                  <button
                    type="button"
                    onClick={() => moveColumn(column.id, -1)}
                    className="cursor-pointer px-1 hover:text-zinc-600"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => moveColumn(column.id, 1)}
                    className="cursor-pointer px-1 hover:text-zinc-600"
                  >
                    ↓
                  </button>
                  <GripVertical size={14} />
                </div>
                <span className="flex-1 text-sm text-zinc-700">{column.label}</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={visible}
                  disabled={column.locked}
                  onClick={() => toggleColumn(column.id)}
                  className={cn(
                    'relative inline-flex h-6 w-11 rounded-full transition-colors',
                    visible ? 'bg-violet-600' : 'bg-zinc-300',
                    column.locked && 'opacity-50'
                  )}
                >
                  <span
                    className={cn(
                      'absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform',
                      visible && 'translate-x-5'
                    )}
                  />
                </button>
              </li>
            )
          })}
        </ul>
      </aside>
    </>,
    document.body
  )
}
