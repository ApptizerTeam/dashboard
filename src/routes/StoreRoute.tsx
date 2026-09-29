import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { getHomePath } from '@/lib/homePath'

/**
 * Rotas do dashboard da loja.
 * Superadmin é enviado ao console /admin (não usa shell da loja).
 */
export function StoreRoute() {
  const { user, token, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <span className="text-sm text-muted-foreground">Carregando...</span>
      </div>
    )
  }

  if (!token) return <Navigate to="/login" replace />
  if (user?.role === 'superadmin' && !user?.impersonating) {
    return <Navigate to={getHomePath(user)} replace />
  }
  if (!user?.restaurant_id) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}
