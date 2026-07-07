import { useParams } from 'react-router-dom'

/**
 * Tela de onboarding onde o cliente define sua senha via link de convite.
 * Recebe o token de convite via parâmetro de rota: /convite/:token
 */
export default function Onboarding() {
  const { token } = useParams<{ token: string }>()

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold tracking-tight">Bem-vindo!</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Defina sua senha para ativar sua conta.
          </p>
        </div>

        {/* TODO: implementar formulário de definição de senha usando token={token} */}
        <p className="text-center text-xs text-muted-foreground">
          Token de convite: <code className="font-mono">{token}</code>
        </p>
      </div>
    </div>
  )
}
