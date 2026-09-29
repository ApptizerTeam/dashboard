import api from './api'

export interface LoginCredentials {
  email: string
  password: string
}

export interface User {
  id: string
  role: 'superadmin' | 'admin' | 'gerente' | 'operador'
  restaurant_id: string | null
  email?: string
  name?: string
  real_role?: 'superadmin' | 'admin' | 'gerente' | 'operador'
  acting_as_restaurant_id?: string | null
  impersonation_session_id?: string | null
  impersonating?: boolean
}

export interface LoginResponse {
  token: string
  user: User
}

export async function login(credentials: LoginCredentials): Promise<LoginResponse> {
  const { data } = await api.post<LoginResponse>('/auth/login', credentials)
  return data
}

export async function logout(): Promise<void> {
  await api.post('/auth/logout')
}

export async function acceptInvite(
  token: string,
  email: string,
  password: string
): Promise<LoginResponse> {
  const { data } = await api.post<LoginResponse>('/auth/accept-invite', {
    token,
    email,
    password,
  })
  return data
}
