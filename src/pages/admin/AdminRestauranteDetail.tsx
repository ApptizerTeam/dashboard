import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Copy, LogIn } from 'lucide-react'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { StatusBadge } from '@/pages/admin/AdminRestaurantes'
import {
  getAdminRestaurant,
  resendAdminInvite,
  revokeAdminInvite,
  updateAdminRestaurant,
  type AdminRestaurantDetail,
  type RestaurantStatus,
} from '@/services/adminRestaurants'
import { listAdminAuditLogs } from '@/services/adminAudit'
import { AdminAuditTimeline } from '@/components/admin/AdminAuditTimeline'
import {
  createInvoice,
  getRestaurantSubscription,
  listPlans,
  upsertRestaurantSubscription,
  type Plan,
  type Subscription,
} from '@/services/adminBilling'
import { formatPriceCents } from '@/lib/money'
import { useAuth } from '@/hooks/useAuth'
import { STORE_ROLE_LABELS } from '@/lib/roles'

const STATUS_ACTIONS: Array<{
  id: RestaurantStatus
  label: string
}> = [
  { id: 'active', label: 'Ativar' },
  { id: 'trial', label: 'Marcar trial' },
  { id: 'suspended', label: 'Suspender' },
  { id: 'past_due', label: 'Inadimplente' },
  { id: 'onboarding', label: 'Onboarding' },
  { id: 'churned', label: 'Cancelar' },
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

function inviteStatusLabel(status: string) {
  switch (status) {
    case 'pending':
      return 'Pendente'
    case 'expired':
      return 'Expirado'
    case 'accepted':
      return 'Aceito'
    case 'revoked':
      return 'Revogado'
    default:
      return status
  }
}

export default function AdminRestauranteDetail() {
  const { id } = useParams<{ id: string }>()
  const { startImpersonation } = useAuth()
  const [detail, setDetail] = useState<AdminRestaurantDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [notes, setNotes] = useState('')
  const [copied, setCopied] = useState(false)
  const [audit, setAudit] = useState<
    Awaited<ReturnType<typeof listAdminAuditLogs>>
  >([])
  const [plans, setPlans] = useState<Plan[]>([])
  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [selectedPlanId, setSelectedPlanId] = useState('')
  const [invoiceDueDate, setInvoiceDueDate] = useState('')

  async function load() {
    if (!id) return
    setLoading(true)
    try {
      const [data, auditItems, planList, sub] = await Promise.all([
        getAdminRestaurant(id),
        listAdminAuditLogs({ restaurant_id: id, limit: 20 }).catch(() => []),
        listPlans().catch(() => []),
        getRestaurantSubscription(id).catch(() => null),
      ])
      setDetail(data)
      setNotes(data.restaurant.notes ?? '')
      setAudit(auditItems)
      setPlans(planList.filter((p) => p.is_active))
      setSubscription(sub)
      setSelectedPlanId(sub?.plan_id ?? planList[0]?.id ?? '')
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'Não foi possível carregar o restaurante.')
      )
      setDetail(null)
      setAudit([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [id])

  async function handleStatus(status: RestaurantStatus) {
    if (!id || !detail) return
    setBusy(true)
    try {
      const next = await updateAdminRestaurant(id, { status })
      setDetail(next)
      toast.success('Status atualizado.')
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível alterar o status.'))
    } finally {
      setBusy(false)
    }
  }

  async function handleSaveNotes() {
    if (!id) return
    setBusy(true)
    try {
      const next = await updateAdminRestaurant(id, {
        notes: notes.trim() || null,
      })
      setDetail(next)
      toast.success('Notas salvas.')
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível salvar as notas.'))
    } finally {
      setBusy(false)
    }
  }

  async function handleResend(inviteId?: string) {
    if (!id) return
    setBusy(true)
    try {
      const next = await resendAdminInvite(id, inviteId)
      setDetail(next)
      const link = next.invite_token
        ? `${window.location.origin}/convite/${next.invite_token}`
        : next.invite_link
      if (link) {
        await navigator.clipboard.writeText(link)
        toast.success('Convite reenviado e link copiado.')
      } else {
        toast.success('Convite reenviado.')
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível reenviar o convite.'))
    } finally {
      setBusy(false)
    }
  }

  async function handleRevoke(inviteId: string) {
    if (!id) return
    if (!window.confirm('Revogar este convite? O link deixa de funcionar.')) return
    setBusy(true)
    try {
      const next = await revokeAdminInvite(id, inviteId)
      setDetail(next)
      toast.success('Convite revogado.')
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível revogar o convite.'))
    } finally {
      setBusy(false)
    }
  }

  async function handleCopyLink(link: string) {
    await navigator.clipboard.writeText(link)
    setCopied(true)
    toast.success('Link copiado.')
    setTimeout(() => setCopied(false), 2000)
  }

  async function handleImpersonate() {
    if (!id) return
    setBusy(true)
    try {
      await startImpersonation(id)
      toast.success('Entrando como esta loja...')
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'Não foi possível entrar como esta loja.')
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleSaveSubscription() {
    if (!id || !selectedPlanId) return
    setBusy(true)
    try {
      const sub = await upsertRestaurantSubscription(id, {
        plan_id: selectedPlanId,
        status: subscription?.status ?? 'active',
      })
      setSubscription(sub)
      toast.success('Assinatura vinculada.')
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível salvar a assinatura.'))
    } finally {
      setBusy(false)
    }
  }

  async function handleCreateInvoice() {
    if (!id || !invoiceDueDate) {
      toast.error('Informe a data de vencimento.')
      return
    }
    setBusy(true)
    try {
      await createInvoice({
        restaurant_id: id,
        plan_id: selectedPlanId || subscription?.plan_id,
        due_date: invoiceDueDate,
      })
      toast.success('Fatura criada.')
      setInvoiceDueDate('')
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível criar a fatura.'))
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-white px-6 py-16 text-center text-sm text-zinc-500">
        Carregando ficha...
      </div>
    )
  }

  if (!detail) {
    return (
      <div className="space-y-4">
        <Link
          to="/admin/restaurantes"
          className="inline-flex items-center gap-1 text-sm text-zinc-600 hover:text-[#E94B3C]"
        >
          <ArrowLeft size={14} />
          Voltar
        </Link>
        <div className="rounded-lg border border-zinc-200 bg-white px-6 py-16 text-center text-sm text-zinc-500">
          Restaurante não encontrado.
        </div>
      </div>
    )
  }

  const { restaurant, current_invite: currentInvite } = detail

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            to="/admin/restaurantes"
            className="mb-2 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-[#E94B3C]"
          >
            <ArrowLeft size={14} />
            Restaurantes
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              {restaurant.name}
            </h1>
            <StatusBadge status={restaurant.status} />
          </div>
          <p className="mt-1 text-sm text-zinc-500">
            Código{' '}
            <span className="font-mono text-zinc-700">
              {restaurant.code ?? '—'}
            </span>
            {' · '}
            Admin {detail.admin_email ?? 'não definido'}
          </p>
        </div>
        <Button
          type="button"
          disabled={busy}
          className="gap-2 bg-[#E94B3C] text-white hover:bg-[#D03F32]"
          onClick={() => void handleImpersonate()}
        >
          <LogIn size={16} />
          Entrar como esta loja
        </Button>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-4 shadow-sm xl:col-span-2">
          <h2 className="text-sm font-semibold text-zinc-800">Dados da loja</h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            <Info label="Cozinha" value={restaurant.cuisine} />
            <Info label="Endereço" value={restaurant.address} />
            <Info label="Criado em" value={formatDateTime(restaurant.created_at)} />
            <Info
              label="Última atividade"
              value={formatDateTime(detail.last_activity_at)}
            />
            <Info
              label="Trial até"
              value={formatDateTime(restaurant.trial_ends_at)}
            />
            <Info label="Atualizado em" value={formatDateTime(restaurant.updated_at)} />
          </dl>
          {restaurant.description && (
            <p className="text-sm text-zinc-600">{restaurant.description}</p>
          )}

          <div className="space-y-2 border-t border-zinc-100 pt-4">
            <Label htmlFor="notes">Notas internas</Label>
            <textarea
              id="notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={4}
              className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-800 outline-none focus:border-zinc-400"
              placeholder="Contexto comercial, suporte, combinações..."
            />
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => void handleSaveNotes()}
            >
              Salvar notas
            </Button>
          </div>
        </section>

        <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-zinc-800">Status</h2>
          <p className="text-sm text-zinc-500">
            Atual: <strong>{restaurant.status}</strong>
          </p>
          <div className="flex flex-wrap gap-2">
            {STATUS_ACTIONS.filter((action) => action.id !== restaurant.status).map(
              (action) => (
                <Button
                  key={action.id}
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => void handleStatus(action.id)}
                >
                  {action.label}
                </Button>
              )
            )}
          </div>
        </section>
      </div>

      <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold text-zinc-800">
          Plano e cobrança
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <Label htmlFor="plan-select">Plano</Label>
            <select
              id="plan-select"
              value={selectedPlanId}
              onChange={(e) => setSelectedPlanId(e.target.value)}
              className="h-10 w-full rounded-md border border-zinc-200 px-3 text-sm"
            >
              <option value="">Selecione um plano</option>
              {plans.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.name} · {formatPriceCents(plan.price_cents)}
                </option>
              ))}
            </select>
            {subscription?.plan && (
              <p className="text-xs text-zinc-500">
                Atual: {subscription.plan.name} ({subscription.status})
              </p>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy || !selectedPlanId}
              onClick={() => void handleSaveSubscription()}
            >
              Vincular assinatura
            </Button>
          </div>
          <div className="space-y-3">
            <Label htmlFor="invoice-due">Gerar fatura (vencimento)</Label>
            <input
              id="invoice-due"
              type="date"
              value={invoiceDueDate}
              onChange={(e) => setInvoiceDueDate(e.target.value)}
              className="h-10 w-full rounded-md border border-zinc-200 px-3 text-sm"
            />
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                className="bg-[#E94B3C] text-white hover:bg-[#D03F32]"
                disabled={busy || !invoiceDueDate}
                onClick={() => void handleCreateInvoice()}
              >
                Criar fatura
              </Button>
              <Link
                to="/admin/faturas"
                className="inline-flex h-8 items-center text-sm text-zinc-600 hover:underline"
              >
                Ver todas as faturas
              </Link>
            </div>
          </div>
        </div>
      </section>

      {detail.onboarding && (
        <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-zinc-800">
                Checklist de onboarding
              </h2>
              <p className="text-sm text-zinc-500">
                Convite → sobre → horários → produto → pedido
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm font-semibold text-zinc-900">
                {detail.onboarding.completed_count}/
                {detail.onboarding.total_count}
              </p>
              <p className="text-xs text-zinc-500">
                {detail.onboarding.progress_pct}% completo
              </p>
            </div>
          </div>
          <div className="mb-4 h-2 overflow-hidden rounded-full bg-zinc-100">
            <div
              className="h-full rounded-full bg-[#F15924] transition-all"
              style={{ width: `${detail.onboarding.progress_pct}%` }}
            />
          </div>
          <ul className="space-y-2">
            {detail.onboarding.items.map((item) => (
              <li
                key={item.id}
                className="flex items-center gap-3 rounded-md border border-zinc-100 px-3 py-2"
              >
                <span
                  className={
                    item.done
                      ? 'inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#FFF6EC] text-[#D03F32]'
                      : 'inline-flex h-5 w-5 items-center justify-center rounded-full bg-zinc-100 text-zinc-400'
                  }
                >
                  {item.done ? <Check size={12} /> : null}
                </span>
                <span
                  className={
                    item.done
                      ? 'text-sm text-zinc-700'
                      : 'text-sm font-medium text-zinc-900'
                  }
                >
                  {item.label}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-zinc-800">Convite atual</h2>
            <p className="text-sm text-zinc-500">
              Onboarding do administrador da loja
            </p>
          </div>
          <Button
            type="button"
            className="bg-[#E94B3C] text-white hover:bg-[#D03F32]"
            disabled={busy}
            onClick={() => void handleResend(currentInvite?.id)}
          >
            Reenviar convite
          </Button>
        </div>

        {currentInvite ? (
          <div className="space-y-3 rounded-md border border-[#FFD0B0] bg-[#FFF6EC] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <div>
                <p className="font-medium text-zinc-800">{currentInvite.email}</p>
                <p className="text-zinc-500">
                  {inviteStatusLabel(currentInvite.status)} · expira{' '}
                  {formatDateTime(currentInvite.expires_at)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {currentInvite.invite_link && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1.5"
                    onClick={() => void handleCopyLink(currentInvite.invite_link!)}
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    Copiar link
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => void handleRevoke(currentInvite.id)}
                >
                  Revogar
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-sm text-zinc-500">
            Nenhum convite pendente. Use <strong>Reenviar convite</strong> para
            gerar um novo link (precisa de e-mail já associado).
          </p>
        )}

        {detail.invites.length > 0 && (
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 text-left text-zinc-500">
                  <th className="px-2 py-2 font-medium">E-mail</th>
                  <th className="px-2 py-2 font-medium">Status</th>
                  <th className="px-2 py-2 font-medium">Criado</th>
                  <th className="px-2 py-2 font-medium">Expira</th>
                  <th className="px-2 py-2 font-medium">Ações</th>
                </tr>
              </thead>
              <tbody>
                {detail.invites.map((invite) => (
                  <tr key={invite.id} className="border-b border-zinc-100">
                    <td className="px-2 py-2 text-zinc-800">{invite.email}</td>
                    <td className="px-2 py-2 text-zinc-600">
                      {inviteStatusLabel(invite.status)}
                    </td>
                    <td className="px-2 py-2 text-zinc-600">
                      {formatDateTime(invite.created_at)}
                    </td>
                    <td className="px-2 py-2 text-zinc-600">
                      {formatDateTime(invite.expires_at)}
                    </td>
                    <td className="px-2 py-2">
                      <div className="flex flex-wrap gap-2">
                        {(invite.status === 'pending' ||
                          invite.status === 'expired' ||
                          invite.status === 'revoked') &&
                          !invite.used && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleResend(invite.id)}
                              className="cursor-pointer text-xs font-medium text-[#E94B3C] hover:underline disabled:opacity-50"
                            >
                              Reenviar
                            </button>
                          )}
                        {invite.status === 'pending' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleRevoke(invite.id)}
                            className="cursor-pointer text-xs font-medium text-[#A83228] hover:underline disabled:opacity-50"
                          >
                            Revogar
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold text-zinc-800">
          Usuários da loja
        </h2>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-left text-zinc-500">
                <th className="px-2 py-2 font-medium">E-mail</th>
                <th className="px-2 py-2 font-medium">Papel</th>
                <th className="px-2 py-2 font-medium">Ativo</th>
                <th className="px-2 py-2 font-medium">Último login</th>
                <th className="px-2 py-2 font-medium">Criado em</th>
              </tr>
            </thead>
            <tbody>
              {detail.members.map((member) => (
                <tr key={member.id} className="border-b border-zinc-100">
                  <td className="px-2 py-2 text-zinc-800">
                    {member.email || '—'}
                  </td>
                  <td className="px-2 py-2 text-zinc-600">
                    {STORE_ROLE_LABELS[member.role]}
                  </td>
                  <td className="px-2 py-2 text-zinc-600">
                    {member.is_active ? 'Sim' : 'Não'}
                  </td>
                  <td className="px-2 py-2 text-zinc-600">
                    {formatDateTime(member.last_sign_in_at)}
                  </td>
                  <td className="px-2 py-2 text-zinc-600">
                    {formatDateTime(member.created_at)}
                  </td>
                </tr>
              ))}
              {detail.members.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-2 py-8 text-center text-zinc-400"
                  >
                    Nenhum usuário ativo ainda (convite pendente).
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-zinc-800">
            Timeline de auditoria
          </h2>
          <Link
            to="/admin/auditoria"
            className="text-xs text-zinc-500 hover:text-[#E94B3C] hover:underline"
          >
            Ver auditoria global →
          </Link>
        </div>
        <AdminAuditTimeline
          items={audit}
          emptyMessage="Nenhuma ação registrada para esta loja."
        />
      </section>
    </div>
  )
}

function Info({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-zinc-400">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm text-zinc-800">{value?.trim() || '—'}</dd>
    </div>
  )
}
