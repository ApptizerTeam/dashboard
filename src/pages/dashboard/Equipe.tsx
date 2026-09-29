import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'
import { createPortal } from 'react-dom'
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Search,
  User,
  X,
  Lock,
  Copy,
  Check,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Tooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { STORE_ROLE_LABELS, STORE_ROLE_PROFILES, type StoreRole } from '@/lib/roles'
import {
  deleteMyTeamMember,
  getMyTeam,
  inviteMyTeamMember,
  updateMyTeamMember,
  type TeamMember as ApiTeamMember,
  type TeamMemberActions,
} from '@/services/restaurant'

type MemberStatus = 'Ativo' | 'Inativo'

interface TeamMember {
  id: string
  name: string
  email: string
  role: StoreRole
  status: MemberStatus
  actions: TeamMemberActions
}

function fromApi(member: ApiTeamMember): TeamMember {
  return {
    id: member.id,
    name: member.name,
    email: member.email,
    role: member.role,
    status: member.is_active ? 'Ativo' : 'Inativo',
    actions: member.actions,
  }
}

function hasTeamActions(actions: TeamMemberActions): boolean {
  return actions.change_role || actions.deactivate || actions.activate || actions.delete
}

type MenuState = { memberId: string; top: number; right: number } | null

export default function Equipe() {
  const [members, setMembers] = useState<TeamMember[]>([])
  const [canInvite, setCanInvite] = useState(false)
  const [inviteRoles, setInviteRoles] = useState<StoreRole[]>([])
  const [inviteOpen, setInviteOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [menu, setMenu] = useState<MenuState>(null)
  const [permissionMember, setPermissionMember] = useState<TeamMember | null>(null)
  const [saving, setSaving] = useState(false)
  const [confirmAction, setConfirmAction] = useState<{
    type: 'deactivate' | 'delete'
    member: TeamMember
  } | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      try {
        const team = await getMyTeam()
        if (!cancelled) {
          setMembers(team.members.map(fromApi))
          setCanInvite(team.permissions.invite)
          setInviteRoles(team.permissions.invite_roles ?? [])
        }
      } catch {
        if (!cancelled) toast.error('Não foi possível carregar a equipe.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return members
    return members.filter(
      (member) =>
        member.name.toLowerCase().includes(q) ||
        member.email.toLowerCase().includes(q) ||
        member.role.toLowerCase().includes(q) ||
        STORE_ROLE_LABELS[member.role].toLowerCase().includes(q)
    )
  }, [members, query])

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage))
  const currentPage = Math.min(page, totalPages)
  const pageItems = filtered.slice((currentPage - 1) * perPage, currentPage * perPage)

  function openMenu(event: ReactMouseEvent<HTMLButtonElement>, memberId: string) {
    const rect = event.currentTarget.getBoundingClientRect()
    setMenu({
      memberId,
      top: rect.bottom + 4,
      right: window.innerWidth - rect.right,
    })
  }

  function closeMenu() {
    setMenu(null)
  }

  function handleChangePermissions(member: TeamMember) {
    closeMenu()
    setPermissionMember(member)
  }

  function handleDeactivate(member: TeamMember) {
    closeMenu()
    setConfirmAction({ type: 'deactivate', member })
  }

  function handleDelete(member: TeamMember) {
    closeMenu()
    setConfirmAction({ type: 'delete', member })
  }

  async function savePermission(role: StoreRole) {
    if (!permissionMember) return
    setSaving(true)
    try {
      const updated = await updateMyTeamMember(permissionMember.id, { role })
      setMembers((prev) =>
        prev.map((member) => (member.id === updated.id ? fromApi(updated) : member))
      )
      setPermissionMember(null)
      toast.success('Permissão atualizada.')
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível atualizar a permissão.'))
    } finally {
      setSaving(false)
    }
  }

  async function confirmDestructive() {
    if (!confirmAction) return
    const { type, member } = confirmAction
    setSaving(true)
    try {
      if (type === 'deactivate') {
        const updated = await updateMyTeamMember(member.id, {
          is_active: member.status !== 'Ativo',
        })
        setMembers((prev) =>
          prev.map((item) => (item.id === updated.id ? fromApi(updated) : item))
        )
        toast.success(member.status === 'Ativo' ? 'Pessoa desativada.' : 'Pessoa reativada.')
      } else {
        await deleteMyTeamMember(member.id)
        setMembers((prev) => prev.filter((item) => item.id !== member.id))
        toast.success('Pessoa excluída.')
      }
      setConfirmAction(null)
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          type === 'delete'
            ? 'Não foi possível excluir esta pessoa.'
            : 'Não foi possível atualizar o status.'
        )
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-white px-6 py-16 text-center text-sm text-zinc-500">
        Carregando equipe...
      </div>
    )
  }

  return (
    <div className="space-y-4 rounded-lg border border-zinc-200 bg-white p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
          />
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setPage(1)
            }}
            placeholder="Buscar"
            className="h-10 border-zinc-200 bg-white pl-9"
          />
        </div>
        <Button
          type="button"
          disabled={!canInvite || inviteRoles.length === 0}
          onClick={() => setInviteOpen(true)}
          className="h-10 cursor-pointer bg-[#E94B3C] px-4 text-white hover:bg-[#D03F32]"
        >
          Convidar pessoa
        </Button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left">
          <thead>
            <tr className="border-b border-zinc-200 text-sm text-zinc-500">
              <th className="pb-3 pr-4 font-medium">Nome</th>
              <th className="pb-3 pr-4 font-medium">Perfil</th>
              <th className="pb-3 pr-4 font-medium">Status</th>
              <th className="pb-3 font-medium">
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {pageItems.map((member) => (
              <tr key={member.id} className="border-b border-zinc-100 last:border-b-0">
                <td className="py-4 pr-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-200">
                      <User size={16} className="text-zinc-500" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm text-zinc-800">{member.name}</p>
                      <p className="truncate text-sm text-zinc-400">{member.email}</p>
                    </div>
                  </div>
                </td>
                <td className="py-4 pr-4 text-sm text-zinc-700">
                  {STORE_ROLE_LABELS[member.role]}
                </td>
                <td className="py-4 pr-4">
                  <StatusBadge status={member.status} />
                </td>
                <td className="py-4 text-right">
                  {hasTeamActions(member.actions) && (
                    <button
                      type="button"
                      onClick={(event) => openMenu(event, member.id)}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-zinc-200 text-zinc-500 transition-colors hover:bg-zinc-50"
                      aria-label={`Ações de ${member.name}`}
                      aria-expanded={menu?.memberId === member.id}
                    >
                      <MoreVertical size={16} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {pageItems.length === 0 && (
              <tr>
                <td colSpan={4} className="py-10 text-center text-sm text-zinc-400">
                  Nenhum membro encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-zinc-200 text-zinc-500 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Página anterior"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-md border border-[#E94B3C] px-2 text-sm font-medium text-[#E94B3C]">
          {currentPage}
        </span>
        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-zinc-200 text-zinc-500 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Próxima página"
        >
          <ChevronRight size={16} />
        </button>
        <div className="relative ml-1">
          <select
            value={perPage}
            onChange={(e) => {
              setPerPage(Number(e.target.value))
              setPage(1)
            }}
            className="h-8 cursor-pointer appearance-none rounded-md border border-zinc-200 bg-white py-1 pl-2 pr-7 text-sm text-zinc-600 outline-none"
          >
            <option value={10}>10 / página</option>
            <option value={25}>25 / página</option>
            <option value={50}>50 / página</option>
          </select>
          <ChevronDown
            size={12}
            className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400"
          />
        </div>
      </div>

      {menu && (
        <MemberActionsMenu
          top={menu.top}
          right={menu.right}
          member={members.find((item) => item.id === menu.memberId)}
          onClose={closeMenu}
          onChangePermissions={handleChangePermissions}
          onDeactivate={handleDeactivate}
          onDelete={handleDelete}
        />
      )}

      {permissionMember && (
        <PermissionModal
          member={permissionMember}
          onClose={() => setPermissionMember(null)}
          onSave={savePermission}
          saving={saving}
        />
      )}

      {inviteOpen && (
        <InviteModal
          allowedRoles={inviteRoles}
          saving={saving}
          onClose={() => setInviteOpen(false)}
          onSubmit={async (payload) => {
            setSaving(true)
            try {
              const invite = await inviteMyTeamMember(payload)
              return `${window.location.origin}/convite/${invite.token}`
            } catch (error) {
              toast.error(getApiErrorMessage(error, 'Não foi possível criar o convite.'))
              return null
            } finally {
              setSaving(false)
            }
          }}
        />
      )}

      {confirmAction && (
        <ConfirmModal
          title={
            confirmAction.type === 'delete'
              ? 'Excluir pessoa'
              : confirmAction.member.status === 'Ativo'
                ? 'Desativar pessoa'
                : 'Reativar pessoa'
          }
          description={
            confirmAction.type === 'delete'
              ? `${confirmAction.member.name} será removida da equipe. Esta ação não pode ser desfeita.`
              : confirmAction.member.status === 'Ativo'
                ? `${confirmAction.member.name} ficará sem acesso ao painel até ser reativada.`
                : `${confirmAction.member.name} voltará a ter acesso ao painel.`
          }
          confirmLabel={
            confirmAction.type === 'delete'
              ? 'Excluir'
              : confirmAction.member.status === 'Ativo'
                ? 'Desativar'
                : 'Reativar'
          }
          destructive={confirmAction.type === 'delete'}
          onCancel={() => setConfirmAction(null)}
          onConfirm={confirmDestructive}
          confirmDisabled={saving}
        />
      )}
    </div>
  )
}

function StatusBadge({ status }: { status: MemberStatus }) {
  return (
    <span
      className={cn(
        'inline-flex rounded px-2.5 py-0.5 text-xs font-medium text-white',
        status === 'Ativo' ? 'bg-teal-500' : 'bg-zinc-400'
      )}
    >
      {status}
    </span>
  )
}

function MemberActionsMenu({
  top,
  right,
  member,
  onClose,
  onChangePermissions,
  onDeactivate,
  onDelete,
}: {
  top: number
  right: number
  member?: TeamMember
  onClose: () => void
  onChangePermissions: (member: TeamMember) => void
  onDeactivate: (member: TeamMember) => void
  onDelete: (member: TeamMember) => void
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) onClose()
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [onClose])

  if (!member) return null

  const { actions } = member
  const canToggleStatus =
    member.status === 'Ativo' ? actions.deactivate : actions.activate

  return createPortal(
    <div
      ref={ref}
      style={{ top, right }}
      className="fixed z-50 min-w-[188px] overflow-hidden rounded-md border border-zinc-200 bg-white py-1 shadow-lg"
    >
      {actions.change_role && (
        <button
          type="button"
          onClick={() => onChangePermissions(member)}
          className="block w-full cursor-pointer px-3 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-50"
        >
          Alterar permissões
        </button>
      )}
      {canToggleStatus && (
        <button
          type="button"
          onClick={() => onDeactivate(member)}
          className="block w-full cursor-pointer px-3 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-50"
        >
          {member.status === 'Ativo' ? 'Desativar pessoa' : 'Reativar pessoa'}
        </button>
      )}
      {actions.delete && (
        <button
          type="button"
          onClick={() => onDelete(member)}
          className="block w-full cursor-pointer px-3 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-50"
        >
          Excluir pessoa
        </button>
      )}
    </div>,
    document.body
  )
}

function PermissionModal({
  member,
  onClose,
  onSave,
  saving,
}: {
  member: TeamMember
  onClose: () => void
  onSave: (role: StoreRole) => void
  saving: boolean
}) {
  const [selectedRole, setSelectedRole] = useState<StoreRole>(member.role)
  const allowedRoles = member.actions.allowed_roles
  const canSave = allowedRoles.includes(selectedRole) && selectedRole !== member.role

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Fechar"
        className="absolute inset-0 cursor-default bg-black/40"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-labelledby="permission-modal-title"
        className="relative z-10 flex max-h-[90vh] w-full max-w-[720px] flex-col overflow-hidden rounded-lg bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
          <h2 id="permission-modal-title" className="text-base font-medium text-zinc-800">
            Alterar permissão da pessoa
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer text-zinc-400 transition-colors hover:text-zinc-600"
            aria-label="Fechar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto overflow-x-hidden px-6 py-5">
          <div className="space-y-4">
            <div className="grid grid-cols-[140px_1fr] items-center gap-4">
              <span className="text-sm text-zinc-700">Nome</span>
              <ReadOnlyField value={member.name} />
            </div>
            <div className="grid grid-cols-[140px_1fr] items-center gap-4">
              <span className="text-sm text-zinc-700">E-mail</span>
              <ReadOnlyField value={member.email} />
            </div>
          </div>

          <div className="mt-6 grid grid-cols-[140px_1fr] items-start gap-4">
            <span className="pt-3 text-sm text-zinc-700">Perfil de permissões</span>
            <div className="space-y-2">
              {STORE_ROLE_PROFILES.map((profile) => {
                const selected = selectedRole === profile.role
                const disabled = !allowedRoles.includes(profile.role)
                return (
                  <label
                    key={profile.role}
                    className={cn(
                      'flex gap-3 rounded-md border px-3 py-3 transition-colors',
                      disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
                      selected
                        ? 'border-zinc-200 bg-zinc-100'
                        : 'border-zinc-200 bg-white hover:bg-zinc-50'
                    )}
                  >
                    <input
                      type="radio"
                      name="permission-role"
                      value={profile.role}
                      checked={selected}
                      disabled={disabled}
                      onChange={() => setSelectedRole(profile.role)}
                      className="mt-1 h-4 w-4 shrink-0 accent-indigo-600"
                    />
                    <span>
                      <span className="block text-sm font-semibold text-zinc-800">
                        {profile.label}
                      </span>
                      <span className="mt-0.5 block text-sm leading-snug text-zinc-500">
                        {profile.description}
                      </span>
                    </span>
                  </label>
                )
              })}
              {member.actions.message && (
                <p className="pt-1 text-xs text-zinc-500">{member.actions.message}</p>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-zinc-200 px-6 py-4">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-10 cursor-pointer border-zinc-300 bg-white px-5 text-zinc-800 hover:bg-zinc-50"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={() => onSave(selectedRole)}
            disabled={saving || !canSave}
            className="h-10 cursor-pointer bg-indigo-600 px-6 text-white hover:bg-indigo-700"
          >
            {saving ? 'Salvando...' : 'OK'}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  )
}

function InviteModal({
  allowedRoles,
  saving,
  onClose,
  onSubmit,
}: {
  allowedRoles: StoreRole[]
  saving: boolean
  onClose: () => void
  onSubmit: (payload: {
    name: string
    email: string
    role: StoreRole
  }) => Promise<string | null>
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<StoreRole>(allowedRoles[0] ?? 'operador')
  const [createdLink, setCreatedLink] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const canSubmit =
    name.trim().length > 0 &&
    email.trim().length > 0 &&
    allowedRoles.includes(role)

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  async function copyLink(link: string) {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Não foi possível copiar o link.')
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Fechar"
        className="absolute inset-0 cursor-default bg-black/40"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-labelledby="invite-modal-title"
        className="relative z-10 flex max-h-[90vh] w-full max-w-[720px] flex-col overflow-hidden rounded-lg bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
          <h2 id="invite-modal-title" className="text-base font-medium text-zinc-800">
            {createdLink ? 'Convite criado' : 'Convidar pessoa'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer text-zinc-400 transition-colors hover:text-zinc-600"
            aria-label="Fechar"
          >
            <X size={18} />
          </button>
        </div>

        {createdLink ? (
          <>
            <div className="space-y-4 px-6 py-5">
              <p className="text-sm text-zinc-600">
                Envie este link para a pessoa criar a senha e entrar na equipe. O convite
                ainda não é enviado por e-mail.
              </p>
              <div className="break-all rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-800">
                {createdLink}
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-zinc-200 px-6 py-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => void copyLink(createdLink)}
                className="h-10 cursor-pointer gap-2 border-zinc-300 bg-white px-5 text-zinc-800 hover:bg-zinc-50"
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? 'Copiado' : 'Copiar link'}
              </Button>
              <Button
                type="button"
                onClick={onClose}
                className="h-10 cursor-pointer bg-indigo-600 px-6 text-white hover:bg-indigo-700"
              >
                Fechar
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="overflow-y-auto overflow-x-hidden px-6 py-5">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="invite-name" className="text-sm text-zinc-700">
                    Nome
                  </label>
                  <Input
                    id="invite-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-10 border-zinc-200"
                    autoComplete="name"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="invite-email" className="text-sm text-zinc-700">
                    E-mail
                  </label>
                  <Input
                    id="invite-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-10 border-zinc-200"
                    autoComplete="email"
                  />
                </div>
              </div>

              <div className="mt-6 space-y-2">
                <p className="text-sm text-zinc-700">Perfil de permissões</p>
                {STORE_ROLE_PROFILES.filter((profile) =>
                  allowedRoles.includes(profile.role)
                ).map((profile) => {
                  const selected = role === profile.role
                  return (
                    <label
                      key={profile.role}
                      className={cn(
                        'flex cursor-pointer gap-3 rounded-md border px-3 py-3 transition-colors',
                        selected
                          ? 'border-zinc-200 bg-zinc-100'
                          : 'border-zinc-200 bg-white hover:bg-zinc-50'
                      )}
                    >
                      <input
                        type="radio"
                        name="invite-role"
                        value={profile.role}
                        checked={selected}
                        onChange={() => setRole(profile.role)}
                        className="mt-1 h-4 w-4 shrink-0 accent-indigo-600"
                      />
                      <span>
                        <span className="block text-sm font-semibold text-zinc-800">
                          {profile.label}
                        </span>
                        <span className="mt-0.5 block text-sm leading-snug text-zinc-500">
                          {profile.description}
                        </span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-zinc-200 px-6 py-4">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="h-10 cursor-pointer border-zinc-300 bg-white px-5 text-zinc-800 hover:bg-zinc-50"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                disabled={saving || !canSubmit}
                onClick={async () => {
                  const link = await onSubmit({
                    name: name.trim(),
                    email: email.trim(),
                    role,
                  })
                  if (!link) return
                  setCreatedLink(link)
                  void copyLink(link)
                }}
                className="h-10 cursor-pointer bg-indigo-600 px-6 text-white hover:bg-indigo-700"
              >
                {saving ? 'Enviando...' : 'OK'}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  )
}

function ReadOnlyField({ value }: { value: string }) {
  return (
    <div
      aria-readonly="true"
      className="flex h-10 min-w-0 items-center gap-2 overflow-hidden rounded-md border border-dashed border-zinc-300 bg-zinc-100 px-3 text-sm text-zinc-500"
    >
      <Tooltip content="Somente leitura">
        <button
          type="button"
          className="inline-flex shrink-0 rounded p-0.5 text-zinc-400 outline-none hover:text-zinc-600 focus-visible:ring-2 focus-visible:ring-indigo-200"
          aria-label="Somente leitura"
        >
          <Lock size={13} aria-hidden />
        </button>
      </Tooltip>
      <span className="min-w-0 flex-1 select-text truncate">{value}</span>
    </div>
  )
}

function ConfirmModal({
  title,
  description,
  confirmLabel,
  destructive,
  onCancel,
  onConfirm,
  confirmDisabled,
}: {
  title: string
  description: string
  confirmLabel: string
  destructive: boolean
  onCancel: () => void
  onConfirm: () => void
  confirmDisabled?: boolean
}) {
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Fechar"
        className="absolute inset-0 cursor-default bg-black/40"
        onClick={onCancel}
      />
      <div
        role="dialog"
        aria-labelledby="confirm-modal-title"
        className="relative z-10 w-full max-w-md overflow-hidden rounded-lg bg-white shadow-xl"
      >
        <div className="px-6 py-5">
          <h2 id="confirm-modal-title" className="text-base font-medium text-zinc-800">
            {title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-zinc-500">{description}</p>
        </div>
        <div className="flex justify-end gap-2 border-t border-zinc-200 px-6 py-4">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            className="h-10 cursor-pointer border-zinc-300 bg-white px-5 text-zinc-800 hover:bg-zinc-50"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={onConfirm}
            disabled={confirmDisabled}
            className={cn(
              'h-10 cursor-pointer px-5 text-white',
              destructive
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-indigo-600 hover:bg-indigo-700'
            )}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  )
}
