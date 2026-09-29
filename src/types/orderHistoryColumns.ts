export type OrderHistoryColumnId =
  | 'code'
  | 'origin'
  | 'type'
  | 'comanda_number'
  | 'item_count'
  | 'created_at'
  | 'status'
  | 'total'

export interface OrderHistoryColumn {
  id: OrderHistoryColumnId
  label: string
  sortable?: boolean
  locked?: boolean
}

export const ORDER_HISTORY_COLUMNS: OrderHistoryColumn[] = [
  { id: 'code', label: '#Código', locked: true },
  { id: 'origin', label: 'Origem' },
  { id: 'type', label: 'Tipo' },
  { id: 'comanda_number', label: 'Nº Comanda' },
  { id: 'item_count', label: 'Qtd. de itens', sortable: true },
  { id: 'created_at', label: 'Criado em', sortable: true },
  { id: 'status', label: 'Status' },
  { id: 'total', label: 'Total do pedido', sortable: true },
]

const STORAGE_KEY = 'apptizer-order-history-columns'

export interface OrderHistoryColumnPrefs {
  order: OrderHistoryColumnId[]
  hidden: OrderHistoryColumnId[]
}

export const DEFAULT_ORDER_HISTORY_COLUMN_PREFS: OrderHistoryColumnPrefs = {
  order: ORDER_HISTORY_COLUMNS.map((column) => column.id),
  hidden: [],
}

export function loadOrderHistoryColumnPrefs(): OrderHistoryColumnPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_ORDER_HISTORY_COLUMN_PREFS }
    const parsed = JSON.parse(raw) as OrderHistoryColumnPrefs & {
      order?: Array<string>
      hidden?: Array<string>
    }
    const validIds = new Set(ORDER_HISTORY_COLUMNS.map((column) => column.id))
    const legacyMap: Record<string, OrderHistoryColumnId | null> = {
      table_number: 'comanda_number',
      payment_method: null,
      delivery_fee: null,
      coupon: null,
      customer_name: null,
      scheduled_at: null,
      subtotal: null,
    }
    const normalize = (id: string): OrderHistoryColumnId | null => {
      if (validIds.has(id as OrderHistoryColumnId)) return id as OrderHistoryColumnId
      return legacyMap[id] ?? null
    }
    return {
      order: (parsed.order ?? [])
        .map((id) => normalize(id))
        .filter((id): id is OrderHistoryColumnId => id !== null),
      hidden: (parsed.hidden ?? [])
        .map((id) => normalize(id))
        .filter((id): id is OrderHistoryColumnId => id !== null),
    }
  } catch {
    return { ...DEFAULT_ORDER_HISTORY_COLUMN_PREFS }
  }
}

export function saveOrderHistoryColumnPrefs(prefs: OrderHistoryColumnPrefs) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
}

export function visibleOrderHistoryColumns(prefs: OrderHistoryColumnPrefs) {
  const byId = new Map(ORDER_HISTORY_COLUMNS.map((column) => [column.id, column]))
  const hidden = new Set(prefs.hidden)
  const order =
    prefs.order.length > 0
      ? prefs.order
      : ORDER_HISTORY_COLUMNS.map((column) => column.id)

  const seen = new Set<OrderHistoryColumnId>()
  const columns: OrderHistoryColumn[] = []

  for (const id of order) {
    if (hidden.has(id) || seen.has(id)) continue
    const column = byId.get(id)
    if (column) {
      columns.push(column)
      seen.add(id)
    }
  }

  for (const column of ORDER_HISTORY_COLUMNS) {
    if (hidden.has(column.id) || seen.has(column.id)) continue
    columns.push(column)
  }

  return columns
}
