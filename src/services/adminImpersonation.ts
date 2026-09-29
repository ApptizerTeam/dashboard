import api from '@/services/api'

export interface ImpersonationSession {
  id: string
  actor_id: string
  actor_email: string | null
  restaurant_id: string
  restaurant_name: string
  restaurant_code: string | null
  started_at: string
  ended_at: string | null
  end_reason: string | null
}

export interface ImpersonationStartResponse {
  session: ImpersonationSession
  user: {
    id: string
    role: 'admin'
    restaurant_id: string
    acting_as_restaurant_id: string
    impersonation_session_id: string
    impersonating: true
    real_role: 'superadmin'
  }
}

export async function startRestaurantImpersonation(
  restaurantId: string
): Promise<ImpersonationStartResponse> {
  const { data } = await api.post<ImpersonationStartResponse>(
    `/admin/restaurants/${restaurantId}/impersonate`
  )
  return data
}

export async function endImpersonation(sessionId: string): Promise<void> {
  await api.post('/admin/impersonate/end', { session_id: sessionId })
}

export async function getActiveImpersonation(): Promise<ImpersonationSession | null> {
  const { data } = await api.get<{ session: ImpersonationSession | null }>(
    '/admin/impersonate/active'
  )
  return data.session
}

export async function listImpersonationAudit(input?: {
  restaurant_id?: string
}): Promise<ImpersonationSession[]> {
  const { data } = await api.get<{ items: ImpersonationSession[] }>(
    '/admin/impersonate/audit',
    {
      params: {
        restaurant_id: input?.restaurant_id,
      },
    }
  )
  return data.items
}
