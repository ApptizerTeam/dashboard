import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Check, Copy, Mail, Search } from 'lucide-react'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import {
  INVITE_STATUS_LABELS,
  listAdminInvites,
  resendAdminInviteById,
  revokeAdminInviteById,
  type AdminInviteListItem,
} from '@/services/adminOnboarding'
import type { AdminInviteStatus } from '@/services/adminRestaurants'

const STATUS_FILTERS: Array<{ id: 'all' | AdminInviteStatus; label: string }> =
  [
    { id: 'all', label: 'Todos' },
    { id: 'pending', label: 'Pendentes' },
    { id: 'expired', label: 'Expirados' },
    { id: 'accepted', label: 'Aceitos' },
    { id: 'revoked', label: 'Revogados' },
  ]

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

function statusTone(status: AdminInviteStatus) {
  switch (status) {
    case 'pending':
      return 'bg-[#FFE8D4] text-[#D03F32] ring-[#FFB07A]'
    case 'expired':
      return 'bg-[#FF8A3C]/20 text-[#A83228] ring-[#FF8A3C]'
    case 'accepted':
      return 'bg-[#FFF6EC] text-[#D03F32] ring-[#FFD0B0]'
    case 'revoked':
      return 'bg-zinc-100 text-zinc-600 ring-zinc-200'
    default:
      return 'bg-zinc-100 text-zinc-600 ring-zinc-200'
  }
}

export default function AdminConvites() {
  const [searchParams, setSearchParams] = useSearchParams()
  const statusParam = searchParams.get('status')
  const initialStatus: 'all' | AdminInviteStatus =
    statusParam === 'pending' ||
    statusParam === 'expired' ||
    statusParam === 'accepted' ||
    statusParam === 'revoked'
      ? statusParam
      : 'all'

  const [items, setItems] = useState<AdminInviteListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | AdminInviteStatus>(initialStatus)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  useEffect(() => {
    setStatus(initialStatus)
  }, [initialStatus])

  function updateStatus(next: 'all' | AdminInviteStatus) {
    setStatus(next)
    if (next === 'all') {
      setSearchParams({})
    } else {
      setSearchParams({ status: next })
    }
  }

  async function load() {
    setLoading(true)
    try {
      const invites = await listAdminInvites({ search, status })
      setItems(invites)
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'Não foi possível carregar os convites.')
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
      pending: items.filter((item) => item.status === 'pending').length,
      expired: items.filter((item) => item.status === 'expired').length,
      accepted: items.filter((item) => item.status === 'accepted').length,
      revoked: items.filter((item) => item.status === 'revoked').length,
    }
  }, [items])

  async function handleCopy(item: AdminInviteListItem) {
    const link = item.token
      ? `${window.location.origin}/convite/${item.token}`
      : item.invite_link
    if (!link) {
      toast.error('Este convite não tem link ativo.')
      return
    }
    await navigator.clipboard.writeText(link)
    setCopiedId(item.id)
    toast.success('Link copiado.')
    window.setTimeout(() => setCopiedId(null), 2000)
  }

  async function handleResend(item: AdminInviteListItem) {
    setBusyId(item.id)
    try {
      const result = await resendAdminInviteById(item.id)
      const link = result.invite_token
        ? `${window.location.origin}/convite/${result.invite_token}`
        : result.invite_link
      if (link) {
        await navigator.clipboard.writeText(link)
        toast.success('Convite reenviado e link copiado.')
      } else {
        toast.success('Convite reenviado.')
      }
      await load()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível reenviar.'))
    } finally {
      setBusyId(null)
    }
  }

  async function handleRevoke(item: AdminInviteListItem) {
    if (!window.confirm(`Revogar convite de ${item.email}?`)) return
    setBusyId(item.id)
    try {
      await revokeAdminInviteById(item.id)
      toast.success('Convite revogado.')
      await load()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível revogar.'))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Convites
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Funil de ativação: pendente → aceito. Reenvie ou revogue daqui.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        {(
          [
            ['Pendentes', counts.pending],
            ['Expirados', counts.expired],
            ['Aceitos', counts.accepted],
            ['Revogados', counts.revoked],
          ] as const
        ).map(([label, value]) => (
          <div
            key={label}
            className="rounded-lg border border-zinc-200 bg-white px-4 py-3 shadow-sm"
          >
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">
              {label}
            </p>
            <p className="mt-1 text-2xl font-semibold text-zinc-900">{value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search
            size={15}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-400"
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar e-mail, loja ou código..."
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.id}
              type="button"
              onClick={() => updateStatus(filter.id)}
              className={cn(
                'cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                status === filter.id
                  ? 'bg-[#E94B3C] text-white'
                  : 'bg-zinc-100 text-zinc-600 hover:bg-[#FFF6EC]'
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm">
        {loading ? (
          <div className="px-6 py-16 text-center text-sm text-zinc-500">
            Carregando convites...
          </div>
        ) : items.length === 0 ? (
          <div className="px-6 py-16 text-center text-sm text-zinc-500">
            Nenhum convite encontrado com esses filtros.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-left text-zinc-500">
                  <th className="px-4 py-3 font-medium">E-mail</th>
                  <th className="px-4 py-3 font-medium">Loja</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Criado</th>
                  <th className="px-4 py-3 font-medium">Espera</th>
                  <th className="px-4 py-3 font-medium">Ações</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-b border-zinc-100">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 text-zinc-800">
                        <Mail size={14} className="shrink-0 text-zinc-400" />
                        <span>{item.email}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {item.restaurant_id ? (
                        <Link
                          to={`/admin/restaurantes/${item.restaurant_id}`}
                          className="font-medium text-zinc-800 hover:underline"
                        >
                          {item.restaurant_name ?? 'Loja'}
                          {item.restaurant_code && (
                            <span className="ml-1 font-mono text-xs text-zinc-400">
                              {item.restaurant_code}
                            </span>
                          )}
                        </Link>
                      ) : (
                        <span className="text-zinc-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
                          statusTone(item.status)
                        )}
                      >
                        {INVITE_STATUS_LABELS[item.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-zinc-600">
                      {formatDateTime(item.created_at)}
                    </td>
                    <td className="px-4 py-3 text-zinc-600">
                      {item.status === 'accepted'
                        ? '—'
                        : `${item.days_waiting}d`}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        {item.status === 'pending' && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="gap-1"
                            disabled={busyId === item.id}
                            onClick={() => void handleCopy(item)}
                          >
                            {copiedId === item.id ? (
                              <Check size={13} />
                            ) : (
                              <Copy size={13} />
                            )}
                            Link
                          </Button>
                        )}
                        {(item.status === 'pending' ||
                          item.status === 'expired' ||
                          item.status === 'revoked') &&
                          !item.used && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={busyId === item.id}
                              onClick={() => void handleResend(item)}
                            >
                              Reenviar
                            </Button>
                          )}
                        {item.status === 'pending' && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busyId === item.id}
                            onClick={() => void handleRevoke(item)}
                          >
                            Revogar
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
