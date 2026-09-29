import { Navigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { getHomePath } from '@/lib/homePath'

/** `/` → home correta conforme o papel do usuário. */
export function RootRedirect() {
  const { user, token, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <span className="text-sm text-muted-foreground">Carregando...</span>
      </div>
    )
  }

  if (!token) return <Navigate to="/login" replace />
  return <Navigate to={getHomePath(user)} replace />
}
