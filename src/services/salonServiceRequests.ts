import api from '@/services/api'

export type SalonServiceRequestType = 'call_waiter' | 'close_account'
export type SalonServiceRequestStatus =
  | 'pending'
  | 'acknowledged'
  | 'completed'
  | 'cancelled'

export interface SalonServiceRequest {
  id: string
  request_type: SalonServiceRequestType
  order_type: string
  table_number: string
  payment_method: string | null
  split_count: number | null
  notes: string | null
  status: SalonServiceRequestStatus
  created_at: string
  updated_at: string
}

export interface ListSalonServiceRequestsParams {
  request_type?: SalonServiceRequestType
  status?: SalonServiceRequestStatus
  from?: string
  to?: string
  limit?: number
}

export async function listSalonServiceRequests(
  params: ListSalonServiceRequestsParams = {}
): Promise<SalonServiceRequest[]> {
  const { data } = await api.get<{ requests: SalonServiceRequest[] }>(
    '/restaurants/me/salon/service-requests',
    { params }
  )
  return data.requests
}

export async function listSalonNotifications(): Promise<SalonServiceRequest[]> {
  const { data } = await api.get<{ requests: SalonServiceRequest[] }>(
    '/restaurants/me/salon/notifications'
  )
  return data.requests
}

export async function updateSalonServiceRequestStatus(
  id: string,
  status: Extract<
    SalonServiceRequestStatus,
    'acknowledged' | 'completed' | 'cancelled'
  >
): Promise<SalonServiceRequest> {
  const { data } = await api.patch<{ request: SalonServiceRequest }>(
    `/restaurants/me/salon/service-requests/${id}`,
    { status }
  )
  return data.request
}
