import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search, Users, X } from 'lucide-react'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { STORE_ROLE_LABELS, type StoreRole } from '@/lib/roles'
import {
  addApptizerTeamMember,
  listPlatformUsers,
  updatePlatformUser,
  type PlatformUser,
} from '@/services/adminUsers'

type TabId = 'store' | 'team'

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

function roleLabel(role: string) {
  if (role === 'superadmin') return 'Superadmin'
  if (role in STORE_ROLE_LABELS) {
    return STORE_ROLE_LABELS[role as StoreRole]
  }
  return role
}

export default function AdminAcessos() {
  const [tab, setTab] = useState<TabId>('store')
  const [items, setItems] = useState<PlatformUser[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState<'all' | 'true' | 'false'>(
    'all'
  )
  const [roleFilter, setRoleFilter] = useState<'' | StoreRole>('')
  const [addOpen, setAddOpen] = useState(false)

  async function load() {
    setLoading(true)
    try {
      const users = await listPlatformUsers({
        scope: tab,
        search,
        is_active: activeFilter,
        role: tab === 'store' ? roleFilter : '',
      })
      setItems(users)
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'Não foi possível carregar os usuários.')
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
  }, [tab, search, activeFilter, roleFilter])

  const counts = useMemo(() => {
    return {
      total: items.length,
      active: items.filter((item) => item.is_active).length,
      inactive: items.filter((item) => !item.is_active).length,
    }
  }, [items])

  async function handleToggleActive(user: PlatformUser) {
    const next = !user.is_active
    const label = next ? 'ativar' : 'desativar'
    if (!window.confirm(`Confirma ${label} ${user.email || 'este usuário'}?`)) {
      return
    }
    setBusyId(user.id)
    try {
      await updatePlatformUser(user.id, { is_active: next })
      toast.success(next ? 'Usuário ativado.' : 'Usuário desativado.')
      await load()
    } catch (error) {
      toast.error(getApiErrorMessage(error, `Não foi possível ${label}.`))
    } finally {
      setBusyId(null)
    }
  }

  async function handleRoleChange(user: PlatformUser, role: StoreRole) {
    if (role === user.role) return
    setBusyId(user.id)
    try {
      await updatePlatformUser(user.id, { role })
      toast.success('Papel atualizado.')
      await load()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível alterar o papel.'))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            Acessos
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Controle quem entra nas lojas e na equipe Apptizer.
          </p>
        </div>
        {tab === 'team' && (
          <Button
            type="button"
            className="gap-2 bg-[#E94B3C] text-white hover:bg-[#D03F32]"
            onClick={() => setAddOpen(true)}
          >
            <Plus size={16} />
            Adicionar superadmin
          </Button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ['store', 'Usuários das lojas'],
            ['team', 'Equipe Apptizer'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setTab(id)
              setRoleFilter('')
              setSearch('')
            }}
            className={cn(
              'cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
              tab === id
                ? 'bg-[#E94B3C] text-white'
                : 'bg-zinc-100 text-zinc-600 hover:bg-[#FFF6EC]'
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-zinc-200 bg-white px-4 py-3 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">
            Total
          </p>
          <p className="mt-1 text-2xl font-semibold text-zinc-900">
            {counts.total}
          </p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white px-4 py-3 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">
            Ativos
          </p>
          <p className="mt-1 text-2xl font-semibold text-zinc-900">
            {counts.active}
          </p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white px-4 py-3 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">
            Inativos
          </p>
          <p className="mt-1 text-2xl font-semibold text-zinc-900">
            {counts.inactive}
          </p>
        </div>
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
            placeholder={
              tab === 'store'
                ? 'Buscar e-mail, loja ou código...'
                : 'Buscar e-mail...'
            }
            className="pl-9"
          />
        </div>
        <select
          value={activeFilter}
          onChange={(event) =>
            setActiveFilter(event.target.value as 'all' | 'true' | 'false')
          }
          className="h-10 cursor-pointer rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-700 outline-none"
        >
          <option value="all">Ativos e inativos</option>
          <option value="true">Somente ativos</option>
          <option value="false">Somente inativos</option>
        </select>
        {tab === 'store' && (
          <select
            value={roleFilter}
            onChange={(event) =>
              setRoleFilter(event.target.value as '' | StoreRole)
            }
            className="h-10 cursor-pointer rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-700 outline-none"
          >
            <option value="">Todos os papéis</option>
            <option value="admin">Administrador</option>
            <option value="gerente">Gerente</option>
            <option value="operador">Operador</option>
          </select>
        )}
      </div>

      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm">
        {loading ? (
          <div className="px-6 py-16 text-center text-sm text-zinc-500">
            Carregando usuários...
          </div>
        ) : items.length === 0 ? (
          <div className="px-6 py-16 text-center text-sm text-zinc-500">
            <Users className="mx-auto mb-2 text-zinc-300" size={28} />
            Nenhum usuário encontrado.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-left text-zinc-500">
                  <th className="px-4 py-3 font-medium">E-mail</th>
                  {tab === 'store' && (
                    <th className="px-4 py-3 font-medium">Loja</th>
                  )}
                  <th className="px-4 py-3 font-medium">Papel</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Último login</th>
                  <th className="px-4 py-3 font-medium">Ações</th>
                </tr>
              </thead>
              <tbody>
                {items.map((user) => (
                  <tr key={user.id} className="border-b border-zinc-100">
                    <td className="px-4 py-3 text-zinc-800">
                      {user.email || '—'}
                    </td>
                    {tab === 'store' && (
                      <td className="px-4 py-3">
                        {user.restaurant_id ? (
                          <Link
                            to={`/admin/restaurantes/${user.restaurant_id}`}
                            className="font-medium text-zinc-800 hover:underline"
                          >
                            {user.restaurant_name ?? 'Loja'}
                            {user.restaurant_code && (
                              <span className="ml-1 font-mono text-xs text-zinc-400">
                                {user.restaurant_code}
                              </span>
                            )}
                          </Link>
                        ) : (
                          <span className="text-zinc-400">—</span>
                        )}
                      </td>
                    )}
                    <td className="px-4 py-3">
                      {tab === 'store' &&
                      user.actions.change_role &&
                      user.actions.allowed_roles.length > 1 ? (
                        <select
                          value={user.role}
                          disabled={busyId === user.id}
                          onChange={(event) =>
                            void handleRoleChange(
                              user,
                              event.target.value as StoreRole
                            )
                          }
                          className="h-8 cursor-pointer rounded-md border border-zinc-200 bg-white px-2 text-sm text-zinc-700 outline-none disabled:opacity-50"
                        >
                          {user.actions.allowed_roles.map((role) => (
                            <option key={role} value={role}>
                              {STORE_ROLE_LABELS[role]}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div>
                          <span className="text-zinc-800">
                            {roleLabel(user.role)}
                          </span>
                          {user.actions.message && (
                            <p className="mt-0.5 text-xs text-[#D03F32]">
                              {user.actions.message}
                            </p>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
                          user.is_active
                            ? 'bg-[#FFF6EC] text-[#D03F32] ring-[#FFD0B0]'
                            : 'bg-zinc-100 text-zinc-600 ring-zinc-200'
                        )}
                      >
                        {user.is_active ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-zinc-600">
                      {formatDateTime(user.last_sign_in_at)}
                    </td>
                    <td className="px-4 py-3">
                      {(user.actions.activate || user.actions.deactivate) && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busyId === user.id}
                          onClick={() => void handleToggleActive(user)}
                        >
                          {user.is_active ? 'Desativar' : 'Ativar'}
                        </Button>
                      )}
                      {!user.actions.activate &&
                        !user.actions.deactivate &&
                        user.actions.message && (
                          <span className="text-xs text-zinc-400">—</span>
                        )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {addOpen && (
        <AddSuperadminModal
          onClose={() => setAddOpen(false)}
          onCreated={async () => {
            setAddOpen(false)
            await load()
          }}
        />
      )}
    </div>
  )
}

function AddSuperadminModal({
  onClose,
  onCreated,
}: {
  onClose: () => void
  onCreated: () => Promise<void>
}) {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    try {
      await addApptizerTeamMember(email.trim())
      toast.success('Superadmin adicionado.')
      await onCreated()
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'Não foi possível adicionar o superadmin.')
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-lg border border-zinc-200 bg-white shadow-lg">
        <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3">
          <h2 className="text-sm font-semibold text-zinc-900">
            Adicionar superadmin
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded p-1 text-zinc-400 hover:bg-[#FFF6EC] hover:text-[#E94B3C]"
          >
            <X size={16} />
          </button>
        </div>
        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4 p-4">
          <div className="space-y-2">
            <Label htmlFor="team-email">E-mail</Label>
            <Input
              id="team-email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="pessoa@apptizer.com"
            />
            <p className="text-xs text-zinc-500">
              Se a conta ainda não existir, criamos o usuário e o perfil de
              superadmin.
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={busy || !email.trim()} className="bg-[#E94B3C] text-white hover:bg-[#D03F32]">
              {busy ? 'Salvando...' : 'Adicionar'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
