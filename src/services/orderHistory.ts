import api from './api'
import {
  filtersToParams,
  type AnalyticsFilters,
} from '@/types/analyticsFilters'

export type OrderHistoryPeriod = 'yesterday' | 'today' | 'month' | 'custom'

export type OrderHistorySortKey =
  | 'created_at'
  | 'item_count'
  | 'total'

export interface OrderHistoryKpis {
  total_orders: number
  revenue: number
  average_ticket: number
}

export interface OrderHistoryRow {
  id: string
  code: string
  origin: string
  type: string
  comanda_number: string
  item_count: number
  created_at: string
  created_at_label: string
  status: string
  total: number
}

export interface OrderHistoryResult {
  kpis: OrderHistoryKpis
  orders: OrderHistoryRow[]
  pagination: {
    page: number
    page_size: number
    total_items: number
    total_pages: number
  }
}

export async function fetchOrderHistory(input: {
  period: OrderHistoryPeriod
  from?: Date
  to?: Date
  timeFrom?: string
  timeTo?: string
  filters?: AnalyticsFilters
  search?: string
  page?: number
  pageSize?: number
  sortBy?: OrderHistorySortKey
  sortDir?: 'asc' | 'desc'
}): Promise<OrderHistoryResult> {
  const { data } = await api.get<{ history: OrderHistoryResult }>(
    '/restaurants/me/analytics/orders',
    {
      params: {
        period: input.period,
        from: input.period === 'custom' ? input.from?.toISOString() : undefined,
        to: input.period === 'custom' ? input.to?.toISOString() : undefined,
        time_from: input.timeFrom,
        time_to: input.timeTo,
        search: input.search?.trim() || undefined,
        page: input.page ?? 1,
        page_size: input.pageSize ?? 10,
        sort_by: input.sortBy ?? 'created_at',
        sort_dir: input.sortDir ?? 'desc',
        ...(input.filters ? filtersToParams(input.filters) : {}),
      },
    }
  )
  return data.history
}

export async function fetchAllOrderHistory(input: {
  period: OrderHistoryPeriod
  from?: Date
  to?: Date
  timeFrom?: string
  timeTo?: string
  filters?: AnalyticsFilters
  search?: string
  sortBy?: OrderHistorySortKey
  sortDir?: 'asc' | 'desc'
}): Promise<OrderHistoryRow[]> {
  const first = await fetchOrderHistory({ ...input, page: 1, pageSize: 100 })
  const rows = [...first.orders]
  for (let page = 2; page <= first.pagination.total_pages; page += 1) {
    const next = await fetchOrderHistory({ ...input, page, pageSize: 100 })
    rows.push(...next.orders)
  }
  return rows
}
