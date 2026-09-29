import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Building2,
  ClipboardList,
  Mail,
  MessageSquare,
  Receipt,
  ShoppingBag,
  TrendingUp,
  UtensilsCrossed,
} from 'lucide-react'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { cn } from '@/lib/utils'
import {
  getAdminHomeOverview,
  type AdminHomeOverview,
} from '@/services/adminOnboarding'
import { StatusBadge } from '@/pages/admin/AdminRestaurantes'
import { RESTAURANT_STATUS_LABELS } from '@/services/adminRestaurants'

export default function AdminHome() {
  const [overview, setOverview] = useState<AdminHomeOverview | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      try {
        const data = await getAdminHomeOverview()
        if (!cancelled) setOverview(data)
      } catch (error) {
        if (!cancelled) {
          toast.error(
            getApiErrorMessage(error, 'Não foi possível carregar o resumo.')
          )
          setOverview(null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [])

  const counts = overview?.restaurant_counts
  const health = overview?.product_health

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Visão da plataforma
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Base de clientes, uso real e alertas — leitura em 10 segundos.
        </p>
      </div>

      {/* Base por status */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-800">Base de lojas</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
          <StatCard
            label="Ativos"
            value={counts?.active}
            loading={loading}
            to="/admin/restaurantes?status=active"
            tone="success"
          />
          <StatCard
            label="Trial"
            value={counts?.trial}
            loading={loading}
            to="/admin/restaurantes?status=trial"
            tone="info"
          />
          <StatCard
            label="Inadimplentes"
            value={counts?.past_due}
            loading={loading}
            to="/admin/restaurantes?status=past_due"
            tone="warn"
          />
          <StatCard
            label="Suspensos"
            value={counts?.suspended}
            loading={loading}
            to="/admin/restaurantes?status=suspended"
            tone="danger"
          />
          <StatCard
            label="MRR"
            value={overview?.revenue.mrr_label}
            loading={loading}
            to="/admin/planos"
            tone="success"
          />
        </div>
      </section>

      {/* Crescimento e uso */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Panel title="Novos restaurantes" icon={<Building2 size={16} />}>
          <MetricRow
            label="Últimos 7 dias"
            value={overview?.new_restaurants.last_7_days}
            loading={loading}
          />
          <MetricRow
            label="Últimos 30 dias"
            value={overview?.new_restaurants.last_30_days}
            loading={loading}
          />
          <MetricRow
            label="Total na base"
            value={counts?.total}
            loading={loading}
          />
        </Panel>

        <Panel title="Convites" icon={<Mail size={16} />}>
          <MetricRow
            label="Pendentes"
            value={overview?.invite_counts.pending}
            loading={loading}
            to="/admin/convites?status=pending"
          />
          <MetricRow
            label="Expirados"
            value={overview?.invite_counts.expired}
            loading={loading}
            to="/admin/convites?status=expired"
            highlight={Boolean(overview?.invite_counts.expired)}
          />
          <MetricRow
            label="Aceitos"
            value={overview?.invite_counts.accepted}
            loading={loading}
            to="/admin/convites?status=accepted"
          />
        </Panel>

        <Panel title="Cobrança" icon={<Receipt size={16} />}>
          <MetricRow
            label="A vencer"
            value={overview?.invoice_counts.upcoming}
            loading={loading}
            to="/admin/faturas?tab=upcoming"
          />
          <MetricRow
            label="Vencidas"
            value={overview?.invoice_counts.overdue}
            loading={loading}
            to="/admin/faturas?tab=overdue"
            highlight={Boolean(overview?.invoice_counts.overdue)}
          />
          <MetricRow
            label="Relatório"
            value={undefined}
            loading={loading}
            to="/admin/financeiro"
          />
        </Panel>

        <Panel title="Pedidos na plataforma" icon={<ShoppingBag size={16} />}>
          <MetricRow
            label="Últimos 7 dias"
            value={overview?.orders.last_7_days}
            loading={loading}
          />
          <MetricRow
            label="Últimos 30 dias"
            value={overview?.orders.last_30_days}
            loading={loading}
          />
          <p className="mt-2 text-xs text-zinc-400">
            Pedidos pagos — uso real.
          </p>
        </Panel>
      </div>

      {/* Saúde do produto — adoção */}
      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-800">Saúde do produto</h2>
          <p className="text-xs text-zinc-500">
            Lojas ativas e trial — adoção real além do cadastro.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Panel title="Cardápio mínimo" icon={<UtensilsCrossed size={16} />}>
            <MetricRow
              label="Com cardápio ok"
              value={health?.menu.with_minimum}
              loading={loading}
            />
            <MetricRow
              label="Adoção"
              value={
                loading
                  ? undefined
                  : `${health?.menu.pct.toFixed(1) ?? 0}%`
              }
              loading={loading}
              highlight={Boolean(health && health.menu.pct < 80)}
            />
            <p className="mt-2 text-xs text-zinc-400">
              {health?.menu.criteria ?? '1+ produto visível e disponível'}
            </p>
          </Panel>

          <Panel title="Pedidos" icon={<ShoppingBag size={16} />}>
            <MetricRow
              label={`Sem pedido há ${health?.orders.threshold_days ?? 14}d+`}
              value={health?.orders.without_recent_order}
              loading={loading}
              highlight={Boolean(health && health.orders.without_recent_order > 0)}
            />
            <MetricRow
              label="Nunca pediram"
              value={health?.orders.never_ordered}
              loading={loading}
            />
            <MetricRow
              label="Inativas"
              value={
                loading
                  ? undefined
                  : `${health?.orders.pct_without_recent_order.toFixed(1) ?? 0}%`
              }
              loading={loading}
            />
          </Panel>

          <Panel title="Pesquisa de satisfação" icon={<MessageSquare size={16} />}>
            <MetricRow
              label="Com pesquisa ativa"
              value={health?.surveys.with_active}
              loading={loading}
            />
            <MetricRow
              label="Adoção"
              value={
                loading
                  ? undefined
                  : `${health?.surveys.active_pct.toFixed(1) ?? 0}%`
              }
              loading={loading}
            />
            <MetricRow
              label="Respostas (30d)"
              value={health?.surveys.responses_last_30_days}
              loading={loading}
            />
          </Panel>

          <Panel title="Resumo adoção" icon={<ClipboardList size={16} />}>
            <MetricRow
              label="Lojas elegíveis"
              value={health?.eligible_stores}
              loading={loading}
              to="/admin/restaurantes?status=active"
            />
            <MetricRow
              label="Lojas com respostas"
              value={health?.surveys.stores_with_responses}
              loading={loading}
            />
            <MetricRow
              label="Sem pesquisa ativa"
              value={health?.surveys.without_active}
              loading={loading}
              highlight={Boolean(health && health.surveys.without_active > 0)}
            />
          </Panel>
        </div>

        {(loading || (health?.inactive_stores.length ?? 0) > 0) && (
          <section className="rounded-lg border border-zinc-200 bg-white shadow-sm">
            <div className="border-b border-zinc-100 px-4 py-3">
              <h3 className="text-sm font-semibold text-zinc-800">
                Lojas sem pedido recente
              </h3>
              <p className="text-xs text-zinc-500">
                Sem pedido pago há mais de {health?.orders.threshold_days ?? 14} dias
              </p>
            </div>
            {loading ? (
              <div className="px-4 py-8 text-center text-sm text-zinc-500">
                Carregando...
              </div>
            ) : health?.inactive_stores.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-zinc-500">
                Todas as lojas ativas/trial com pedidos recentes.
              </div>
            ) : (
              <ul className="divide-y divide-zinc-100">
                {health?.inactive_stores.map((store) => (
                  <li key={store.restaurant_id}>
                    <Link
                      to={`/admin/restaurantes/${store.restaurant_id}`}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[#FFF6EC]"
                    >
                      <div>
                        <p className="font-medium text-zinc-900">
                          {store.restaurant_name}
                        </p>
                        <p className="text-sm text-zinc-500">{store.message}</p>
                      </div>
                      <StatusBadge status={store.restaurant_status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </section>

      {/* Alertas */}
      <section className="rounded-lg border border-zinc-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#FFE8D4] text-[#D03F32]">
              <AlertTriangle size={16} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-zinc-800">Alertas</h2>
              <p className="text-xs text-zinc-500">
                {loading
                  ? 'Carregando...'
                  : `${overview?.alert_counts.total ?? 0} no total · ${overview?.alert_counts.no_activity ?? 0} sem pedidos · ${overview?.alert_counts.incomplete_menu ?? 0} cardápio · ${overview?.alert_counts.no_active_survey ?? 0} pesquisa · ${overview?.alert_counts.incomplete_onboarding ?? 0} onboarding`}
              </p>
            </div>
          </div>
          <Link
            to="/admin/restaurantes?status=onboarding"
            className="text-sm text-zinc-600 hover:text-[#E94B3C] hover:underline"
          >
            Ver restaurantes
          </Link>
        </div>

        {loading ? (
          <div className="px-4 py-12 text-center text-sm text-zinc-500">
            Carregando alertas...
          </div>
        ) : !overview || overview.alerts.length === 0 ? (
          <div className="px-4 py-12 text-center text-sm text-zinc-500">
            Nenhum alerta no momento. Base saudável.
          </div>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {overview.alerts.map((alert) => (
              <li key={alert.id}>
                <Link
                  to={`/admin/restaurantes/${alert.restaurant_id}`}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[#FFF6EC]"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-medium text-zinc-900">
                        {alert.restaurant_name}
                      </p>
                      <StatusBadge status={alert.restaurant_status} />
                      <AlertTypeBadge type={alert.type} />
                    </div>
                    <p className="mt-0.5 text-sm text-zinc-500">{alert.message}</p>
                  </div>
                  {alert.days !== null && (
                    <span className="text-xs text-zinc-400">{alert.days}d</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Onboardings travados (atalho) */}
      {(loading || (overview?.stuck_count ?? 0) > 0) && (
        <section className="rounded-lg border border-zinc-200 bg-white shadow-sm">
          <div className="flex items-center gap-2 border-b border-zinc-100 px-4 py-3">
            <TrendingUp size={16} className="text-zinc-500" />
            <div>
              <h2 className="text-sm font-semibold text-zinc-800">
                Onboardings travados
              </h2>
              <p className="text-xs text-zinc-500">
                {overview?.stuck_count ?? 0} lojas com funil incompleto
              </p>
            </div>
          </div>
          {loading ? (
            <div className="px-4 py-8 text-center text-sm text-zinc-500">
              Carregando...
            </div>
          ) : (
            <ul className="divide-y divide-zinc-100">
              {overview?.stuck_onboardings.map((item) => (
                <li key={item.restaurant_id}>
                  <Link
                    to={`/admin/restaurantes/${item.restaurant_id}`}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[#FFF6EC]"
                  >
                    <div>
                      <p className="font-medium text-zinc-900">
                        {item.restaurant_name}
                      </p>
                      <p className="text-sm text-zinc-500">{item.blocker}</p>
                    </div>
                    <span className="text-sm text-zinc-600">
                      {item.checklist.completed_count}/{item.checklist.total_count}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Status secundários */}
      {!loading && counts && (counts.onboarding > 0 || counts.churned > 0) && (
        <div className="flex flex-wrap gap-4 text-sm text-zinc-500">
          {counts.onboarding > 0 && (
            <Link
              to="/admin/restaurantes?status=onboarding"
              className="hover:text-[#E94B3C] hover:underline"
            >
              {counts.onboarding} em {RESTAURANT_STATUS_LABELS.onboarding.toLowerCase()}
            </Link>
          )}
          {counts.churned > 0 && (
            <Link
              to="/admin/restaurantes?status=churned"
              className="hover:text-[#E94B3C] hover:underline"
            >
              {counts.churned} cancelados
            </Link>
          )}
        </div>
      )}
    </div>
  )
}

function StatCard({
  label,
  value,
  loading,
  to,
  tone,
  subtitle,
}: {
  label: string
  value: number | string | undefined
  loading: boolean
  to?: string
  tone?: 'success' | 'info' | 'warn' | 'danger'
  subtitle?: string
}) {
  const toneClass = {
    success: 'border-[#FFD0B0] bg-[#FFF6EC]',
    info: 'border-[#FFC757] bg-[#FFF6EC]',
    warn: 'border-[#FFB07A] bg-[#FFE8D4]',
    danger: 'border-[#E94B3C]/40 bg-[#FFF6EC]',
  }[tone ?? 'success']
  const cardTone = tone ? toneClass : 'border-zinc-200 bg-white'

  const content = (
    <div className={cn('rounded-lg border px-4 py-3 shadow-sm', cardTone)}>
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
        {label}
      </p>
      <p className="mt-1 text-2xl font-semibold text-zinc-900">
        {loading ? '—' : (value ?? 0)}
      </p>
      {subtitle && (
        <p className="mt-0.5 text-xs text-zinc-400">{subtitle}</p>
      )}
    </div>
  )

  if (!to) return content
  return (
    <Link to={to} className="block transition-opacity hover:opacity-90">
      {content}
    </Link>
  )
}

function Panel({
  title,
  icon,
  children,
}: {
  title: string
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center gap-2 text-zinc-700">
        {icon}
        <h2 className="text-sm font-semibold">{title}</h2>
      </div>
      <div className="space-y-2">{children}</div>
    </section>
  )
}

function MetricRow({
  label,
  value,
  loading,
  to,
  highlight,
}: {
  label: string
  value: number | string | undefined
  loading: boolean
  to?: string
  highlight?: boolean
}) {
  const content = (
    <div className="flex items-center justify-between text-sm">
      <span className="text-zinc-500">{label}</span>
      <span
        className={cn(
          'font-semibold tabular-nums',
          highlight ? 'text-[#D03F32]' : 'text-zinc-900'
        )}
      >
        {loading ? '—' : (value ?? 0)}
      </span>
    </div>
  )

  if (!to) return content
  return (
    <Link to={to} className="block rounded-md transition-colors hover:bg-[#FFF6EC]">
      {content}
    </Link>
  )
}

function AlertTypeBadge({
  type,
}: {
  type: AdminHomeOverview['alerts'][number]['type']
}) {
  const config: Record<
    AdminHomeOverview['alerts'][number]['type'],
    { label: string; className: string }
  > = {
    no_activity: {
      label: 'Sem pedidos',
      className: 'bg-[#FF8A3C]/20 text-[#A83228] ring-[#FF8A3C]',
    },
    incomplete_onboarding: {
      label: 'Onboarding incompleto',
      className: 'bg-[#FFE8D4] text-[#D03F32] ring-[#FFB07A]',
    },
    incomplete_menu: {
      label: 'Cardápio incompleto',
      className: 'bg-[#FFC757]/35 text-[#252525] ring-[#FFC757]',
    },
    no_active_survey: {
      label: 'Sem pesquisa',
      className: 'bg-[#FFF6EC] text-[#D03F32] ring-[#FFD0B0]',
    },
    no_survey_responses: {
      label: 'Sem respostas',
      className: 'bg-zinc-100 text-zinc-700 ring-zinc-200',
    },
  }

  const item = config[type]

  return (
    <span
      className={cn(
        'inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset',
        item.className
      )}
    >
      {item.label}
    </span>
  )
}
