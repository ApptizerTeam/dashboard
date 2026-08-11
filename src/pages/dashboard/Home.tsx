import { useAuth } from '@/hooks/useAuth'
import { getDisplayName, formatDateLongPt } from '@/lib/user'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CheckCircle2 } from 'lucide-react'

export default function Home() {
  const { user } = useAuth()
  const firstName = getDisplayName(user)

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-zinc-400">{formatDateLongPt()}</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-zinc-900">
          Boas vindas, {firstName}
        </h2>
      </div>

      <Card className="max-w-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <CheckCircle2 size={18} className="text-green-500" />
            Sistema funcionando
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          A conexão com a API está configurada e o dashboard está operacional.
        </CardContent>
      </Card>
    </div>
  )
}
