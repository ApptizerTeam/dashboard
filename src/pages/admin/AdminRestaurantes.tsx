import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Check, Copy, Plus, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  createAdminRestaurant,
  listAdminRestaurants,
  RESTAURANT_STATUS_LABELS,
  type AdminRestaurantListItem,
  type RestaurantStatus,
} from '@/services/adminRestaurants'

const STATUS_OPTIONS: Array<{ id: '' | RestaurantStatus; label: string }> = [
  { id: '', label: 'Todos os status' },
  { id: 'onboarding', label: 'Onboarding' },
  { id: 'trial', label: 'Trial' },
  { id: 'active', label: 'Ativo' },
  { id: 'past_due', label: 'Inadimplente' },
  { id: 'suspended', label: 'Suspenso' },
  { id: 'churned', label: 'Cancelado' },
]

function formatDate(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function formatDateTime(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function statusTone(status: RestaurantStatus) {
  switch (status) {
    case 'active':
      return 'bg-[#FFF6EC] text-[#D03F32] ring-[#FFD0B0]'
    case 'trial':
      return 'bg-[#FFC757]/35 text-[#252525] ring-[#FFC757]'
    case 'onboarding':
      return 'bg-[#FFE8D4] text-[#D03F32] ring-[#FFB07A]'
    case 'past_due':
      return 'bg-[#FF8A3C]/20 text-[#A83228] ring-[#FF8A3C]'
    case 'suspended':
      return 'bg-[#E94B3C]/10 text-[#A83228] ring-[#E94B3C]/30'
    case 'churned':
      return 'bg-zinc-100 text-zinc-600 ring-zinc-200'
    default:
      return 'bg-zinc-100 text-zinc-600 ring-zinc-200'
  }
}

export default function AdminRestaurantes() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const statusFromUrl = searchParams.get('status')
  const initialStatus: '' | RestaurantStatus =
    statusFromUrl === 'onboarding' ||
    statusFromUrl === 'trial' ||
    statusFromUrl === 'active' ||
    statusFromUrl === 'past_due' ||
    statusFromUrl === 'suspended' ||
    statusFromUrl === 'churned'
      ? statusFromUrl
      : ''

  const [items, setItems] = useState<AdminRestaurantListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'' | RestaurantStatus>(initialStatus)
  const [createOpen, setCreateOpen] = useState(false)

  useEffect(() => {
    setStatus(initialStatus)
  }, [initialStatus])

  function updateStatus(next: '' | RestaurantStatus) {
    setStatus(next)
    if (!next) {
      setSearchParams({})
    } else {
      setSearchParams({ status: next })
    }
  }

  async function load() {
    setLoading(true)
    try {
      const restaurants = await listAdminRestaurants({ search, status })
      setItems(restaurants)
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'Não foi possível carregar os restaurantes.')
      )
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load()
    }, 250)
    return () => window.clearTimeout(timer)
  }, [search, status])

  const counts = useMemo(() => {
    return {
      total: items.length,
      pending: items.filter((item) => item.pending_invite).length,
    }
  }, [items])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            Restaurantes
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Base de clientes da plataforma · {counts.total} listados
            {counts.pending > 0 ? ` · ${counts.pending} com convite pendente` : ''}
          </p>
        </div>
        <Button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="gap-2 bg-[#E94B3C] text-white hover:bg-[#D03F32]"
        >
          <Plus size={16} />
          Novo restaurante
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search
            size={14}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-400"
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por nome, código ou e-mail..."
            className="h-10 pl-9"
          />
        </div>
        <select
          value={status}
          onChange={(event) =>
            updateStatus(event.target.value as '' | RestaurantStatus)
          }
          className="h-10 cursor-pointer rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-700 outline-none"
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option.id || 'all'} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-left text-zinc-500">
                <th className="px-4 py-3 font-medium">Restaurante</th>
                <th className="px-4 py-3 font-medium">Código</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Admin</th>
                <th className="px-4 py-3 font-medium">Criado em</th>
                <th className="px-4 py-3 font-medium">Última atividade</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-12 text-center text-zinc-400"
                  >
                    Carregando restaurantes...
                  </td>
                </tr>
              )}
              {!loading &&
                items.map((item) => (
                  <tr
                    key={item.id}
                    className="cursor-pointer border-b border-zinc-100 hover:bg-[#FFF6EC]"
                    onClick={() => navigate(`/admin/restaurantes/${item.id}`)}
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium text-zinc-900">{item.name}</div>
                      {item.pending_invite && (
                        <div className="mt-0.5 text-xs text-[#D03F32]">
                          Convite pendente
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-zinc-600">
                      {item.code ?? '—'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="px-4 py-3 text-zinc-700">
                      {item.admin_email ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-zinc-600">
                      {formatDate(item.created_at)}
                    </td>
                    <td className="px-4 py-3 text-zinc-600">
                      {formatDateTime(item.last_activity_at)}
                    </td>
                  </tr>
                ))}
              {!loading && items.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-12 text-center text-zinc-400"
                  >
                    Nenhum restaurante encontrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {createOpen && (
        <CreateRestaurantModal
          onClose={() => setCreateOpen(false)}
          onCreated={(id) => {
            setCreateOpen(false)
            void load()
            navigate(`/admin/restaurantes/${id}`)
          }}
        />
      )}
    </div>
  )
}

export function StatusBadge({ status }: { status: RestaurantStatus }) {
  return (
    <span
      className={cn(
        'inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        statusTone(status)
      )}
    >
      {RESTAURANT_STATUS_LABELS[status]}
    </span>
  )
}

function CreateRestaurantModal({
  onClose,
  onCreated,
}: {
  onClose: () => void
  onCreated: (id: string) => void
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [inviteLink, setInviteLink] = useState('')
  const [createdId, setCreatedId] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setLoading(true)
    try {
      const result = await createAdminRestaurant({ name, email })
      const link = `${window.location.origin}/convite/${result.invite_token}`
      setInviteLink(link)
      setCreatedId(result.restaurant.id)
      toast.success('Restaurante criado e convite gerado.')
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível criar o restaurante.'))
    } finally {
      setLoading(false)
    }
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(inviteLink)
    setCopied(true)
    toast.success('Link copiado.')
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/30"
        aria-label="Fechar"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md rounded-lg border border-zinc-200 bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-zinc-900">
              Novo restaurante
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Cria o tenant em onboarding e gera o convite do admin.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-zinc-500 hover:bg-[#FFF6EC] hover:text-[#E94B3C]"
          >
            <X size={16} />
          </button>
        </div>

        {!inviteLink ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="create-name">Nome do restaurante</Label>
              <Input
                id="create-name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Ex: Pizzaria Bella Napoli"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-email">E-mail do admin</Label>
              <Input
                id="create-email"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="cliente@restaurante.com"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancelar
              </Button>
              <Button type="submit" disabled={loading} className="bg-[#E94B3C] text-white hover:bg-[#D03F32]">
                {loading ? 'Criando...' : 'Criar e gerar convite'}
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="rounded-md border border-[#FFD0B0] bg-[#FFF6EC] px-3 py-2 text-sm text-[#252525]">
              Convite gerado. Envie o link para o cliente ativar o acesso.
            </div>
            <div className="break-all rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-700">
              {inviteLink}
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                className="gap-2"
                onClick={() => void handleCopy()}
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? 'Copiado' : 'Copiar link'}
              </Button>
              {createdId && (
                <Button type="button" className="bg-[#E94B3C] text-white hover:bg-[#D03F32]" onClick={() => onCreated(createdId)}>
                  Abrir ficha
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
