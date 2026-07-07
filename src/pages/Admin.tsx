import { useAuth } from '@/hooks/useAuth'

/**
 * Painel superadmin — acessível apenas por usuários com role=superadmin.
 * Protegido pelo AdminRoute.
 * TODO: implementar gestão de restaurantes, usuários e configurações globais.
 */
export default function Admin() {
  const { user, logout } = useAuth()

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          <h1 className="text-lg font-semibold">Apptizer Admin</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">{user?.role}</span>
            <button
              onClick={logout}
              className="text-sm text-destructive hover:underline"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8">
        <p className="text-muted-foreground">
          {/* TODO: conteúdo do painel superadmin */}
          Painel de administração global.
        </p>
      </main>
    </div>
  )
}
