import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background">
      <h1 className="text-6xl font-bold text-muted-foreground">404</h1>
      <p className="text-lg text-muted-foreground">Página não encontrada.</p>
      <Link
        to="/dashboard"
        className="text-sm text-primary underline-offset-4 hover:underline"
      >
        Voltar ao dashboard
      </Link>
    </div>
  )
}
