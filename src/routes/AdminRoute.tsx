import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'

/**
 * Protege rotas exclusivas para superadmin.
 * Redireciona para /dashboard se o usuário não tiver a role correta.
 */
export function AdminRoute() {
  const { user, token, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <span className="text-muted-foreground text-sm">Carregando...</span>
      </div>
    )
  }

  if (!token) return <Navigate to="/login" replace />
  if (user?.role !== 'superadmin') return <Navigate to="/dashboard" replace />

  return <Outlet />
}
