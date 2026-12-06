import api from '@/services/api'

export type SalonTableBoardStatus =
  | 'free'
  | 'occupied'
  | 'calling_waiter'
  | 'closing_account'

export interface SalonTableBoardRow {
  table_number: string
  status: SalonTableBoardStatus
  open_orders: number
  open_total_cents: number
  pending_waiter_call_id: string | null
  pending_close_request_id: string | null
  device_online: boolean
  last_activity_at: string | null
}

export async function fetchSalonTablesBoard(): Promise<SalonTableBoardRow[]> {
  const { data } = await api.get<{ tables: SalonTableBoardRow[] }>(
    '/restaurants/me/salon/tables-board'
  )
  return data.tables
}
