export interface AnalyticsFilters {
  timeFrom: string
  timeTo: string
  categoryIds: string[]
  productIds: string[]
}

export const DEFAULT_ANALYTICS_FILTERS: AnalyticsFilters = {
  timeFrom: '00:00',
  timeTo: '23:59',
  categoryIds: [],
  productIds: [],
}

export function filtersEqual(a: AnalyticsFilters, b: AnalyticsFilters) {
  return JSON.stringify(a) === JSON.stringify(b)
}

export function filtersToParams(filters: AnalyticsFilters) {
  const params: Record<string, string | boolean | undefined> = {}

  if (filters.timeFrom !== '00:00') params.time_from = filters.timeFrom
  if (filters.timeTo !== '23:59') params.time_to = filters.timeTo

  if (filters.categoryIds.length > 0) {
    params.category_ids = filters.categoryIds.join(',')
  }
  if (filters.productIds.length > 0) {
    params.product_ids = filters.productIds.join(',')
  }

  return params
}
