import { useEffect, useState } from 'react'
import { Plus, X } from 'lucide-react'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { centsToInput, formatPriceCents, parseCentsInput } from '@/lib/money'
import {
  createPlan,
  deletePlan,
  listPlans,
  updatePlan,
  type BillingCycle,
  type Plan,
  type PlanFeatures,
  type PlanLimits,
} from '@/services/adminBilling'

export default function AdminPlanos() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Plan | null>(null)

  async function load() {
    setLoading(true)
    try {
      const all = await listPlans()
      // Preferir o plano ativo; legado inativo fica no fim
      setPlans(
        [...all].sort((a, b) => Number(b.is_active) - Number(a.is_active))
      )
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível carregar os planos.'))
      setPlans([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function handleToggleActive(plan: Plan) {
    try {
      await updatePlan(plan.id, { is_active: !plan.is_active })
      await load()
      toast.success('Plano atualizado.')
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível atualizar.'))
    }
  }

  async function handleDelete(plan: Plan) {
    if (!window.confirm(`Excluir o plano "${plan.name}"?`)) return
    try {
      await deletePlan(plan.id)
      await load()
      toast.success('Plano excluído.')
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível excluir.'))
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Plano</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Um único plano Completo — recursos e limites da plataforma.
          </p>
        </div>
        {plans.filter((plan) => plan.is_active).length === 0 && (
          <Button
            type="button"
            className="gap-2 bg-[#E94B3C] text-white hover:bg-[#D03F32]"
            onClick={() => {
              setEditing(null)
              setModalOpen(true)
            }}
          >
            <Plus size={16} />
            Criar plano Completo
          </Button>
        )}
      </div>

      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm">
        {loading ? (
          <div className="px-6 py-16 text-center text-sm text-zinc-500">
            Carregando planos...
          </div>
        ) : plans.length === 0 ? (
          <div className="px-6 py-16 text-center text-sm text-zinc-500">
            Nenhum plano cadastrado.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-left text-zinc-500">
                  <th className="px-4 py-3 font-medium">Plano</th>
                  <th className="px-4 py-3 font-medium">Preço</th>
                  <th className="px-4 py-3 font-medium">Ciclo</th>
                  <th className="px-4 py-3 font-medium">Recursos</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Ações</th>
                </tr>
              </thead>
              <tbody>
                {plans.map((plan) => (
                  <tr key={plan.id} className="border-b border-zinc-100">
                    <td className="px-4 py-3">
                      <p className="font-medium text-zinc-900">{plan.name}</p>
                      <p className="text-xs text-zinc-400">{plan.slug}</p>
                      {plan.description && (
                        <p className="mt-0.5 text-xs text-zinc-500">{plan.description}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium text-zinc-800">
                      {formatPriceCents(plan.price_cents)}
                    </td>
                    <td className="px-4 py-3 text-zinc-600">
                      {plan.billing_cycle === 'monthly' ? 'Mensal' : 'Anual'}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-500">
                      {[
                        plan.features?.analytics && 'Análises',
                        plan.features?.surveys && 'Pesquisa',
                        plan.features?.operation && 'Operação',
                      ]
                        .filter(Boolean)
                        .join(' · ') || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
                          plan.is_active
                            ? 'bg-[#FFF6EC] text-[#D03F32] ring-[#FFD0B0]'
                            : 'bg-zinc-100 text-zinc-600 ring-zinc-200'
                        )}
                      >
                        {plan.is_active ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditing(plan)
                            setModalOpen(true)
                          }}
                        >
                          Editar
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => void handleToggleActive(plan)}
                        >
                          {plan.is_active ? 'Desativar' : 'Ativar'}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => void handleDelete(plan)}
                        >
                          Excluir
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <PlanModal
          plan={editing}
          onClose={() => setModalOpen(false)}
          onSaved={async () => {
            setModalOpen(false)
            await load()
          }}
        />
      )}
    </div>
  )
}

function PlanModal({
  plan,
  onClose,
  onSaved,
}: {
  plan: Plan | null
  onClose: () => void
  onSaved: () => Promise<void>
}) {
  const [name, setName] = useState(plan?.name ?? 'Completo')
  const [slug, setSlug] = useState(plan?.slug ?? 'completo')
  const [description, setDescription] = useState(
    plan?.description ?? 'Acesso completo à plataforma Apptizer.'
  )
  const [price, setPrice] = useState(
    plan ? centsToInput(plan.price_cents) : '299,00'
  )
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(
    plan?.billing_cycle ?? 'monthly'
  )
  const [features, setFeatures] = useState<PlanFeatures>(
    plan?.features ?? {
      analytics: true,
      surveys: true,
      operation: true,
    }
  )
  const [limits, setLimits] = useState({
    team_members: plan?.limits?.team_members?.toString() ?? '',
    products: plan?.limits?.products?.toString() ?? '',
    surveys: plan?.limits?.surveys?.toString() ?? '',
    menus: plan?.limits?.menus?.toString() ?? '',
  })
  const [busy, setBusy] = useState(false)

  function parseLimit(value: string): number | null {
    const trimmed = value.trim()
    if (!trimmed) return null
    const num = Number(trimmed)
    return Number.isFinite(num) ? Math.max(0, Math.floor(num)) : 0
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    const priceCents = parseCentsInput(price)
    if (priceCents === null) {
      toast.error('Preço inválido.')
      return
    }

    const limitsPayload: PlanLimits = {
      team_members: parseLimit(limits.team_members),
      products: parseLimit(limits.products),
      surveys: parseLimit(limits.surveys),
      menus: parseLimit(limits.menus),
    }

    setBusy(true)
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim().toLowerCase(),
        description: description.trim() || null,
        price_cents: priceCents,
        billing_cycle: billingCycle,
        features,
        limits: limitsPayload,
      }

      if (plan) {
        await updatePlan(plan.id, payload)
        toast.success('Plano atualizado.')
      } else {
        await createPlan(payload)
        toast.success('Plano criado.')
      }
      await onSaved()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível salvar o plano.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-zinc-200 bg-white shadow-lg">
        <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3">
          <h2 className="text-sm font-semibold text-zinc-900">
            {plan ? 'Editar plano' : 'Novo plano'}
          </h2>
          <button type="button" onClick={onClose} className="cursor-pointer rounded p-1 text-zinc-400 hover:bg-[#FFF6EC] hover:text-[#E94B3C]">
            <X size={16} />
          </button>
        </div>
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 p-4">
          <div className="space-y-2">
            <Label htmlFor="plan-name">Nome</Label>
            <Input id="plan-name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="plan-slug">Slug</Label>
            <Input id="plan-slug" value={slug} onChange={(e) => setSlug(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="plan-desc">Descrição</Label>
            <Input id="plan-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="plan-price">Preço (R$)</Label>
              <Input id="plan-price" value={price} onChange={(e) => setPrice(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="plan-cycle">Ciclo</Label>
              <select
                id="plan-cycle"
                value={billingCycle}
                onChange={(e) => setBillingCycle(e.target.value as BillingCycle)}
                className="h-10 w-full rounded-md border border-zinc-200 px-3 text-sm"
              >
                <option value="monthly">Mensal</option>
                <option value="yearly">Anual</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Recursos incluídos</Label>
            <div className="space-y-2 rounded-md border border-zinc-200 p-3">
              {(
                [
                  ['analytics', 'Análises'],
                  ['surveys', 'Pesquisa de satisfação'],
                  ['operation', 'Operação'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 text-sm text-zinc-700">
                  <input
                    type="checkbox"
                    checked={features[key]}
                    onChange={(event) =>
                      setFeatures((current) => ({
                        ...current,
                        [key]: event.target.checked,
                      }))
                    }
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Limites (vazio = ilimitado)</Label>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ['team_members', 'Usuários'],
                  ['products', 'Produtos'],
                  ['surveys', 'Pesquisas'],
                  ['menus', 'Menus'],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="space-y-1">
                  <Label htmlFor={`limit-${key}`} className="text-xs">
                    {label}
                  </Label>
                  <Input
                    id={`limit-${key}`}
                    value={limits[key]}
                    onChange={(event) =>
                      setLimits((current) => ({
                        ...current,
                        [key]: event.target.value,
                      }))
                    }
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={busy} className="bg-[#E94B3C] text-white hover:bg-[#D03F32]">{busy ? 'Salvando...' : 'Salvar'}</Button>
          </div>
        </form>
      </div>
    </div>
  )
}
