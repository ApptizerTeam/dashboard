import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Clock3,
  Filter,
  Info,
  Search,
  ShoppingCart,
  UserRound,
  UtensilsCrossed,
  Wallet,
  DollarSign,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { Input } from '@/components/ui/input'
import {
  DateRangePicker,
  defaultDateRange,
} from '@/components/DateRangePicker'
import { AnalyticsFilterPanel } from '@/components/AnalyticsFilterPanel'
import { HistoricoPedidosTab } from '@/pages/dashboard/HistoricoPedidosTab'
import { getMenuOverview, type MenuOverview } from '@/services/menu'
import {
  DEFAULT_ANALYTICS_FILTERS,
  type AnalyticsFilters,
} from '@/types/analyticsFilters'
import {
  fetchSalesAnalytics,
  formatBrl,
  formatPct,
  type ChartGranularity,
  type ChartMetric,
  type ItemScope,
  type SalesAnalytics,
  type SalesPeriodPreset,
} from '@/services/salesAnalytics'

type TabId = 'performance' | 'pedidos'

const TABS: Array<{ id: TabId; label: string }> = [
  { id: 'performance', label: 'Performance de Vendas' },
  { id: 'pedidos', label: 'Histórico de Pedidos' },
]

export default function Analises() {
  const [tab, setTab] = useState<TabId>('performance')

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Análises</h1>

      <div className="border-b border-zinc-200">
        <nav className="-mb-px flex flex-wrap gap-6">
          {TABS.map((item) => (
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

      {tab === 'performance' && <PerformanceVendasTab />}
      {tab === 'pedidos' && <HistoricoPedidosTab />}
    </div>
  )
}

const PERIODS: Array<{ id: SalesPeriodPreset; label: string; icon?: boolean }> = [
  { id: 'yesterday', label: 'Ontem' },
  { id: 'today', label: 'Hoje' },
  { id: 'month', label: 'Este mês' },
  { id: 'custom', label: 'Personalizar', icon: true },
]

const WEEKDAYS = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB']
const WEEKDAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab']

function PerformanceVendasTab() {
  const initialRange = useMemo(() => defaultDateRange(), [])
  const [period, setPeriod] = useState<SalesPeriodPreset>('month')
  const [customFrom, setCustomFrom] = useState(initialRange.from)
  const [customTo, setCustomTo] = useState(initialRange.to)
  const [customPickerKey, setCustomPickerKey] = useState(0)
  const [chartMetric, setChartMetric] = useState<ChartMetric>('revenue')
  const [granularity, setGranularity] = useState<ChartGranularity>('daily')
  const [itemScope, setItemScope] = useState<ItemScope>('products')
  const [itemSearch, setItemSearch] = useState('')
  const [itemSort, setItemSort] = useState<{
    key: 'quantity' | 'unit_price' | 'total_sales' | 'share_pct'
    dir: 'asc' | 'desc'
  }>({ key: 'total_sales', dir: 'desc' })
  const [itemPage, setItemPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [channelSort, setChannelSort] = useState<{
    key: 'orders' | 'revenue' | 'average_ticket' | 'share_pct'
    dir: 'asc' | 'desc'
  }>({ key: 'revenue', dir: 'desc' })
  const [monthCursor, setMonthCursor] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  )
  const [monthMetric, setMonthMetric] = useState<'revenue' | 'orders'>('revenue')
  const [filterOpen, setFilterOpen] = useState(false)
  const [filters, setFilters] = useState<AnalyticsFilters>(
    DEFAULT_ANALYTICS_FILTERS
  )
  const [menu, setMenu] = useState<MenuOverview | null>(null)
  const [data, setData] = useState<SalesAnalytics | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getMenuOverview()
      .then(setMenu)
      .catch(() => setMenu(null))
  }, [])

  useEffect(() => {
    let active = true
    setLoading(true)
    fetchSalesAnalytics({
      period,
      from: period === 'custom' ? customFrom : undefined,
      to: period === 'custom' ? customTo : undefined,
      chartGranularity: granularity,
      monthCursor,
      filters,
    })
      .then((result) => {
        if (active) setData(result)
      })
      .catch((error) => {
        if (!active) return
        toast.error(
          getApiErrorMessage(error, 'Não foi possível carregar as análises.')
        )
        setData(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [period, customFrom, customTo, granularity, monthCursor, filters])

  function handleApplyFilters(next: AnalyticsFilters) {
    setFilters(next)
    setFilterOpen(false)
  }

  const items = data
    ? itemScope === 'products'
      ? data.products
      : data.optionals
    : []

  const filteredItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase()
    const list = q
      ? items.filter((item) => item.name.toLowerCase().includes(q))
      : [...items]
    list.sort((a, b) => {
      const av = a[itemSort.key]
      const bv = b[itemSort.key]
      return itemSort.dir === 'asc' ? av - bv : bv - av
    })
    return list
  }, [items, itemSearch, itemSort])

  const itemTotalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize))
  const pagedItems = filteredItems.slice(
    (itemPage - 1) * pageSize,
    itemPage * pageSize
  )

  const channels = useMemo(() => {
    const list = [...(data?.channels ?? [])].filter((row) => row.orders > 0)
    list.sort((a, b) => {
      const av = a[channelSort.key]
      const bv = b[channelSort.key]
      return channelSort.dir === 'asc' ? av - bv : bv - av
    })
    return list
  }, [data?.channels, channelSort])

  if (loading || !data) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-white px-6 py-16 text-center text-sm text-zinc-500">
        {loading ? 'Carregando análises...' : 'Não foi possível carregar as análises.'}
      </div>
    )
  }

  function toggleItemSort(key: typeof itemSort.key) {
    setItemPage(1)
    setItemSort((current) =>
      current.key === key
        ? { key, dir: current.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'desc' }
    )
  }

  function toggleChannelSort(key: typeof channelSort.key) {
    setChannelSort((current) =>
      current.key === key
        ? { key, dir: current.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'desc' }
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
                onClick={() => setPeriod(item.id)}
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
          onClick={() => setFilterOpen(true)}
          className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-violet-300 bg-white px-3 text-sm font-medium text-violet-700 hover:bg-violet-50"
        >
          <Filter size={14} />
          Filtro
        </button>

        <AnalyticsFilterPanel
          open={filterOpen}
          menu={menu}
          applied={filters}
          onClose={() => setFilterOpen(false)}
          onApply={handleApplyFilters}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard
          icon={<DollarSign size={16} className="text-white" />}
          iconClass="bg-blue-500"
          label="Faturamento total"
          tip="Soma do valor total dos pedidos no período."
          value={formatBrl(data.kpis.revenue)}
        />
        <KpiCard
          icon={<Wallet size={16} className="text-white" />}
          iconClass="bg-orange-500"
          label="Ticket médio"
          tip="Faturamento total dividido pelo número de pedidos."
          value={formatBrl(data.kpis.average_ticket)}
        />
        <KpiCard
          icon={<ShoppingCart size={16} className="text-white" />}
          iconClass="bg-rose-500"
          label="Total de pedidos"
          tip="Quantidade de pedidos no período selecionado."
          value={String(data.kpis.total_orders)}
        />
      </div>

      <p className="flex items-center gap-2 text-sm text-zinc-500">
        <Info size={14} className="text-[#F15924]" />
        As informações correspondem ao{' '}
        <span className="font-semibold text-zinc-700">período e filtro selecionado</span>
      </p>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <HighlightCard
          icon={<UserRound size={16} className="text-[#F15924]" />}
          label="Garçom que mais vendeu"
          value={data.highlights.top_waiter}
        />
        <HighlightCard
          icon={<UtensilsCrossed size={16} className="text-[#F15924]" />}
          label="Produto que mais vendeu"
          value={data.highlights.top_product}
        />
        <HighlightCard
          icon={<Clock3 size={16} className="text-[#F15924]" />}
          label="Período de maior venda"
          value={data.highlights.peak_period}
        />
        <HighlightCard
          icon={<Clock3 size={16} className="text-[#F15924]" />}
          label="Período de menor venda"
          value={data.highlights.low_period}
        />
      </div>

      <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-wrap gap-2">
          {(
            [
              { id: 'revenue', label: 'Venda total' },
              { id: 'orders', label: 'Pedidos' },
              { id: 'ticket', label: 'Ticket médio' },
            ] as const
          ).map((metric) => (
            <button
              key={metric.id}
              type="button"
              onClick={() => setChartMetric(metric.id)}
              className={cn(
                'inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm transition-colors',
                chartMetric === metric.id
                  ? 'border-violet-500 bg-violet-50 text-violet-700'
                  : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
              )}
            >
              <span
                className={cn(
                  'inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border',
                  chartMetric === metric.id
                    ? 'border-violet-600'
                    : 'border-zinc-300'
                )}
              >
                {chartMetric === metric.id && (
                  <span className="h-2 w-2 rounded-full bg-violet-600" />
                )}
              </span>
              {metric.label}
            </button>
          ))}
        </div>

        <SalesBarChart points={data.chart} metric={chartMetric} />

        <div className="mt-3">
          <label className="relative inline-flex">
            <select
              value={granularity}
              onChange={(event) =>
                setGranularity(event.target.value as ChartGranularity)
              }
              className="h-9 cursor-pointer appearance-none rounded-md border border-zinc-200 bg-white py-1.5 pr-8 pl-3 text-sm text-zinc-700 outline-none"
            >
              <option value="daily">Diário</option>
              <option value="weekly">Semanal</option>
              <option value="monthly">Mensal</option>
            </select>
            <ChevronDown
              size={14}
              className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-zinc-400"
            />
          </label>
        </div>
      </section>

      <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-zinc-800">
              Desempenho de itens
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <ScopeButton
                active={itemScope === 'products'}
                label="Produtos"
                value={formatBrl(data.products_total)}
                onClick={() => {
                  setItemScope('products')
                  setItemPage(1)
                }}
              />
              <ScopeButton
                active={itemScope === 'optionals'}
                label="Opcionais"
                value={formatBrl(data.optionals_total)}
                onClick={() => {
                  setItemScope('optionals')
                  setItemPage(1)
                }}
              />
            </div>
          </div>
          <div className="relative">
            <Input
              value={itemSearch}
              onChange={(event) => {
                setItemSearch(event.target.value)
                setItemPage(1)
              }}
              placeholder={
                itemScope === 'optionals'
                  ? 'Buscar pelo nome do opcional...'
                  : 'Buscar pelo nome do produto...'
              }
              className="h-10 w-[280px] border-zinc-300 pr-9"
            />
            <Search
              size={14}
              className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-zinc-400"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-left text-zinc-600">
                <th className="px-3 py-3 font-medium">#Ranking</th>
                <th className="px-3 py-3 font-medium">
                  {itemScope === 'optionals' ? 'Opcional' : 'Produto'}
                </th>
                <th className="px-3 py-3 font-medium">
                  {itemScope === 'optionals' ? 'Grupo de opcionais' : 'Grupo'}
                </th>
                <SortableTh
                  label="Qtd. de itens"
                  tip="Quantidade de itens vendidos no período."
                  onClick={() => toggleItemSort('quantity')}
                />
                <SortableTh
                  label="Preço unitário"
                  onClick={() => toggleItemSort('unit_price')}
                />
                <SortableTh
                  label="Venda Total"
                  onClick={() => toggleItemSort('total_sales')}
                />
                <SortableTh
                  label="Participação de vendas"
                  onClick={() => toggleItemSort('share_pct')}
                />
              </tr>
            </thead>
            <tbody>
              {pagedItems.map((item, index) => {
                const rank = (itemPage - 1) * pageSize + index + 1
                return (
                  <tr key={item.id} className="border-b border-zinc-100">
                    <td className="px-3 py-3 text-zinc-700">{rank}º</td>
                    <td className="px-3 py-3 font-medium text-zinc-800">
                      {item.name}
                    </td>
                    <td className="px-3 py-3 text-zinc-500">{item.group}</td>
                    <td className="px-3 py-3">
                      <span className="inline-flex min-w-10 items-center justify-center rounded-md bg-zinc-100 px-2 py-1 text-zinc-700">
                        {item.quantity}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-zinc-700">
                      {formatBrl(item.unit_price)}
                    </td>
                    <td className="px-3 py-3 text-zinc-800">
                      {formatBrl(item.total_sales)}
                    </td>
                    <td className="px-3 py-3 text-zinc-700">
                      {formatPct(item.share_pct)}
                    </td>
                  </tr>
                )
              })}
              {pagedItems.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-3 py-10 text-center text-sm text-zinc-400"
                  >
                    Nenhum item encontrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={itemPage}
          totalPages={itemTotalPages}
          pageSize={pageSize}
          onPageChange={setItemPage}
          onPageSizeChange={(size) => {
            setPageSize(size)
            setItemPage(1)
          }}
        />
      </section>

      <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-zinc-800">
          Canais de venda
        </h2>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-zinc-600">
                <th className="px-3 py-3 text-left font-medium">Canal</th>
                <SortableTh
                  label="Qtd. de pedidos"
                  align="right"
                  onClick={() => toggleChannelSort('orders')}
                />
                <SortableTh
                  label="Venda total"
                  align="right"
                  onClick={() => toggleChannelSort('revenue')}
                />
                <SortableTh
                  label="Ticket médio"
                  align="right"
                  onClick={() => toggleChannelSort('average_ticket')}
                />
                <SortableTh
                  label="Participação %"
                  align="right"
                  onClick={() => toggleChannelSort('share_pct')}
                />
              </tr>
            </thead>
            <tbody>
              {channels.map((channel) => (
                <tr key={channel.id} className="border-b border-zinc-100">
                  <td className="px-3 py-3 text-zinc-800">
                    <span className="inline-flex items-center gap-1.5">
                      {channel.name}
                      {channel.info && (
                        <Tip content={channel.info}>
                          <CircleHelp size={13} className="text-zinc-400" />
                        </Tip>
                      )}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <span className="inline-flex min-w-10 items-center justify-center rounded-md bg-zinc-100 px-2 py-1 text-zinc-700">
                      {channel.orders}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right text-zinc-800">
                    {formatBrl(channel.revenue)}
                  </td>
                  <td className="px-3 py-3 text-right text-zinc-700">
                    {formatBrl(channel.average_ticket)}
                  </td>
                  <td className="px-3 py-3 text-right text-zinc-700">
                    {formatPct(channel.share_pct)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <HeatmapSection
        period={period}
        hours={data.heatmap_hours}
        cells={data.heatmap}
      />

      <MonthSalesSection
        label={data.month_label}
        year={data.month_year}
        month={data.month_month}
        revenue={data.month_revenue}
        orders={data.month_orders}
        days={data.month_days}
        metric={monthMetric}
        onMetricChange={setMonthMetric}
        onMonthChange={(delta) =>
          setMonthCursor(
            (current) =>
              new Date(current.getFullYear(), current.getMonth() + delta, 1)
          )
        }
      />
    </div>
  )
}

function KpiCard({
  icon,
  iconClass,
  label,
  tip,
  value,
}: {
  icon: ReactNode
  iconClass: string
  label: string
  tip: string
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
        <div className="min-w-0">
          <div className="flex items-center gap-1 text-sm text-zinc-500">
            <span>{label}</span>
            <Tip content={tip}>
              <CircleHelp size={13} className="text-zinc-400" />
            </Tip>
          </div>
          <p className="mt-1 text-xl font-semibold tracking-tight text-zinc-900">
            {value}
          </p>
        </div>
      </div>
    </div>
  )
}

function HighlightCard({
  icon,
  label,
  value,
}: {
  icon: ReactNode
  label: string
  value: string
}) {
  return (
    <div className="rounded-lg border border-sky-100 bg-sky-50/70 px-4 py-3">
      <div className="flex items-center gap-2 text-sm text-zinc-600">
        {icon}
        <span>{label}</span>
      </div>
      <p className="mt-1 truncate text-sm font-semibold text-zinc-800">{value}</p>
    </div>
  )
}

function ScopeButton({
  active,
  label,
  value,
  onClick,
}: {
  active: boolean
  label: string
  value: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'min-w-[150px] cursor-pointer rounded-md border px-4 py-2 text-left transition-colors',
        active
          ? 'border-violet-500 bg-violet-50'
          : 'border-zinc-200 bg-white hover:bg-zinc-50'
      )}
    >
      <p className="text-sm font-medium text-zinc-800">{label}</p>
      <p className="text-sm text-zinc-600">{value}</p>
    </button>
  )
}

function SortableTh({
  label,
  tip,
  align = 'left',
  onClick,
}: {
  label: string
  tip?: string
  align?: 'left' | 'right'
  onClick: () => void
}) {
  return (
    <th
      className={cn(
        'px-3 py-3 font-medium',
        align === 'right' ? 'text-right' : 'text-left'
      )}
    >
      <button
        type="button"
        onClick={onClick}
        className={cn(
          'inline-flex cursor-pointer items-center gap-1 hover:text-zinc-800',
          align === 'right' && 'ml-auto'
        )}
      >
        <span>{label}</span>
        {tip && (
          <Tip content={tip}>
            <Info size={12} className="text-zinc-400" />
          </Tip>
        )}
        <span className="text-[10px] leading-none text-zinc-400">
          ▲
          <br />
          ▼
        </span>
      </button>
    </th>
  )
}

function Tip({ content, children }: { content: string; children: ReactNode }) {
  return (
    <span className="group relative inline-flex">
      {children}
      <span className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 hidden w-52 -translate-x-1/2 rounded-md bg-zinc-800 px-2 py-1.5 text-center text-[11px] leading-snug text-white group-hover:block">
        {content}
      </span>
    </span>
  )
}

function SalesBarChart({
  points,
  metric,
}: {
  points: SalesAnalytics['chart']
  metric: ChartMetric
}) {
  const width = 960
  const height = 280
  const pad = { top: 16, right: 12, bottom: 36, left: 64 }
  const innerW = width - pad.left - pad.right
  const innerH = height - pad.top - pad.bottom
  const values = points.map((point) =>
    metric === 'revenue'
      ? point.revenue
      : metric === 'orders'
        ? point.orders
        : point.ticket
  )
  const max = Math.max(...values, 1)
  const niceMax = Math.ceil(max / 4) * 4 || 4
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => niceMax * ratio)
  const barGap = points.length > 20 ? 2 : 6
  const barWidth = Math.max(4, innerW / points.length - barGap)

  function formatTick(value: number) {
    if (metric === 'orders') return String(Math.round(value))
    if (value >= 1000) {
      const mil = value / 1000
      return `R$ ${mil.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil`
    }
    return formatBrl(value)
  }

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="min-w-[720px] w-full">
        {ticks.map((tick) => {
          const y = pad.top + innerH - (tick / niceMax) * innerH
          return (
            <g key={tick}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="#E5E7EB"
                strokeDasharray="4 4"
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-zinc-400 text-[11px]"
              >
                {formatTick(tick)}
              </text>
            </g>
          )
        })}

        {points.map((point, index) => {
          const value = values[index] ?? 0
          const h = (value / niceMax) * innerH
          const x = pad.left + index * (barWidth + barGap) + barGap / 2
          const y = pad.top + innerH - h
          return (
            <g key={point.key}>
              <line
                x1={x + barWidth / 2}
                x2={x + barWidth / 2}
                y1={pad.top}
                y2={pad.top + innerH}
                stroke="#F3F4F6"
                strokeDasharray="3 3"
              />
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={Math.max(0, h)}
                rx={2}
                className="fill-violet-500"
              >
                <title>
                  {point.label}:{' '}
                  {metric === 'orders' ? value : formatBrl(value)}
                </title>
              </rect>
              {(points.length <= 16 || index % Math.ceil(points.length / 12) === 0) && (
                <text
                  x={x + barWidth / 2}
                  y={height - 12}
                  textAnchor="middle"
                  className="fill-zinc-400 text-[10px]"
                >
                  {point.label}
                </text>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}

function HeatmapSection({
  period,
  hours,
  cells,
}: {
  period: SalesPeriodPreset
  hours: string[]
  cells: SalesAnalytics['heatmap']
}) {
  const activeDays = useMemo(() => {
    const days = new Set<number>()
    for (const cell of cells) {
      if (cell.orders !== null && cell.orders > 0) days.add(cell.day)
    }
    return Array.from(days).sort((a, b) => a - b)
  }, [cells])

  const visibleHours = useMemo(() => {
    if (activeDays.length === 0) return []
    const daySet = new Set(activeDays)
    return hours.filter((hour) =>
      cells.some(
        (cell) =>
          cell.hour === hour &&
          daySet.has(cell.day) &&
          cell.orders !== null &&
          cell.orders > 0
      )
    )
  }, [hours, cells, activeDays])

  const values = cells
    .map((cell) => cell.orders)
    .filter((value): value is number => value !== null && value > 0)
  const max = Math.max(...values, 1)

  const isSingleDay = activeDays.length === 1
  const tip =
    period === 'today' || period === 'yesterday' || isSingleDay
      ? 'Volume de pedidos por horário no dia analisado.'
      : 'Volume de pedidos por dia da semana e horário, no período selecionado.'

  function tone(orders: number | null) {
    if (orders === null || orders <= 0) {
      return { bg: 'bg-white', text: 'text-zinc-400', label: '-' }
    }
    const ratio = orders / max
    if (ratio >= 0.66) {
      return { bg: 'bg-[#E94B3C]', text: 'text-white', label: String(orders) }
    }
    if (ratio >= 0.33) {
      return { bg: 'bg-[#FF8A3C]', text: 'text-white', label: String(orders) }
    }
    return { bg: 'bg-[#FFF6EC]', text: 'text-[#252525]', label: String(orders) }
  }

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="mb-1 flex items-center gap-2">
        <h2 className="text-base font-semibold text-zinc-800">
          Horários com mais pedidos
        </h2>
        <Tip content={tip}>
          <Info size={14} className="text-zinc-400" />
        </Tip>
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-4 text-xs text-zinc-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#FFF6EC] ring-1 ring-[#FFD0B0]" />
          Poucos pedidos
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#FF8A3C]" />
          Volume moderado
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#E94B3C]" />
          Muitos pedidos
        </span>
      </div>

      {visibleHours.length === 0 || activeDays.length === 0 ? (
        <div className="rounded-md border border-dashed border-zinc-200 px-4 py-10 text-center text-sm text-zinc-400">
          Nenhum pedido no período selecionado.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className="px-3 py-2 text-left text-xs font-medium tracking-wide text-zinc-400">
                  HORA
                </th>
                {activeDays.map((day) => (
                  <th
                    key={day}
                    className="px-3 py-2 text-center text-xs font-medium tracking-wide text-zinc-400"
                  >
                    {WEEKDAYS[day]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleHours.map((hour) => (
                <tr key={hour} className="border-t border-zinc-100">
                  <td className="px-3 py-2 text-zinc-400">{hour}</td>
                  {activeDays.map((day) => {
                    const cell = cells.find(
                      (item) => item.hour === hour && item.day === day
                    )
                    const style = tone(cell?.orders ?? null)
                    return (
                      <td key={`${hour}-${day}`} className="px-1.5 py-1.5">
                        <div
                          className={cn(
                            'flex h-9 items-center justify-center rounded-md text-sm font-medium',
                            style.bg,
                            style.text
                          )}
                        >
                          {style.label}
                        </div>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function MonthSalesSection({
  label,
  year,
  month,
  revenue,
  orders,
  days,
  metric,
  onMetricChange,
  onMonthChange,
}: {
  label: string
  year: number
  month: number
  revenue: number
  orders: number
  days: Array<{ day: number; revenue: number; orders: number }>
  metric: 'revenue' | 'orders'
  onMetricChange: (metric: 'revenue' | 'orders') => void
  onMonthChange: (delta: number) => void
}) {
  const firstWeekday = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const revenueByDay = new Map(days.map((item) => [item.day, item.revenue]))
  const ordersByDay = new Map(days.map((item) => [item.day, item.orders ?? 0]))

  const values = days
    .map((item) => (metric === 'revenue' ? item.revenue : ordersByDay.get(item.day) ?? 0))
    .filter((value) => value > 0)
  const minValue = Math.min(...values)
  const maxValue = Math.max(...values)

  const cells: Array<{ day: number | null; value: number }> = []
  for (let i = 0; i < firstWeekday; i += 1) cells.push({ day: null, value: 0 })
  for (let day = 1; day <= daysInMonth; day += 1) {
    const value =
      metric === 'revenue'
        ? revenueByDay.get(day) ?? 0
        : ordersByDay.get(day) ?? 0
    cells.push({ day, value })
  }
  while (cells.length % 7 !== 0) cells.push({ day: null, value: 0 })

  const weeks: Array<typeof cells> = []
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7))
  }

  const weekdayTotals = Array.from({ length: 7 }, (_, weekday) =>
    weeks.reduce((sum, week) => sum + (week[weekday]?.value ?? 0), 0)
  )
  const monthTotal = weeks.reduce(
    (sum, week) => sum + week.reduce((weekSum, cell) => weekSum + cell.value, 0),
    0
  )

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-zinc-800">Vendas do mês</h2>
        <div className="inline-flex items-center gap-1 rounded-md border border-zinc-200 px-2 py-1.5 text-sm text-zinc-700">
          <button
            type="button"
            aria-label="Mês anterior"
            onClick={() => onMonthChange(-1)}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md hover:bg-zinc-100"
          >
            <ChevronLeft size={14} />
          </button>
          <span className="inline-flex items-center gap-1.5 px-1 capitalize">
            <CalendarDays size={14} className="text-zinc-400" />
            {label}
          </span>
          <button
            type="button"
            aria-label="Próximo mês"
            onClick={() => onMonthChange(1)}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md hover:bg-zinc-100"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      <div className="mb-3 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => onMetricChange('revenue')}
          className={cn(
            'min-w-[180px] cursor-pointer rounded-md border px-4 py-3 text-left',
            metric === 'revenue'
              ? 'border-violet-500 bg-violet-50'
              : 'border-zinc-200 bg-white'
          )}
        >
          <p className="text-sm text-zinc-500">Venda total</p>
          <p className="text-lg font-semibold text-zinc-900">
            {formatBrl(revenue)}
          </p>
        </button>
        <button
          type="button"
          onClick={() => onMetricChange('orders')}
          className={cn(
            'min-w-[180px] cursor-pointer rounded-md border px-4 py-3 text-left',
            metric === 'orders'
              ? 'border-violet-500 bg-violet-50'
              : 'border-zinc-200 bg-white'
          )}
        >
          <p className="text-sm text-zinc-500">Pedidos</p>
          <p className="text-lg font-semibold text-zinc-900">{orders}</p>
        </button>
      </div>

      <p className="mb-4 flex items-center gap-2 text-sm text-zinc-500">
        <Info size={14} className="text-[#F15924]" />
        As informações correspondem ao mês{' '}
        <span className="font-semibold text-zinc-700">{label}</span>
      </p>

      <div className="overflow-x-auto rounded-lg border border-zinc-200">
        <table className="min-w-full border-collapse text-sm">
          <thead>
            <tr className="bg-violet-100 text-violet-900">
              {WEEKDAYS_SHORT.map((day) => (
                <th key={day} className="px-3 py-2 text-center font-medium">
                  {day}
                </th>
              ))}
              <th className="px-3 py-2 text-center font-medium">Total semana</th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((week, weekIndex) => {
              const weekTotal = week.reduce((sum, cell) => sum + cell.value, 0)
              return (
                <tr key={weekIndex} className="border-t border-zinc-100">
                  {week.map((cell, dayIndex) => {
                    const isMin =
                      cell.day !== null &&
                      cell.value > 0 &&
                      cell.value === minValue
                    const isMax =
                      cell.day !== null &&
                      cell.value > 0 &&
                      cell.value === maxValue
                    return (
                      <td
                        key={`${weekIndex}-${dayIndex}`}
                        className="h-24 min-w-[110px] border-r border-zinc-100 px-2 py-2 align-top"
                      >
                        {cell.day !== null && (
                          <div className="flex h-full flex-col justify-between">
                            <span className="text-xs text-zinc-400">
                              {cell.day}
                            </span>
                            <div className="text-right">
                              {isMin && (
                                <span className="mb-1 inline-flex rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-medium text-rose-700">
                                  Menor venda
                                </span>
                              )}
                              {isMax && (
                                <span className="mb-1 inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                                  Maior venda
                                </span>
                              )}
                              <p className="text-sm text-zinc-700">
                                {metric === 'revenue'
                                  ? formatBrl(cell.value)
                                  : cell.value}
                              </p>
                            </div>
                          </div>
                        )}
                      </td>
                    )
                  })}
                  <td className="bg-zinc-50 px-3 py-2 text-right font-medium text-zinc-700">
                    {metric === 'revenue' ? formatBrl(weekTotal) : weekTotal}
                  </td>
                </tr>
              )
            })}
            <tr className="border-t border-zinc-200 bg-zinc-50">
              {weekdayTotals.map((total, index) => (
                <td
                  key={index}
                  className="px-3 py-3 text-right text-sm text-zinc-700"
                >
                  {index === 0 && (
                    <span className="float-left text-xs font-medium text-zinc-500">
                      Total dia
                    </span>
                  )}
                  {metric === 'revenue' ? formatBrl(total) : total}
                </td>
              ))}
              <td className="bg-violet-100 px-3 py-3 text-right">
                <p className="text-xs font-medium text-violet-700">Total mês</p>
                <p className="font-semibold text-violet-900">
                  {metric === 'revenue' ? formatBrl(monthTotal) : monthTotal}
                </p>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  )
}

function Pagination({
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
    const items: Array<number | '...'> = [1, 2, 3, 4, 5]
    if (page > 5 && page < totalPages - 1) {
      return [1, '...', page - 1, page, page + 1, '...', totalPages]
    }
    items.push('...', totalPages)
    return items
  }, [page, totalPages])

  return (
    <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ChevronLeft size={16} />
      </button>
      {pages.map((item, index) => {
        if (typeof item !== 'number') {
          return (
            <span key={`e-${index}`} className="px-1 text-zinc-400">
              ...
            </span>
          )
        }
        return (
          <button
            key={item}
            type="button"
            onClick={() => onPageChange(item)}
            className={cn(
              'inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-md px-2 text-sm',
              page === item
                ? 'border border-violet-500 text-violet-700'
                : 'text-zinc-600 hover:bg-zinc-100'
            )}
          >
            {item}
          </button>
        )
      })}
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ChevronRight size={16} />
      </button>
      <label className="relative ml-2 inline-flex">
        <select
          value={pageSize}
          onChange={(event) => onPageSizeChange(Number(event.target.value))}
          className="h-8 cursor-pointer appearance-none rounded-md border border-zinc-200 bg-white py-1 pr-7 pl-2 text-sm text-zinc-600 outline-none"
        >
          <option value={10}>10 / página</option>
          <option value={20}>20 / página</option>
          <option value={50}>50 / página</option>
        </select>
        <ChevronDown
          size={12}
          className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-zinc-400"
        />
      </label>
    </div>
  )
}
