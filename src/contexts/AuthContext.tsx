import { createContext, useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  login as loginService,
  logout as logoutService,
  acceptInvite as acceptInviteService,
  type LoginCredentials,
  type User,
} from '@/services/auth'
import {
  endImpersonation as endImpersonationService,
  getActiveImpersonation,
  startRestaurantImpersonation,
} from '@/services/adminImpersonation'
import {
  clearImpersonation,
  loadImpersonation,
  saveImpersonation,
  type ImpersonationState,
} from '@/lib/impersonation'

interface AuthContextValue {
  user: User | null
  token: string | null
  isLoading: boolean
  impersonation: ImpersonationState | null
  isEndingImpersonation: boolean
  login: (credentials: LoginCredentials) => Promise<User>
  logout: () => Promise<void>
  acceptInvite: (token: string, email: string, password: string) => Promise<User>
  startImpersonation: (restaurantId: string) => Promise<void>
  endImpersonation: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

function applyImpersonationToUser(
  baseUser: User,
  impersonation: ImpersonationState | null
): User {
  if (!impersonation) return baseUser
  return {
    ...baseUser,
    role: 'admin',
    restaurant_id: impersonation.restaurantId,
    acting_as_restaurant_id: impersonation.restaurantId,
    impersonation_session_id: impersonation.sessionId,
    impersonating: true,
    real_role: baseUser.real_role ?? baseUser.role,
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  const [baseUser, setBaseUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [impersonation, setImpersonation] = useState<ImpersonationState | null>(
    null
  )
  const [isLoading, setIsLoading] = useState(true)
  const [isEndingImpersonation, setIsEndingImpersonation] = useState(false)

  const user = baseUser
    ? applyImpersonationToUser(baseUser, impersonation)
    : null

  useEffect(() => {
    async function bootstrap() {
      const storedToken = localStorage.getItem('token')
      const storedUser = localStorage.getItem('user')
      const storedImpersonation = loadImpersonation()

      if (storedToken && storedUser) {
        try {
          const parsedUser = JSON.parse(storedUser) as User
          setToken(storedToken)
          setBaseUser(parsedUser)

          if (storedImpersonation && parsedUser.role === 'superadmin') {
            try {
              const active = await getActiveImpersonation()
              if (
                active &&
                active.id === storedImpersonation.sessionId &&
                active.restaurant_id === storedImpersonation.restaurantId
              ) {
                setImpersonation({
                  sessionId: active.id,
                  restaurantId: active.restaurant_id,
                  restaurantName: active.restaurant_name,
                  restaurantCode: active.restaurant_code,
                  startedAt: active.started_at,
                })
              } else {
                clearImpersonation()
              }
            } catch {
              clearImpersonation()
            }
          } else if (storedImpersonation) {
            clearImpersonation()
          }
        } catch {
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          clearImpersonation()
        }
      }

      setIsLoading(false)
    }

    void bootstrap()
  }, [])

  const persistSession = (nextToken: string, nextUser: User) => {
    localStorage.setItem('token', nextToken)
    localStorage.setItem('user', JSON.stringify(nextUser))
    setToken(nextToken)
    setBaseUser(nextUser)
  }

  const login = useCallback(async (credentials: LoginCredentials) => {
    const { token: nextToken, user: nextUser } = await loginService(credentials)
    const resolvedUser = { ...nextUser, email: nextUser.email ?? credentials.email }
    clearImpersonation()
    setImpersonation(null)
    persistSession(nextToken, resolvedUser)
    return applyImpersonationToUser(resolvedUser, null)
  }, [])

  const logout = useCallback(async () => {
    try {
      if (impersonation) {
        try {
          await endImpersonationService(impersonation.sessionId)
        } catch {
          // ignore end errors on logout
        }
      }
      await logoutService()
    } finally {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      clearImpersonation()
      setToken(null)
      setBaseUser(null)
      setImpersonation(null)
    }
  }, [impersonation])

  const acceptInvite = useCallback(
    async (inviteToken: string, email: string, password: string) => {
      const { token: nextToken, user: nextUser } = await acceptInviteService(
        inviteToken,
        email,
        password
      )
      const resolvedUser = { ...nextUser, email: nextUser.email ?? email }
      clearImpersonation()
      setImpersonation(null)
      persistSession(nextToken, resolvedUser)
      return applyImpersonationToUser(resolvedUser, null)
    },
    []
  )

  const startImpersonation = useCallback(
    async (restaurantId: string) => {
      if (baseUser?.role !== 'superadmin') {
        throw new Error('Apenas superadmin pode impersonar uma loja.')
      }

      const result = await startRestaurantImpersonation(restaurantId)
      const nextImpersonation: ImpersonationState = {
        sessionId: result.session.id,
        restaurantId: result.session.restaurant_id,
        restaurantName: result.session.restaurant_name,
        restaurantCode: result.session.restaurant_code,
        startedAt: result.session.started_at,
      }
      saveImpersonation(nextImpersonation)
      setImpersonation(nextImpersonation)
      navigate('/dashboard')
    },
    [baseUser?.role, navigate]
  )

  const endImpersonation = useCallback(async () => {
    if (!impersonation) return
    setIsEndingImpersonation(true)
    try {
      await endImpersonationService(impersonation.sessionId)
    } finally {
      clearImpersonation()
      setImpersonation(null)
      setIsEndingImpersonation(false)
      navigate(`/admin/restaurantes/${impersonation.restaurantId}`)
    }
  }, [impersonation, navigate])

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        impersonation,
        isEndingImpersonation,
        login,
        logout,
        acceptInvite,
        startImpersonation,
        endImpersonation,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
