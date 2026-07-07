import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'

/**
 * Protege rotas que exigem qualquer usuário autenticado.
 * Redireciona para /login se não houver token no contexto.
 */
export function PrivateRoute() {
  const { token, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <span className="text-muted-foreground text-sm">Carregando...</span>
      </div>
    )
  }

  return token ? <Outlet /> : <Navigate to="/login" replace />
}
