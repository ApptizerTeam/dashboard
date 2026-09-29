import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, ShieldCheck } from 'lucide-react'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { AdminAuditTimeline } from '@/components/admin/AdminAuditTimeline'
import {
  ADMIN_AUDIT_ACTION_LABELS,
  listAdminAuditLogs,
  type AdminAuditAction,
  type AdminAuditLogItem,
} from '@/services/adminAudit'

const ACTION_FILTERS: Array<{ id: 'all' | AdminAuditAction; label: string }> = [
  { id: 'all', label: 'Todas' },
  ...(
    Object.entries(ADMIN_AUDIT_ACTION_LABELS) as Array<
      [AdminAuditAction, string]
    >
  ).map(([id, label]) => ({ id, label })),
]

export default function AdminAuditoria() {
  const [searchParams, setSearchParams] = useSearchParams()
  const actionParam = searchParams.get('action')
  const initialAction: 'all' | AdminAuditAction =
    ACTION_FILTERS.some((item) => item.id === actionParam)
      ? (actionParam as 'all' | AdminAuditAction)
      : 'all'

  const [items, setItems] = useState<AdminAuditLogItem[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(searchParams.get('q') ?? '')
  const [action, setAction] = useState<'all' | AdminAuditAction>(initialAction)

  const debouncedSearch = useMemo(() => search.trim(), [search])

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      try {
        const data = await listAdminAuditLogs({
          action,
          search: debouncedSearch,
          limit: 100,
        })
        if (!cancelled) setItems(data)
      } catch (error) {
        if (!cancelled) {
          toast.error(
            getApiErrorMessage(error, 'Não foi possível carregar a auditoria.')
          )
          setItems([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [action, debouncedSearch])

  useEffect(() => {
    const params = new URLSearchParams()
    if (action !== 'all') params.set('action', action)
    if (debouncedSearch) params.set('q', debouncedSearch)
    setSearchParams(params, { replace: true })
  }, [action, debouncedSearch, setSearchParams])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Auditoria
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Rastro de ações sensíveis no console admin.
        </p>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative max-w-md flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar no resumo..."
            className="pl-9"
          />
        </div>
        <Link
          to="/admin/restaurantes"
          className="text-sm text-zinc-600 hover:underline"
        >
          Ver lojas →
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {ACTION_FILTERS.map((filter) => (
          <button
            key={filter.id}
            type="button"
            onClick={() => setAction(filter.id)}
            className={cn(
              'rounded-full px-3 py-1 text-xs font-medium transition-colors',
              action === filter.id
                ? 'bg-[#E94B3C] text-white'
                : 'bg-zinc-100 text-zinc-600 hover:bg-[#FFF6EC]'
            )}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <section className="rounded-lg border border-zinc-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-zinc-100 px-4 py-3">
          <ShieldCheck size={16} className="text-zinc-500" />
          <div>
            <h2 className="text-sm font-semibold text-zinc-800">
              Registros recentes
            </h2>
            <p className="text-xs text-zinc-500">
              {loading ? 'Carregando...' : `${items.length} evento(s)`}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="px-4 py-12 text-center text-sm text-zinc-500">
            Carregando auditoria...
          </div>
        ) : (
          <AdminAuditTimeline items={items} showRestaurant />
        )}
      </section>
    </div>
  )
}
