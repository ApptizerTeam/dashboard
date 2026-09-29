import api from './api'
import {
  filtersToParams,
  type AnalyticsFilters,
} from '@/types/analyticsFilters'

export type SalesPeriodPreset = 'yesterday' | 'today' | 'month' | 'custom'
export type ChartMetric = 'revenue' | 'orders' | 'ticket'
export type ChartGranularity = 'daily' | 'weekly' | 'monthly'
export type ItemScope = 'products' | 'optionals'

export interface SalesKpis {
  revenue: number
  average_ticket: number
  total_orders: number
}

export interface SalesHighlights {
  top_waiter: string
  top_product: string
  peak_period: string
  low_period: string
}

export interface ChartPoint {
  key: string
  label: string
  revenue: number
  orders: number
  ticket: number
}

export interface ItemPerformanceRow {
  id: string
  name: string
  group: string
  quantity: number
  unit_price: number
  total_sales: number
  share_pct: number
}

export interface ChannelRow {
  id: string
  name: string
  info?: string
  orders: number
  revenue: number
  average_ticket: number
  share_pct: number
}

export interface HeatmapCell {
  hour: string
  day: number
  orders: number | null
}

export interface MonthDaySale {
  day: number
  revenue: number
  orders: number
}

export interface SalesAnalytics {
  kpis: SalesKpis
  highlights: SalesHighlights
  chart: ChartPoint[]
  products_total: number
  optionals_total: number
  products: ItemPerformanceRow[]
  optionals: ItemPerformanceRow[]
  channels: ChannelRow[]
  heatmap_hours: string[]
  heatmap: HeatmapCell[]
  month_label: string
  month_year: number
  month_month: number
  month_revenue: number
  month_orders: number
  month_days: MonthDaySale[]
}

export function formatBrl(value: number) {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
}

export function formatPct(value: number) {
  return `${value.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}%`
}

export async function fetchSalesAnalytics(input: {
  period: SalesPeriodPreset
  from?: Date
  to?: Date
  chartGranularity?: ChartGranularity
  monthCursor?: Date
  filters?: AnalyticsFilters
}): Promise<SalesAnalytics> {
  const { data } = await api.get<{ analytics: SalesAnalytics }>(
    '/restaurants/me/analytics/sales',
    {
      params: {
        period: input.period,
        from: input.period === 'custom' ? input.from?.toISOString() : undefined,
        to: input.period === 'custom' ? input.to?.toISOString() : undefined,
        chart_granularity: input.chartGranularity ?? 'daily',
        month_year: input.monthCursor?.getFullYear(),
        month_month: input.monthCursor
          ? input.monthCursor.getMonth() + 1
          : undefined,
        ...(input.filters ? filtersToParams(input.filters) : {}),
      },
    }
  )
  return data.analytics
}
