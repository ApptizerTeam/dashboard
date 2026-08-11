import { useEffect, useMemo, useState } from 'react'
import { NavLink, useParams } from 'react-router-dom'
import { Copy, Check, MapPin, HelpCircle, Store, ChevronDown, Clock, Search, User, MoreVertical, ChevronLeft, ChevronRight, Filter } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { MultiSelect } from '@/components/ui/multi-select'
import { cn } from '@/lib/utils'
import { getMyRestaurant, updateMyRestaurant, getMyRestaurantHours, updateMyRestaurantHours, type RestaurantDayHours } from '@/services/restaurant'
import { toast } from '@/lib/toast'
import { isStoreOpenToday } from '@/lib/store-status'

const TABS = [
  { slug: 'sobre', label: 'Sobre a Loja' },
  { slug: 'horarios', label: 'Horários' },
  { slug: 'equipe', label: 'Equipe' },
  { slug: 'planos', label: 'Planos e Cobranças' },
  { slug: 'historico', label: 'Histórico de Alterações' },
  { slug: 'movimentacoes', label: 'Movimentações de Pedidos' },
] as const

type TabSlug = (typeof TABS)[number]['slug']

const SERVICE_OPTIONS = [
  'Atendimento em mesa',
  'Delivery',
  'Retirada',
  'Balcão',
]

const BUSINESS_AGE_OPTIONS = [
  'Menos de 1 ano',
  'Entre 1 e 5 anos',
  'Entre 5 e 10 anos',
  'Mais de 10 anos',
]

const REVENUE_OPTIONS = [
  'Até R$ 20 mil',
  'De R$ 20 mil a R$ 80 mil',
  'De R$ 80 mil a R$ 200 mil',
  'Acima de R$ 200 mil',
]

const STAFF_OPTIONS = [
  '1 a 5 pessoas',
  '6 a 15 pessoas',
  '16 a 50 pessoas',
  'Mais de 50 pessoas',
]

const POS_OPTIONS = [
  'Nenhum',
  'iFood',
  'Totvs',
  'Saipos',
  'Outros',
]

const CUISINE_OPTIONS = ['39', 'Americana', 'Brasileira', 'Italiana', 'Japonesa']

export default function Loja() {
  const { section } = useParams()
  const activeSlug = (TABS.some((t) => t.slug === section) ? section : 'sobre') as TabSlug

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Loja</h1>

      {/* Abas horizontais */}
      <nav className="flex gap-6 overflow-x-auto border-b border-zinc-200">
        {TABS.map((tab) => (
          <NavLink
            key={tab.slug}
            to={`/dashboard/loja/${tab.slug}`}
            className={cn(
              'shrink-0 cursor-pointer border-b-2 pb-2.5 text-sm transition-colors',
              activeSlug === tab.slug
                ? 'border-indigo-600 font-medium text-indigo-600'
                : 'border-transparent text-zinc-500 hover:text-blue-600'
            )}
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>

      {activeSlug === 'sobre' ? (
        <SobreALoja />
      ) : activeSlug === 'horarios' ? (
        <Horarios />
      ) : activeSlug === 'equipe' ? (
        <Equipe />
      ) : activeSlug === 'historico' ? (
        <Historico />
      ) : (
        <PlaceholderTab label={TABS.find((t) => t.slug === activeSlug)?.label ?? ''} />
      )}
    </div>
  )
}

function PlaceholderTab({ label }: { label: string }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white px-6 py-16 text-center">
      <p className="text-sm text-zinc-500">
        A aba <span className="font-medium text-zinc-700">{label}</span> será implementada em
        breve.
      </p>
    </div>
  )
}

function Historico() {
  const [dateRange, setDateRange] = useState('01/06/2026 - 01/06/2026')

  const columns = [
    'Ação',
    'Tipo',
    'Nome',
    'Detalhes',
    'De onde veio',
    'Data de alteração',
    'Usuário',
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-xl font-bold tracking-tight text-zinc-900">
          Histórico de alterações
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <input
              type="text"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="h-9 w-[210px] cursor-pointer rounded-md border border-zinc-200 bg-white px-3 pr-8 text-sm text-zinc-700 shadow-sm outline-none focus-visible:ring-1 focus-visible:ring-ring"
              aria-label="Período"
            />
            <ChevronDown
              size={14}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400"
            />
          </div>
          <button
            type="button"
            className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-700 shadow-sm transition-colors hover:bg-zinc-50"
          >
            <Filter size={14} className="text-zinc-500" />
            Filtro
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="w-full min-w-[900px] text-left">
          <thead>
            <tr className="border-b border-zinc-100">
              {columns.map((column) => (
                <th
                  key={column}
                  className="px-4 py-3 text-xs font-semibold tracking-wide text-zinc-400 uppercase"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td
                colSpan={columns.length}
                className="bg-zinc-50 px-4 py-3 text-sm text-zinc-500"
              >
                Nenhum resultado foi encontrado.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}

const MOCK_TEAM = [
  {
    id: '1',
    name: 'Crunchy American Diner',
    email: 'dinercrunchy@gmail.com',
    role: 'Administrador',
    status: 'Ativo' as const,
  },
]

function Equipe() {
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return MOCK_TEAM
    return MOCK_TEAM.filter(
      (member) =>
        member.name.toLowerCase().includes(q) ||
        member.email.toLowerCase().includes(q) ||
        member.role.toLowerCase().includes(q)
    )
  }, [query])

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage))
  const currentPage = Math.min(page, totalPages)
  const pageItems = filtered.slice((currentPage - 1) * perPage, currentPage * perPage)

  return (
    <div className="space-y-4 rounded-lg border border-zinc-200 bg-white p-4 sm:p-6">
      {/* Busca + convite */}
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
          className="h-10 cursor-pointer bg-blue-600 px-4 text-white hover:bg-blue-700"
        >
          Convidar pessoa
        </Button>
      </div>

      {/* Tabela */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left">
          <thead>
            <tr className="border-b border-zinc-100 text-sm text-zinc-500">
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
                      <p className="truncate text-sm font-semibold text-zinc-900">{member.name}</p>
                      <p className="truncate text-sm text-zinc-400">{member.email}</p>
                    </div>
                  </div>
                </td>
                <td className="py-4 pr-4 text-sm text-blue-600">{member.role}</td>
                <td className="py-4 pr-4">
                  <span className="inline-flex rounded-full bg-emerald-400 px-2.5 py-0.5 text-xs font-medium text-white">
                    {member.status}
                  </span>
                </td>
                <td className="py-4 text-right">
                  <button
                    type="button"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-zinc-200 text-zinc-500 transition-colors hover:bg-zinc-50"
                    aria-label={`Ações de ${member.name}`}
                  >
                    <MoreVertical size={16} />
                  </button>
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

      {/* Paginação */}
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
        <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-md border border-blue-500 px-2 text-sm font-medium text-blue-600">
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
    </div>
  )
}

const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const

const WEEKDAY_LABELS: Record<number, string> = {
  0: 'Domingo',
  1: 'Segunda-feira',
  2: 'Terça-feira',
  3: 'Quarta-feira',
  4: 'Quinta-feira',
  5: 'Sexta-feira',
  6: 'Sábado',
}

function defaultDays(): RestaurantDayHours[] {
  return Array.from({ length: 7 }, (_, weekday) => ({
    weekday,
    is_closed: false,
    open_time: '12:30',
    close_time: '23:00',
  }))
}

function Horarios() {
  const [days, setDays] = useState<RestaurantDayHours[]>(defaultDays)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const todayWeekday = new Date().getDay()
  const storeOpenNow = useMemo(() => isStoreOpenToday(days), [days])

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      try {
        const hours = await getMyRestaurantHours()
        if (cancelled) return
        setDays(hours.days)
      } catch {
        if (!cancelled) {
          toast.error('Não foi possível carregar os horários.')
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

  function updateDay(weekday: number, patch: Partial<RestaurantDayHours>) {
    setDays((prev) =>
      prev.map((day) => (day.weekday === weekday ? { ...day, ...patch } : day))
    )
  }

  function applyMondayToAll() {
    const monday = days.find((day) => day.weekday === 1)
    if (!monday) return
    setDays((prev) =>
      prev.map((day) => ({
        ...day,
        is_closed: monday.is_closed,
        open_time: monday.open_time,
        close_time: monday.close_time,
      }))
    )
    toast.success('Horário da segunda aplicado a todos os dias.')
  }

  async function handleSave() {
    for (const day of days) {
      if (!day.is_closed && day.open_time >= day.close_time) {
        toast.error(
          `Em ${WEEKDAY_LABELS[day.weekday]}, a abertura deve ser antes do fechamento.`
        )
        return
      }
    }

    setSaving(true)
    try {
      const hours = await updateMyRestaurantHours({
        days,
        channel: 'presencial',
      })
      setDays(hours.days)
      toast.success('Horários salvos com sucesso.')
      window.dispatchEvent(new CustomEvent('store-hours-updated'))
    } catch {
      toast.error('Erro ao salvar horários. Tente novamente.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-zinc-200/80 bg-white px-6 py-16 text-center text-sm text-zinc-500">
        Carregando horários...
      </div>
    )
  }

  const orderedDays = WEEKDAY_ORDER.map(
    (weekday) => days.find((day) => day.weekday === weekday)!
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-zinc-900">
            Funcionamento semanal
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Defina abertura e fechamento por dia — no padrão dos apps de delivery e PDV.
          </p>
        </div>
        <div
          className={cn(
            'inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium',
            storeOpenNow
              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
              : 'bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200'
          )}
        >
          <span
            className={cn(
              'h-1.5 w-1.5 rounded-full',
              storeOpenNow ? 'bg-emerald-500' : 'bg-zinc-400'
            )}
          />
          {storeOpenNow ? 'Aberta agora' : 'Fechada agora'}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-zinc-200/80 bg-white">
        <ul className="divide-y divide-zinc-100">
          {orderedDays.map((day) => {
            const isToday = day.weekday === todayWeekday
            return (
              <li
                key={day.weekday}
                className={cn(
                  'flex flex-col gap-3 px-4 py-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5',
                  isToday && 'bg-indigo-50/40'
                )}
              >
                <div className="flex min-w-[160px] items-center gap-3">
                  <DayToggle
                    checked={!day.is_closed}
                    onChange={(open) => updateDay(day.weekday, { is_closed: !open })}
                    label={`Abrir ${WEEKDAY_LABELS[day.weekday]}`}
                  />
                  <div>
                    <p className="text-sm font-medium text-zinc-900">
                      {WEEKDAY_LABELS[day.weekday]}
                    </p>
                    {isToday && (
                      <p className="text-[11px] font-medium tracking-wide text-indigo-600 uppercase">
                        Hoje
                      </p>
                    )}
                  </div>
                </div>

                {day.is_closed ? (
                  <p className="text-sm text-zinc-400 sm:pr-1">Fechado</p>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <TimeField
                      value={day.open_time}
                      onChange={(open_time) => updateDay(day.weekday, { open_time })}
                      ariaLabel={`Abertura ${WEEKDAY_LABELS[day.weekday]}`}
                    />
                    <span className="text-xs text-zinc-400">até</span>
                    <TimeField
                      value={day.close_time}
                      onChange={(close_time) => updateDay(day.weekday, { close_time })}
                      ariaLabel={`Fechamento ${WEEKDAY_LABELS[day.weekday]}`}
                    />
                  </div>
                )}
              </li>
            )
          })}
        </ul>

        <div className="flex flex-col gap-3 border-t border-zinc-100 bg-zinc-50/70 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <button
            type="button"
            onClick={applyMondayToAll}
            className="cursor-pointer text-left text-sm font-medium text-indigo-600 transition-colors hover:text-indigo-700"
          >
            Aplicar horário da segunda a todos
          </button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="h-10 cursor-pointer bg-indigo-600 px-5 text-white hover:bg-indigo-700"
          >
            {saving ? 'Salvando...' : 'Salvar horários'}
          </Button>
        </div>
      </div>
    </div>
  )
}

function DayToggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors',
        checked ? 'bg-indigo-600' : 'bg-zinc-300'
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform',
          checked && 'translate-x-5'
        )}
      />
    </button>
  )
}

function TimeField({
  value,
  onChange,
  ariaLabel,
}: {
  value: string
  onChange: (value: string) => void
  ariaLabel: string
}) {
  return (
    <div className="relative">
      <input
        type="time"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
        className="h-9 w-[7.25rem] cursor-pointer rounded-lg border border-zinc-200 bg-white px-3 pr-8 text-sm tabular-nums text-zinc-800 outline-none transition-shadow focus-visible:border-indigo-300 focus-visible:ring-2 focus-visible:ring-indigo-100 [color-scheme:light] [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0"
      />
      <Clock
        size={14}
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400"
      />
    </div>
  )
}

function SobreALoja() {
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [cuisine, setCuisine] = useState('')
  const [description, setDescription] = useState('')
  const [address, setAddress] = useState('')
  const [showOnlyNeighborhood, setShowOnlyNeighborhood] = useState(false)
  const [services, setServices] = useState<string[]>([])
  const [businessAge, setBusinessAge] = useState('')
  const [revenue, setRevenue] = useState('')
  const [staff, setStaff] = useState('')
  const [posSystem, setPosSystem] = useState('')
  const [copied, setCopied] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const remaining = useMemo(() => Math.max(0, 200 - description.length), [description])

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      try {
        const restaurant = await getMyRestaurant()
        if (cancelled) return
        setCode(restaurant.code ?? '')
        setName(restaurant.name ?? '')
        setCuisine(restaurant.cuisine ?? '')
        setDescription(restaurant.description ?? '')
        setAddress(restaurant.address ?? '')
        setShowOnlyNeighborhood(restaurant.show_only_neighborhood)
        setServices(restaurant.services ?? [])
        setBusinessAge(restaurant.business_age ?? '')
        setRevenue(restaurant.revenue_band ?? '')
        setStaff(restaurant.staff_band ?? '')
        setPosSystem(restaurant.pos_system ?? '')
      } catch {
        if (!cancelled) {
          toast.error(
            'Não foi possível carregar os dados da loja. Confirme que sua conta está vinculada a um restaurante.'
          )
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

  async function copyCode() {
    if (!code) return
    await navigator.clipboard.writeText(code)
    setCopied(true)
    toast.success('Código copiado.')
    setTimeout(() => setCopied(false), 1500)
  }

  async function handleSave() {
    setSaving(true)
    try {
      const restaurant = await updateMyRestaurant({
        name: name.trim(),
        cuisine: cuisine || null,
        description: description || null,
        address: address || null,
        show_only_neighborhood: showOnlyNeighborhood,
        services,
        business_age: businessAge || null,
        revenue_band: revenue || null,
        staff_band: staff || null,
        pos_system: posSystem || null,
      })
      setCode(restaurant.code ?? '')
      toast.success('Alterações salvas com sucesso.')
    } catch {
      toast.error('Erro ao salvar. Tente novamente.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-white px-6 py-16 text-center text-sm text-zinc-500">
        Carregando dados da loja...
      </div>
    )
  }

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-6 space-y-6">
      {/* Código da loja */}
      <div className="inline-flex items-center gap-2 rounded-md bg-indigo-50 px-3 py-2 text-sm">
        <Store size={14} className="text-indigo-600" />
        <span className="font-medium text-zinc-700">Código da loja</span>
        <span className="font-semibold text-zinc-900">{code || '—'}</span>
        <button
          type="button"
          onClick={copyCode}
          disabled={!code}
          className="cursor-pointer text-indigo-600 transition-colors hover:text-indigo-700 disabled:opacity-40"
          aria-label="Copiar código da loja"
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
        </button>
      </div>

      {/* Nome + estilo */}
      <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
        <div className="space-y-1.5">
          <Label htmlFor="store-name" className="text-zinc-800">
            Nome do estabelecimento
          </Label>
          <Input
            id="store-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-10 border-zinc-200 bg-white"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cuisine" className="text-zinc-800">
            Estilo de culinária
          </Label>
          <SelectField
            id="cuisine"
            value={cuisine}
            onChange={setCuisine}
            options={CUISINE_OPTIONS}
            allowEmpty
          />
        </div>
      </div>

      {/* Descrição */}
      <div className="space-y-1.5">
        <Label htmlFor="description" className="text-zinc-800">
          Descrição
        </Label>
        <textarea
          id="description"
          value={description}
          maxLength={200}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          className="flex w-full resize-none rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus-visible:ring-1 focus-visible:ring-ring"
        />
        <p className="text-xs text-zinc-400">{remaining} caracteres restantes</p>
      </div>

      {/* Localização */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold tracking-wide text-zinc-400 uppercase">
          Localização
        </h3>
        <div className="space-y-1.5">
          <Label htmlFor="address" className="text-zinc-500">
            Endereço
          </Label>
          <div className="relative">
            <Input
              id="address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="h-10 border-zinc-200 bg-white pr-10"
            />
            <MapPin
              size={16}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400"
            />
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-700">
          <input
            type="checkbox"
            checked={showOnlyNeighborhood}
            onChange={(e) => setShowOnlyNeighborhood(e.target.checked)}
            className="h-4 w-4 cursor-pointer rounded border-zinc-300 text-indigo-600"
          />
          Exibir somente bairro e cidade no Delivery
          <HelpCircle size={14} className="text-zinc-400" />
        </label>
      </div>

      {/* Perfil da loja */}
      <div className="space-y-4">
        <h3 className="text-xs font-semibold tracking-wide text-zinc-400 uppercase">
          Perfil da loja
        </h3>

        <div className="grid gap-4 sm:grid-cols-2">
          <MultiSelect
            label="De quais maneiras você atende?"
            options={SERVICE_OPTIONS}
            value={services}
            onChange={setServices}
            placeholder="Selecione as formas de atendimento"
          />

          <SelectField
            label="Há quanto tempo seu negócio existe?"
            id="business-age"
            value={businessAge}
            onChange={setBusinessAge}
            options={BUSINESS_AGE_OPTIONS}
            allowEmpty
          />

          <SelectField
            label="Qual a faixa de faturamento mensal do estabelecimento?"
            id="revenue"
            value={revenue}
            onChange={setRevenue}
            options={REVENUE_OPTIONS}
            allowEmpty
          />

          <SelectField
            label="Quantas pessoas trabalham no estabelecimento?"
            id="staff"
            value={staff}
            onChange={setStaff}
            options={STAFF_OPTIONS}
            allowEmpty
          />

          <SelectField
            label="Qual sistema de gestão (frente de caixa, de emissão fiscal) utiliza?"
            id="pos-system"
            value={posSystem}
            onChange={setPosSystem}
            options={POS_OPTIONS}
            className="sm:col-span-1"
            allowEmpty
          />
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <Button
          type="button"
          onClick={handleSave}
          disabled={saving || !name.trim()}
          className="h-10 cursor-pointer bg-indigo-600 px-5 text-white hover:bg-indigo-700"
        >
          {saving ? 'Salvando...' : 'Salvar alterações'}
        </Button>
      </div>
    </div>
  )
}

function SelectField({
  id,
  label,
  value,
  onChange,
  options,
  className,
  allowEmpty,
}: {
  id: string
  label?: string
  value: string
  onChange: (value: string) => void
  options: string[]
  className?: string
  allowEmpty?: boolean
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <Label htmlFor={id} className="text-zinc-500">
          {label}
        </Label>
      )}
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex h-10 w-full cursor-pointer appearance-none rounded-md border border-zinc-200 bg-white px-3 pr-8 text-sm shadow-sm outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          {allowEmpty && <option value="">Selecione</option>}
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <ChevronDown
          size={14}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400"
        />
      </div>
    </div>
  )
}
