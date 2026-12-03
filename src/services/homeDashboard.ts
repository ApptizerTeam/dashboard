import api from './api'
import { formatBrl } from './salesAnalytics'

export type HomePeriod = 'yesterday' | 'today' | 'fifteen_days' | 'month' | 'custom'

export interface HomeKpiMetric {
  value: number
  change_pct: number
}

export interface HomeChartPoint {
  index: number
  label: string
  revenue: number
  orders: number
}

/** @deprecated use HomeChartPoint — mantido para API antiga */
export interface HomeHourlyPoint {
  hour?: number
  index?: number
  label: string
  revenue: number
  orders: number
}

export interface HomeChannelItem {
  id: string
  name: string
  orders: number
  share_pct: number
}

export interface HomeAccumulatedPoint {
  day: number
  label: string
  cumulative: number
}

export interface HomeItemRow {
  name: string
  quantity: number
  revenue: number
}

export interface HomeReview {
  id: string
  customer_name: string | null
  nps_score: number | null
  feedback: string | null
  created_at: string
}

export interface HomeDashboard {
  period: HomePeriod
  comparison_label: string
  kpis: {
    revenue: HomeKpiMetric
    orders: HomeKpiMetric
    average_ticket: HomeKpiMetric
  }
  revenue_chart?: {
    granularity: 'hourly' | 'daily'
    points: HomeChartPoint[]
  }
  /** @deprecated prefer revenue_chart */
  hourly_chart: HomeHourlyPoint[]
  channels: {
    period_label: string
    items: HomeChannelItem[]
  }
  accumulated_revenue: {
    current_label: string
    previous_label: string
    current_month: HomeAccumulatedPoint[]
    previous_month: HomeAccumulatedPoint[]
  }
  item_performance: {
    period_label: string
    products: HomeItemRow[]
    optionals: HomeItemRow[]
  }
  satisfaction: {
    period_label: string
    survey_id?: string
    nps: {
      score: number
      change_pct: number
      responses: number
    } | null
    latest_reviews: HomeReview[]
  }
}

export async function fetchHomeDashboard(input: {
  period: HomePeriod
  from?: Date
  to?: Date
}): Promise<HomeDashboard> {
  const { data } = await api.get<{ dashboard: HomeDashboard }>(
    '/restaurants/me/analytics/home',
    {
      params: {
        period: input.period,
        from: input.period === 'custom' ? input.from?.toISOString() : undefined,
        to: input.period === 'custom' ? input.to?.toISOString() : undefined,
      },
    }
  )
  return data.dashboard
}

export { formatBrl }
