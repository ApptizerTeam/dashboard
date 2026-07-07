import api from './api'

export interface LoginCredentials {
  email: string
  password: string
}

export interface User {
  id: string
  role: string
  restaurant_id: string | null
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
