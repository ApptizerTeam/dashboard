import { createContext, useEffect, useState, useCallback } from 'react'
import {
  login as loginService,
  logout as logoutService,
  acceptInvite as acceptInviteService,
  type LoginCredentials,
  type User,
} from '@/services/auth'

interface AuthContextValue {
  user: User | null
  token: string | null
  isLoading: boolean
  login: (credentials: LoginCredentials) => Promise<void>
  logout: () => Promise<void>
  acceptInvite: (token: string, email: string, password: string) => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const storedToken = localStorage.getItem('token')
    const storedUser = localStorage.getItem('user')

    if (storedToken && storedUser) {
      try {
        setToken(storedToken)
        setUser(JSON.parse(storedUser) as User)
      } catch {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
      }
    }

    setIsLoading(false)
  }, [])

  const persistSession = (token: string, user: User) => {
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(user))
    setToken(token)
    setUser(user)
  }

  const login = useCallback(async (credentials: LoginCredentials) => {
    const { token, user } = await loginService(credentials)
    // Garante que o email fica disponível no contexto mesmo que a API não retorne
    persistSession(token, { ...user, email: user.email ?? credentials.email })
  }, [])

  const logout = useCallback(async () => {
    try {
      await logoutService()
    } finally {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      setToken(null)
      setUser(null)
    }
  }, [])

  const acceptInvite = useCallback(
    async (inviteToken: string, email: string, password: string) => {
      const { token, user } = await acceptInviteService(inviteToken, email, password)
      persistSession(token, { ...user, email: user.email ?? email })
    },
    []
  )

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, logout, acceptInvite }}>
      {children}
    </AuthContext.Provider>
  )
}
