import api from '@/services/api'
import type {
  AdminInviteStatus,
  AdminRestaurantInvite,
  RestaurantStatus,
} from '@/services/adminRestaurants'

export type OnboardingStepId =
  | 'invite_accepted'
  | 'profile_filled'
  | 'hours_set'
  | 'has_product'
  | 'has_order'

export interface OnboardingChecklistItem {
  id: OnboardingStepId
  label: string
  done: boolean
}

export interface OnboardingChecklist {
  items: OnboardingChecklistItem[]
  completed_count: number
  total_count: number
  progress_pct: number
  is_complete: boolean
}

export interface AdminInviteListItem {
  id: string
  email: string
  role: 'admin' | 'gerente' | 'operador'
  status: AdminInviteStatus
  restaurant_id: string | null
  restaurant_name: string | null
  restaurant_code: string | null
  restaurant_status: RestaurantStatus | null
  token: string | null
  invite_link: string | null
  created_at: string
  expires_at: string
  revoked_at: string | null
  used: boolean
  days_waiting: number
}

export interface StuckOnboardingItem {
  restaurant_id: string
  restaurant_name: string
  restaurant_code: string | null
  restaurant_status: RestaurantStatus
  admin_email: string | null
  created_at: string
  checklist: OnboardingChecklist
  blocker: string
  pending_invite_id: string | null
  days_since_created: number
}

export interface AdminHomeAlert {
  id: string
  type:
    | 'no_activity'
    | 'incomplete_onboarding'
    | 'incomplete_menu'
    | 'no_active_survey'
    | 'no_survey_responses'
  restaurant_id: string
  restaurant_name: string
  restaurant_status: RestaurantStatus
  message: string
  days: number | null
}

export interface ProductHealthMetrics {
  eligible_stores: number
  menu: {
    with_minimum: number
    without_minimum: number
    pct: number
    criteria: string
  }
  orders: {
    threshold_days: number
    without_recent_order: number
    never_ordered: number
    with_recent_order: number
    pct_without_recent_order: number
  }
  surveys: {
    with_active: number
    without_active: number
    active_pct: number
    responses_last_30_days: number
    stores_with_responses: number
  }
  inactive_stores: Array<{
    restaurant_id: string
    restaurant_name: string
    restaurant_status: RestaurantStatus
    days_since_last_order: number | null
    message: string
  }>
}

export interface AdminHomeOverview {
  restaurant_counts: Record<RestaurantStatus, number> & { total: number }
  new_restaurants: {
    last_7_days: number
    last_30_days: number
  }
  invite_counts: {
    pending: number
    expired: number
    accepted: number
    revoked: number
    total: number
  }
  orders: {
    last_7_days: number
    last_30_days: number
  }
  invoice_counts: {
    upcoming: number
    overdue: number
    paid: number
  }
  revenue: {
    mrr_cents: number
    mrr_label: string
  }
  alerts: AdminHomeAlert[]
  alert_counts: {
    no_activity: number
    incomplete_onboarding: number
    incomplete_menu: number
    no_active_survey: number
    no_survey_responses: number
    total: number
  }
  product_health: ProductHealthMetrics
  stuck_onboardings: StuckOnboardingItem[]
  stuck_count: number
}

export const INVITE_STATUS_LABELS: Record<AdminInviteStatus, string> = {
  pending: 'Pendente',
  expired: 'Expirado',
  accepted: 'Aceito',
  revoked: 'Revogado',
}

export async function listAdminInvites(input?: {
  search?: string
  status?: AdminInviteStatus | 'all'
}): Promise<AdminInviteListItem[]> {
  const { data } = await api.get<{ invites: AdminInviteListItem[] }>(
    '/admin/invites',
    {
      params: {
        search: input?.search?.trim() || undefined,
        status: input?.status && input.status !== 'all' ? input.status : 'all',
      },
    }
  )
  return data.invites
}

export async function resendAdminInviteById(inviteId: string): Promise<{
  invite: AdminRestaurantInvite
  invite_token: string | null
  invite_link: string | null
}> {
  const { data } = await api.post<{
    invite: AdminRestaurantInvite
    invite_token: string | null
    invite_link: string | null
  }>(`/admin/invites/${inviteId}/resend`)
  return data
}

export async function revokeAdminInviteById(inviteId: string): Promise<void> {
  await api.delete(`/admin/invites/${inviteId}`)
}

export async function getAdminHomeOverview(): Promise<AdminHomeOverview> {
  const { data } = await api.get<AdminHomeOverview>('/admin/home')
  return data
}
