import api from '@/services/api'
import type { StoreRole, UserRole } from '@/lib/roles'

export interface PlatformUserActions {
  change_role: boolean
  allowed_roles: StoreRole[]
  deactivate: boolean
  activate: boolean
  message: string | null
}

export interface PlatformUser {
  id: string
  email: string
  role: UserRole
  is_active: boolean
  restaurant_id: string | null
  restaurant_name: string | null
  restaurant_code: string | null
  created_at: string
  last_sign_in_at: string | null
  email_confirmed_at: string | null
  actions: PlatformUserActions
}

export async function listPlatformUsers(input?: {
  scope?: 'store' | 'team' | 'all'
  search?: string
  role?: UserRole | ''
  is_active?: 'true' | 'false' | 'all'
  restaurant_id?: string
}): Promise<PlatformUser[]> {
  const { data } = await api.get<{ users: PlatformUser[] }>('/admin/users', {
    params: {
      scope: input?.scope ?? 'store',
      search: input?.search?.trim() || undefined,
      role: input?.role || undefined,
      is_active: input?.is_active && input.is_active !== 'all' ? input.is_active : 'all',
      restaurant_id: input?.restaurant_id || undefined,
    },
  })
  return data.users
}

export async function updatePlatformUser(
  id: string,
  input: {
    role?: UserRole
    is_active?: boolean
    email?: string
  }
): Promise<PlatformUser> {
  const { data } = await api.patch<{ user: PlatformUser }>(
    `/admin/users/${id}`,
    input
  )
  return data.user
}

export async function addApptizerTeamMember(email: string): Promise<PlatformUser> {
  const { data } = await api.post<{ user: PlatformUser }>('/admin/team', {
    email,
  })
  return data.user
}
