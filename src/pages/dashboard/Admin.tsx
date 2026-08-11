import { useState } from 'react'
import { Copy, Check, Link } from 'lucide-react'
import api from '@/services/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from '@/lib/toast'

interface CreateRestaurantResponse {
  invite_token: string
}

export default function Admin() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [inviteLink, setInviteLink] = useState('')
  const [copied, setCopied] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setInviteLink('')
    setIsLoading(true)

    try {
      const { data } = await api.post<CreateRestaurantResponse>('/admin/restaurants', {
        name,
        email,
      })
      const link = `${window.location.origin}/convite/${data.invite_token}`
      setInviteLink(link)
      setName('')
      setEmail('')
      toast.success('Convite gerado com sucesso.')
    } catch {
      toast.error('Erro ao gerar convite. Tente novamente.')
    } finally {
      setIsLoading(false)
    }
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(inviteLink)
    setCopied(true)
    toast.success('Link copiado.')
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="space-y-6 max-w-lg">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Gerenciar Acessos</h2>
        <p className="text-muted-foreground">
          Gere um convite para um novo restaurante.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Novo restaurante</CardTitle>
          <CardDescription>
            Informe os dados do restaurante para gerar o link de convite.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome do restaurante</Label>
              <Input
                id="name"
                required
                placeholder="Ex: Pizzaria Bella Napoli"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">E-mail do cliente</Label>
              <Input
                id="email"
                type="email"
                required
                placeholder="cliente@restaurante.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Gerando...' : 'Gerar convite'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {inviteLink && (
        <Card className="border-green-200 bg-green-50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base text-green-800">
              <Link size={16} />
              Convite gerado com sucesso
            </CardTitle>
            <CardDescription className="text-green-700">
              Envie o link abaixo para o cliente ativar o acesso.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-md border border-green-200 bg-white px-3 py-2 font-mono text-xs break-all text-green-900">
              {inviteLink}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopy}
              className="gap-2 border-green-300 text-green-800 hover:bg-green-100"
            >
              {copied ? (
                <>
                  <Check size={14} />
                  Copiado!
                </>
              ) : (
                <>
                  <Copy size={14} />
                  Copiar link
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
