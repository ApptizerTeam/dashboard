import api from '@/services/api'

export type RestaurantStatus =
  | 'onboarding'
  | 'trial'
  | 'active'
  | 'past_due'
  | 'suspended'
  | 'churned'

export type AdminInviteStatus = 'pending' | 'expired' | 'accepted' | 'revoked'

export interface AdminRestaurantListItem {
  id: string
  name: string
  code: string | null
  status: RestaurantStatus
  created_at: string
  admin_email: string | null
  last_activity_at: string | null
  pending_invite: boolean
}

export interface AdminRestaurant {
  id: string
  name: string
  code: string | null
  cuisine: string | null
  description: string | null
  address: string | null
  status: RestaurantStatus
  trial_ends_at: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface AdminRestaurantMember {
  id: string
  name: string | null
  email: string
  role: 'admin' | 'gerente' | 'operador'
  is_active: boolean
  created_at: string
  last_sign_in_at: string | null
}

export interface AdminRestaurantInvite {
  id: string
  email: string
  role: 'admin' | 'gerente' | 'operador'
  status: AdminInviteStatus
  token: string | null
  invite_link: string | null
  created_at: string
  expires_at: string
  revoked_at: string | null
  used: boolean
}

export interface AdminRestaurantDetail {
  restaurant: AdminRestaurant
  admin_email: string | null
  last_activity_at: string | null
  members: AdminRestaurantMember[]
  invites: AdminRestaurantInvite[]
  current_invite: AdminRestaurantInvite | null
  onboarding?: {
    items: Array<{
      id: string
      label: string
      done: boolean
    }>
    completed_count: number
    total_count: number
    progress_pct: number
    is_complete: boolean
  } | null
}

export const RESTAURANT_STATUS_LABELS: Record<RestaurantStatus, string> = {
  onboarding: 'Onboarding',
  trial: 'Trial',
  active: 'Ativo',
  past_due: 'Inadimplente',
  suspended: 'Suspenso',
  churned: 'Cancelado',
}

export async function listAdminRestaurants(input?: {
  search?: string
  status?: RestaurantStatus | ''
}): Promise<AdminRestaurantListItem[]> {
  const { data } = await api.get<{ restaurants: AdminRestaurantListItem[] }>(
    '/admin/restaurants',
    {
      params: {
        search: input?.search?.trim() || undefined,
        status: input?.status || undefined,
      },
    }
  )
  return data.restaurants
}

export async function getAdminRestaurant(
  id: string
): Promise<AdminRestaurantDetail> {
  const { data } = await api.get<AdminRestaurantDetail>(
    `/admin/restaurants/${id}`
  )
  return data
}

export async function createAdminRestaurant(input: {
  name: string
  email: string
}): Promise<{
  restaurant: AdminRestaurant
  invite_token: string
  inviteLink: string
}> {
  const { data } = await api.post<{
    restaurant: AdminRestaurant
    invite_token: string
    inviteLink: string
  }>('/admin/restaurants', input)
  return data
}

export async function updateAdminRestaurant(
  id: string,
  input: {
    status?: RestaurantStatus
    notes?: string | null
    trial_ends_at?: string | null
  }
): Promise<AdminRestaurantDetail> {
  const { data } = await api.patch<AdminRestaurantDetail>(
    `/admin/restaurants/${id}`,
    input
  )
  return data
}

export async function resendAdminInvite(
  restaurantId: string,
  inviteId?: string
): Promise<
  AdminRestaurantDetail & {
    invite_link: string | null
    invite_token: string | null
  }
> {
  const { data } = await api.post<
    AdminRestaurantDetail & {
      invite_link: string | null
      invite_token: string | null
    }
  >(`/admin/restaurants/${restaurantId}/invites/resend`, {
    invite_id: inviteId,
  })
  return data
}

export async function revokeAdminInvite(
  restaurantId: string,
  inviteId: string
): Promise<AdminRestaurantDetail> {
  const { data } = await api.delete<AdminRestaurantDetail>(
    `/admin/restaurants/${restaurantId}/invites/${inviteId}`
  )
  return data
}
