import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { getHomePath } from '@/lib/homePath'

/**
 * Protege o console `/admin/*` — exclusivo para superadmin.
 */
export function AdminRoute() {
  const { user, token, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <span className="text-sm text-muted-foreground">Carregando...</span>
      </div>
    )
  }

  if (!token) return <Navigate to="/login" replace />
  if (user?.impersonating) {
    return <Navigate to="/dashboard" replace />
  }
  if (user?.role !== 'superadmin') {
    return <Navigate to={getHomePath(user)} replace />
  }

  return <Outlet />
}
