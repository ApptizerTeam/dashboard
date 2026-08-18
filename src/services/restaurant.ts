import api from './api'

export interface Restaurant {
  id: string
  name: string
  code: string | null
  cuisine: string | null
  description: string | null
  address: string | null
  show_only_neighborhood: boolean
  services: string[]
  business_age: string | null
  revenue_band: string | null
  staff_band: string | null
  pos_system: string | null
  created_at: string
  updated_at: string
}

export type UpdateRestaurantPayload = Partial<{
  name: string
  cuisine: string | null
  description: string | null
  address: string | null
  show_only_neighborhood: boolean
  services: string[]
  business_age: string | null
  revenue_band: string | null
  staff_band: string | null
  pos_system: string | null
}>

export async function getMyRestaurant(): Promise<Restaurant> {
  const { data } = await api.get<{ restaurant: Restaurant }>('/restaurants/me')
  return data.restaurant
}

export async function updateMyRestaurant(
  payload: UpdateRestaurantPayload
): Promise<Restaurant> {
  const { data } = await api.patch<{ restaurant: Restaurant }>(
    '/restaurants/me',
    payload
  )
  return data.restaurant
}

export interface RestaurantDayHours {
  weekday: number
  is_closed: boolean
  open_time: string
  close_time: string
}

export interface RestaurantHours {
  channel: string
  days: RestaurantDayHours[]
}

export async function getMyRestaurantHours(): Promise<RestaurantHours> {
  const { data } = await api.get<{ hours: RestaurantHours }>('/restaurants/me/hours')
  return data.hours
}

export async function updateMyRestaurantHours(payload: {
  days: RestaurantDayHours[]
  channel?: 'presencial'
}): Promise<RestaurantHours> {
  const { data } = await api.put<{ hours: RestaurantHours }>(
    '/restaurants/me/hours',
    { channel: 'presencial', ...payload }
  )
  return data.hours
}

export interface TeamMemberActions {
  change_role: boolean
  allowed_roles: Array<'admin' | 'gerente' | 'operador'>
  deactivate: boolean
  activate: boolean
  delete: boolean
  message: string | null
}

export interface TeamMember {
  id: string
  name: string
  email: string
  role: 'admin' | 'gerente' | 'operador'
  is_active: boolean
  actions: TeamMemberActions
}

export interface TeamListResult {
  members: TeamMember[]
  permissions: {
    invite: boolean
    invite_roles: Array<'admin' | 'gerente' | 'operador'>
  }
}

export interface TeamInvite {
  email: string
  name: string
  role: 'admin' | 'gerente' | 'operador'
  token: string
  invite_link: string
  expires_at: string
}

export async function getMyTeam(): Promise<TeamListResult> {
  const { data } = await api.get<TeamListResult>('/restaurants/me/team')
  return data
}

export async function updateMyTeamMember(
  userId: string,
  payload: { role?: TeamMember['role']; is_active?: boolean }
): Promise<TeamMember> {
  const { data } = await api.patch<{ member: TeamMember }>(
    `/restaurants/me/team/${userId}`,
    payload
  )
  return data.member
}

export async function deleteMyTeamMember(userId: string): Promise<void> {
  await api.delete(`/restaurants/me/team/${userId}`)
}

export async function inviteMyTeamMember(payload: {
  name: string
  email: string
  role: TeamMember['role']
}): Promise<TeamInvite> {
  const { data } = await api.post<{ invite: TeamInvite }>(
    '/restaurants/me/team/invites',
    payload
  )
  return data.invite
}
