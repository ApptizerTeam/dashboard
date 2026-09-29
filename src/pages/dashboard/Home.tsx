import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronRight,
  ExternalLink,
  Smile,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { useAuth } from '@/hooks/useAuth'
import { getDisplayName, formatDateLongPt } from '@/lib/user'
import { defaultDateRange } from '@/components/DateRangePicker'
import { PeriodFilterBar } from '@/components/PeriodFilterBar'
import {
  fetchHomeDashboard,
  formatBrl,
  type HomeDashboard,
  type HomePeriod,
} from '@/services/homeDashboard'

const PERIODS: Array<{ id: HomePeriod; label: string; custom?: boolean }> = [
  { id: 'yesterday', label: 'Ontem' },
  { id: 'today', label: 'Hoje' },
  { id: 'fifteen_days', label: '15 dias' },
  { id: 'month', label: 'Este mês' },
  { id: 'custom', label: 'Personalizar', custom: true },
]

export default function Home() {
  const { user } = useAuth()
  const firstName = getDisplayName(user)
  const initialRange = useMemo(() => defaultDateRange(), [])
  const [period, setPeriod] = useState<HomePeriod>('yesterday')
  const [customFrom, setCustomFrom] = useState(initialRange.from)
  const [customTo, setCustomTo] = useState(initialRange.to)
  const [customPickerKey, setCustomPickerKey] = useState(0)
  const [itemScope, setItemScope] = useState<'products' | 'optionals'>('products')
  const [data, setData] = useState<HomeDashboard | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)
    fetchHomeDashboard({
      period,
      from: period === 'custom' ? customFrom : undefined,
      to: period === 'custom' ? customTo : undefined,
    })
      .then((result) => {
        if (active) setData(result)
      })
      .catch((error) => {
        if (!active) return
        toast.error(getApiErrorMessage(error, 'Não foi possível carregar o início.'))
        setData(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [period, customFrom, customTo])

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <Header firstName={firstName} />
        <div className="rounded-lg border border-zinc-200 bg-white px-6 py-16 text-center text-sm text-zinc-500">
          {loading ? 'Carregando visão geral...' : 'Não foi possível carregar o início.'}
        </div>
      </div>
    )
  }

  const items =
    itemScope === 'products'
      ? data.item_performance.products
      : data.item_performance.optionals

  const periodLabel =
    period === 'custom'
      ? `${formatShortDate(customFrom)} a ${formatShortDate(customTo)}`
      : (PERIODS.find((item) => item.id === period)?.label ?? '')

  return (
    <div className="space-y-5">
      <Header firstName={firstName} />

      <div className="grid gap-5 xl:grid-cols-3">
        <section className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div>
              <h2 className="text-base font-semibold text-zinc-800">Visão Geral</h2>
              <p className="text-xs text-zinc-500">{periodLabel}</p>
            </div>
            <PeriodFilterBar
              periods={PERIODS}
              value={period}
              onChange={setPeriod}
              customFrom={customFrom}
              customTo={customTo}
              customPickerKey={customPickerKey}
              onCustomRangeChange={(range) => {
                setCustomFrom(range.from)
                setCustomTo(range.to)
              }}
              onCustomOpen={() => setCustomPickerKey((value) => value + 1)}
            />
          </div>

          <div className="grid divide-y divide-zinc-100 border-y border-zinc-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <KpiCell
              label="Faturamento"
              value={formatBrl(data.kpis.revenue.value)}
              change={data.kpis.revenue.change_pct}
              comparison={data.comparison_label}
            />
            <KpiCell
              label="Pedidos"
              value={String(data.kpis.orders.value)}
              change={data.kpis.orders.change_pct}
              comparison={data.comparison_label}
            />
            <KpiCell
              label="Ticket médio"
              value={formatBrl(data.kpis.average_ticket.value)}
              change={data.kpis.average_ticket.change_pct}
              comparison={data.comparison_label}
            />
          </div>

          <div className="p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-medium text-zinc-700">
                Faturamento por hora
              </h3>
              <Link
                to="/dashboard/analises"
                className="inline-flex items-center gap-1 text-sm font-medium text-violet-700 hover:text-violet-800"
              >
                Ver relatórios
                <ChevronRight size={14} />
              </Link>
            </div>
            <HourlyLineChart points={data.hourly_chart} />
          </div>
        </section>

        <div className="space-y-5">
          <ChannelsCard channels={data.channels} />
          <AccumulatedRevenueCard data={data.accumulated_revenue} />
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-zinc-800">
              Desempenho de itens
            </h2>
            <span className="rounded-md border border-zinc-200 px-3 py-1.5 text-sm text-zinc-600">
              {data.item_performance.period_label}
            </span>
          </div>

          <div className="mb-4 flex gap-2">
            <ScopeTab
              active={itemScope === 'products'}
              label="Produtos"
              onClick={() => setItemScope('products')}
            />
            <ScopeTab
              active={itemScope === 'optionals'}
              label="Opcionais"
              onClick={() => setItemScope('optionals')}
            />
          </div>

          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-left text-zinc-500">
                <th className="px-2 py-2 font-medium">
                  {itemScope === 'products' ? 'Produtos' : 'Opcionais'}
                </th>
                <th className="px-2 py-2 text-right font-medium">Valor</th>
                <th className="px-2 py-2 text-right font-medium">Quant.</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.name} className="border-b border-zinc-100">
                  <td className="px-2 py-3 font-medium text-zinc-800">{item.name}</td>
                  <td className="px-2 py-3 text-right text-zinc-700">
                    {formatBrl(item.revenue)}
                  </td>
                  <td className="px-2 py-3 text-right text-zinc-700">{item.quantity}</td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-2 py-8 text-center text-zinc-400">
                    Nenhum item no período.
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="mt-4 flex justify-end">
            <Link
              to="/dashboard/analises"
              className="inline-flex items-center gap-1 text-sm font-medium text-violet-700 hover:text-violet-800"
            >
              Ver relatórios
              <ChevronRight size={14} />
            </Link>
          </div>
        </section>

        <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-zinc-800">
              Satisfação do cliente
            </h2>
            <span className="rounded-md border border-zinc-200 px-3 py-1.5 text-sm text-zinc-600">
              {data.satisfaction.period_label}
            </span>
          </div>

          {data.satisfaction.nps ? (
            <div className="mb-5 flex items-end gap-3">
              <div>
                <p className="text-sm text-zinc-500">NPS</p>
                <p className="text-4xl font-bold text-zinc-900">
                  {data.satisfaction.nps.score}
                </p>
              </div>
              <ChangeBadge
                value={data.satisfaction.nps.change_pct}
                comparison="vs 30 dias anteriores"
              />
            </div>
          ) : (
            <p className="mb-5 text-sm text-zinc-500">
              Nenhuma pesquisa ativa ou sem respostas no período.
            </p>
          )}

          <p className="mb-3 text-sm font-medium text-zinc-700">Últimas avaliações</p>
          <div className="space-y-3">
            {data.satisfaction.latest_reviews.map((review) => (
              <div
                key={review.id}
                className="flex items-start justify-between gap-3 border-b border-zinc-100 pb-3 last:border-0"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-zinc-800">
                    {review.customer_name ?? 'Nome não informado'}
                  </p>
                  <p className="mt-1 line-clamp-2 text-sm text-zinc-500">
                    {review.feedback ?? 'Sem comentário'}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {review.nps_score !== null && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-sm font-semibold text-emerald-700">
                      <Smile size={14} />
                      {review.nps_score}
                    </span>
                  )}
                  <Link
                    to={
                      data.satisfaction.survey_id
                        ? `/dashboard/pesquisa-satisfacao?survey=${data.satisfaction.survey_id}`
                        : '/dashboard/pesquisa-satisfacao'
                    }
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-violet-200 text-violet-700 hover:bg-violet-50"
                    aria-label="Ver resposta"
                  >
                    <ExternalLink size={14} />
                  </Link>
                </div>
              </div>
            ))}
            {data.satisfaction.latest_reviews.length === 0 && (
              <p className="py-6 text-center text-sm text-zinc-400">
                Nenhuma avaliação recente.
              </p>
            )}
          </div>

          <div className="mt-4 flex justify-end">
            <Link
              to="/dashboard/pesquisa-satisfacao"
              className="inline-flex items-center gap-1 text-sm font-medium text-violet-700 hover:text-violet-800"
            >
              Ver relatórios
              <ChevronRight size={14} />
            </Link>
          </div>
        </section>
      </div>
    </div>
  )
}

function Header({ firstName }: { firstName: string }) {
  return (
    <div>
      <p className="text-sm text-zinc-400">{formatDateLongPt()}</p>
      <h2 className="mt-1 text-2xl font-bold tracking-tight text-zinc-900">
        Boas vindas, {firstName}
      </h2>
    </div>
  )
}

function formatShortDate(date: Date) {
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
}

function KpiCell({
  label,
  value,
  change,
  comparison,
}: {
  label: string
  value: string
  change: number
  comparison: string
}) {
  return (
    <div className="px-4 py-3.5">
      <p className="text-sm text-zinc-500">{label}</p>
      <p className="mt-0.5 text-2xl font-bold tracking-tight text-zinc-900">
        {value}
      </p>
      <ChangeBadge value={change} comparison={comparison} className="mt-1" />
    </div>
  )
}

function ChangeBadge({
  value,
  comparison,
  className,
}: {
  value: number
  comparison: string
  className?: string
}) {
  const positive = value >= 0
  const Icon = positive ? ArrowUpRight : ArrowDownRight
  return (
    <div className={cn('inline-flex items-center gap-1 text-sm', className)}>
      <Icon
        size={14}
        className={positive ? 'text-emerald-600' : 'text-rose-600'}
      />
      <span className={positive ? 'text-emerald-600' : 'text-rose-600'}>
        {Math.abs(value).toLocaleString('pt-BR', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}
        %
      </span>
      <span className="text-zinc-400">{comparison}</span>
    </div>
  )
}

function ScopeTab({
  active,
  label,
  onClick,
}: {
  active: boolean
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'cursor-pointer rounded-md border px-4 py-2 text-sm font-medium transition-colors',
        active
          ? 'border-violet-500 bg-violet-50 text-violet-700'
          : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
      )}
    >
      {label}
    </button>
  )
}

function HourlyLineChart({
  points,
}: {
  points: HomeDashboard['hourly_chart']
}) {
  const width = 720
  const height = 260
  const pad = { top: 16, right: 16, bottom: 28, left: 56 }
  const innerW = width - pad.left - pad.right
  const innerH = height - pad.top - pad.bottom
  const values = points.map((point) => point.revenue)
  const max = Math.max(...values, 1)
  const niceMax = Math.ceil(max / 4) * 4 || 4

  const coords = points.map((point, index) => {
    const x = pad.left + (index / Math.max(points.length - 1, 1)) * innerW
    const y = pad.top + innerH - (point.revenue / niceMax) * innerH
    return { x, y, point }
  })

  const linePath = coords
    .map((coord, index) => `${index === 0 ? 'M' : 'L'} ${coord.x} ${coord.y}`)
    .join(' ')

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="min-w-full w-full">
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const tick = niceMax * ratio
          const y = pad.top + innerH - ratio * innerH
          return (
            <g key={ratio}>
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
                {tick >= 1000
                  ? `R$ ${(tick / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil`
                  : formatBrl(tick)}
              </text>
            </g>
          )
        })}

        <path
          d={linePath}
          fill="none"
          stroke="#F15924"
          strokeWidth={2.5}
          strokeLinejoin="round"
        />

        {coords.map(({ x, y, point }) => (
          <g key={point.hour}>
            <circle cx={x} cy={y} r={4} fill="#F15924" />
            <title>
              {point.label}: {formatBrl(point.revenue)} ({point.orders} pedidos)
            </title>
            {point.hour % 2 === 0 && (
              <text
                x={x}
                y={height - 8}
                textAnchor="middle"
                className="fill-zinc-400 text-[10px]"
              >
                {point.label}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  )
}

function ChannelsCard({
  channels,
}: {
  channels: HomeDashboard['channels']
}) {
  const items = channels.items
  const total = items.reduce((sum, item) => sum + item.orders, 0)
  const colors = ['#F15924', '#FF8A3C', '#FFC757', '#E94B3C']
  let cursor = 0
  const segments = items.map((item, index) => {
    const start = cursor
    const sweep = total > 0 ? (item.orders / total) * 360 : 0
    cursor += sweep
    return { ...item, start, sweep, color: colors[index % colors.length] }
  })

  function arcPath(cx: number, cy: number, r: number, start: number, end: number) {
    const startRad = ((start - 90) * Math.PI) / 180
    const endRad = ((end - 90) * Math.PI) / 180
    const x1 = cx + r * Math.cos(startRad)
    const y1 = cy + r * Math.sin(startRad)
    const x2 = cx + r * Math.cos(endRad)
    const y2 = cy + r * Math.sin(endRad)
    const large = end - start > 180 ? 1 : 0
    return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`
  }

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-zinc-800">Canais de venda</h2>
        <span className="rounded-md border border-zinc-200 px-3 py-1.5 text-sm text-zinc-600">
          {channels.period_label}
        </span>
      </div>

      <div className="flex items-center gap-4">
        <svg viewBox="0 0 120 120" className="h-28 w-28 shrink-0">
          {total === 0 ? (
            <circle cx="60" cy="60" r="44" fill="#F4F4F5" />
          ) : (
            segments.map((segment) => (
              <path
                key={segment.id}
                d={arcPath(60, 60, 48, segment.start, segment.start + segment.sweep)}
                fill={segment.color}
              />
            ))
          )}
          <circle cx="60" cy="60" r="28" fill="white" />
        </svg>

        <ul className="min-w-0 flex-1 space-y-2 text-sm">
          {items.map((item, index) => (
            <li key={item.id} className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-zinc-700">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: colors[index % colors.length] }}
                />
                {item.name}
              </span>
              <span className="font-medium text-zinc-800">
                {item.share_pct.toLocaleString('pt-BR', {
                  maximumFractionDigits: 0,
                })}
                %
              </span>
            </li>
          ))}
          {items.length === 0 && (
            <li className="text-zinc-400">Nenhum pedido no período.</li>
          )}
        </ul>
      </div>

      <p className="mt-4 rounded-md bg-[#FFF6EC] px-3 py-2 text-xs leading-relaxed text-[#252525]">
        No Apptizer, os pedidos são registrados pelo tablet da mesa/comanda.
      </p>
    </section>
  )
}

function AccumulatedRevenueCard({
  data,
}: {
  data: HomeDashboard['accumulated_revenue']
}) {
  const width = 360
  const height = 180
  const pad = { top: 12, right: 12, bottom: 24, left: 44 }
  const innerW = width - pad.left - pad.right
  const innerH = height - pad.top - pad.bottom

  const allValues = [
    ...data.current_month.map((point) => point.cumulative),
    ...data.previous_month.map((point) => point.cumulative),
  ]
  const max = Math.max(...allValues, 1)

  function buildPath(points: typeof data.current_month) {
    return points
      .map((point, index) => {
        const x =
          pad.left + ((point.day - 1) / Math.max(points.length - 1, 1)) * innerW
        const y = pad.top + innerH - (point.cumulative / max) * innerH
        return `${index === 0 ? 'M' : 'L'} ${x} ${y}`
      })
      .join(' ')
  }

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-zinc-800">
          Faturamento acumulado
        </h2>
        <span className="rounded-md border border-zinc-200 px-3 py-1.5 text-sm text-zinc-600">
          Mês a mês
        </span>
      </div>

      <div className="mb-3 flex flex-wrap gap-4 text-xs text-zinc-600">
        <span className="inline-flex items-center gap-2">
          <span className="h-0.5 w-5 bg-[#FF8A3C]" />
          {data.previous_label}
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-0.5 w-5 bg-[#F15924]" />
          {data.current_label}
        </span>
      </div>

      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="min-w-full w-full">
          <path
            d={buildPath(data.previous_month)}
            fill="none"
            stroke="#FF8A3C"
            strokeWidth={2}
          />
          <path
            d={buildPath(data.current_month)}
            fill="none"
            stroke="#F15924"
            strokeWidth={2}
          />
          {[1, 10, 20, 31].map((day) => {
            const x = pad.left + ((day - 1) / 30) * innerW
            return (
              <text
                key={day}
                x={x}
                y={height - 6}
                textAnchor="middle"
                className="fill-zinc-400 text-[9px]"
              >
                {String(day).padStart(2, '0')}
              </text>
            )
          })}
        </svg>
      </div>
    </section>
  )
}
