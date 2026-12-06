import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  IdCard,
  Moon,
  Search,
  ShoppingCart,
  Sun,
  UserCog,
  Wrench,
  Zap,
} from 'lucide-react'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SettingToggle } from '@/components/ui/setting-toggle'
import { centsToInput, parseCentsInput } from '@/lib/money'
import {
  getSalonTabletSettings,
  updateSalonTabletSettings,
  type SalonTabletSettings,
  type SalonTabletSettingsPatch,
} from '@/services/salonTabletSettings'
import { useSalonEdit } from '@/contexts/SalonEditContext'

type CategoryId =
  | 'funcionalidades'
  | 'marketing'
  | 'minha-conta'
  | 'carrinho'
  | 'energia'

const CATEGORIES: Array<{
  id: CategoryId
  label: string
  icon: React.ReactNode
}> = [
  { id: 'funcionalidades', label: 'Funcionalidades', icon: <Wrench size={16} /> },
  { id: 'marketing', label: 'Marketing & CRM', icon: <UserCog size={16} /> },
  { id: 'minha-conta', label: 'Minha Conta', icon: <IdCard size={16} /> },
  { id: 'carrinho', label: 'Carrinho de Compra', icon: <ShoppingCart size={16} /> },
  { id: 'energia', label: 'Economia de Energia', icon: <Zap size={16} /> },
]

type SettingKey = keyof SalonTabletSettings

interface SettingDef {
  key: SettingKey
  title: string
  description: string
  category: CategoryId
  keywords?: string[]
  expandable?: boolean
}

const SETTING_DEFS: SettingDef[] = [
  {
    key: 'call_waiter_enabled',
    title: 'Botão para chamar garçom',
    description:
      'Exibir botão que permite que o cliente chame o garçom pelo sistema.',
    category: 'funcionalidades',
    keywords: ['garçom', 'chamar'],
  },
  {
    key: 'about_page_enabled',
    title: 'Página de "Sobre"',
    description: 'Exibir a página no tablet com informações sobre restaurante.',
    category: 'funcionalidades',
    keywords: ['sobre'],
  },
  {
    key: 'ask_party_size_enabled',
    title: 'Quantidade de pessoas na mesa',
    description: 'Solicitar que a quantidade de pessoas na mesa seja definida.',
    category: 'funcionalidades',
    keywords: ['pessoas', 'mesa'],
  },
  {
    key: 'highlights_page_enabled',
    title: 'Página de destaques',
    description: 'Exibir página com os destaques definidos.',
    category: 'funcionalidades',
    keywords: ['destaques'],
  },
  {
    key: 'table_tabs_enabled',
    title: 'Comandas na mesa',
    description: 'Utilizar comandas vinculadas à mesa.',
    category: 'funcionalidades',
    keywords: ['comanda'],
  },
  {
    key: 'lock_tablet_after_close_enabled',
    title: 'Travar tablet após fechar a conta',
    description: 'Bloqueia o tablet automaticamente após uma conta ser finalizada.',
    category: 'funcionalidades',
    keywords: ['travar', 'bloquear'],
  },
  {
    key: 'highlight_prices_enabled',
    title: 'Preço nos destaques',
    description: 'Exibir preço dos produtos nos destaques.',
    category: 'funcionalidades',
  },
  {
    key: 'search_bar_enabled',
    title: 'Barra de busca',
    description: 'Exibir barra de busca.',
    category: 'funcionalidades',
    keywords: ['busca', 'pesquisar'],
  },
  {
    key: 'full_product_description_enabled',
    title: 'Descrição completa dos produtos',
    description: 'Exibir descrição completa dos produtos na listagem.',
    category: 'funcionalidades',
  },
  {
    key: 'cross_category_scroll_enabled',
    title: 'Rolagem dos produtos',
    description: 'Permitir scroll dos produtos entre categorias.',
    category: 'funcionalidades',
  },
  {
    key: 'order_product_qty_limit_enabled',
    title: 'Quantidade de produtos por pedido',
    description:
      'Definir quantidade mínima e máxima de produtos por pedido geral.',
    category: 'funcionalidades',
    expandable: true,
    keywords: ['quantidade', 'mínimo', 'máximo'],
  },
  {
    key: 'product_notes_enabled',
    title: 'Campo de observação',
    description: 'Exibir campo de observação nos produtos.',
    category: 'funcionalidades',
    keywords: ['observação', 'obs'],
  },
  {
    key: 'currency_symbol_enabled',
    title: 'Símbolo de moeda',
    description:
      'Exibir o símbolo da moeda antes dos valores mostrados ao cliente.',
    category: 'funcionalidades',
    keywords: ['moeda', 'r$'],
  },
  {
    key: 'collect_crm_data_enabled',
    title: 'Coletar dados do Tablet',
    description: 'Colete informações dos seus clientes para CRM.',
    category: 'marketing',
    keywords: ['crm', 'dados', 'cliente'],
  },
  {
    key: 'google_review_boost_enabled',
    title: 'Impulsionar avaliação no Google',
    description:
      'Direcione clientes satisfeitos para o Google e tenha avaliações positivas e destaque nas buscas.',
    category: 'marketing',
    expandable: true,
    keywords: ['google', 'avaliação', 'review'],
  },
  {
    key: 'proactive_survey_enabled',
    title: 'Avaliação pró-ativa no tablet',
    description:
      'Após o cliente pedir a conta, sugerir responder a pesquisa de satisfação.',
    category: 'marketing',
    keywords: ['pesquisa', 'satisfação', 'avaliar', 'pró-ativa'],
  },
  {
    key: 'my_account_page_enabled',
    title: 'Página "Minha Conta"',
    description: 'Exibir página de visualização de conta.',
    category: 'minha-conta',
  },
  {
    key: 'close_account_button_enabled',
    title: 'Botão para fechar a conta',
    description: 'Permitir que o cliente feche a conta pelo dispositivo.',
    category: 'minha-conta',
    keywords: ['fechar', 'conta'],
  },
  {
    key: 'couvert_enabled',
    title: 'Couvert artístico',
    description: 'Ativar e configurar couvert artístico.',
    category: 'carrinho',
    expandable: true,
    keywords: ['couvert'],
  },
  {
    key: 'limit_per_product_enabled',
    title: 'Quantidade de itens por produto',
    description:
      'Limitar quantas unidades de cada produto o cliente pode adicionar no carrinho.',
    category: 'carrinho',
  },
  {
    key: 'cart_total_enabled',
    title: 'Totalizador no carrinho',
    description: 'Exibir valor total no carrinho.',
    category: 'carrinho',
    keywords: ['total'],
  },
  {
    key: 'power_saving_enabled',
    title: 'Ativar modo economia de energia',
    description: 'Ativar economia de energia para os dispositivos.',
    category: 'energia',
    keywords: ['energia', 'economia'],
  },
]

const TOGGLE_KEYS = new Set<SettingKey>(
  SETTING_DEFS.map((item) => item.key).filter(
    (key) =>
      key !== 'order_product_qty_min' &&
      key !== 'order_product_qty_max' &&
      key !== 'google_review_url' &&
      key !== 'couvert_cents' &&
      key !== 'cart_max_items' &&
      key !== 'screen_brightness'
  )
)

export default function ConfiguracoesGerais() {
  const { setDirty, registerSaveHandler } = useSalonEdit()
  const [saved, setSaved] = useState<SalonTabletSettings | null>(null)
  const [draft, setDraft] = useState<SalonTabletSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [category, setCategory] = useState<CategoryId>('funcionalidades')
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [couvertInput, setCouvertInput] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      try {
        const data = await getSalonTabletSettings()
        if (!cancelled) {
          setSaved(data)
          setDraft(data)
          setCouvertInput(centsToInput(data.couvert_cents))
          setDirty(false)
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(
            getApiErrorMessage(error, 'Não foi possível carregar as configurações.')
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
  }, [setDirty])

  const draftRef = useRef(draft)
  draftRef.current = draft

  useEffect(() => {
    if (!saved || !draft) {
      setDirty(false)
      return
    }
    setDirty(JSON.stringify(saved) !== JSON.stringify(draft))
  }, [saved, draft, setDirty])

  useEffect(() => {
    registerSaveHandler(async () => {
      const current = draftRef.current
      if (!current) return
      try {
        const payload = {
          ...current,
          google_review_url: current.google_review_url?.trim() || null,
        }
        const next = await updateSalonTabletSettings(payload)
        setSaved(next)
        setDraft(next)
        setCouvertInput(centsToInput(next.couvert_cents))
        toast.success('Alterações salvas.')
      } catch (error) {
        toast.error(getApiErrorMessage(error, 'Não foi possível salvar.'))
        throw error
      }
    })
    return () => registerSaveHandler(null)
  }, [registerSaveHandler])

  useEffect(() => {
    return () => setDirty(false)
  }, [setDirty])

  const filteredDefs = useMemo(() => {
    const q = search.trim().toLowerCase()
    return SETTING_DEFS.filter((def) => {
      if (!q) return def.category === category
      const haystack = [def.title, def.description, ...(def.keywords ?? [])]
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [category, search])

  function applyPatch(partial: SalonTabletSettingsPatch) {
    if (!draft) return
    setDraft({ ...draft, ...partial })
  }

  function toggleExpand(key: string) {
    setExpanded((current) => ({ ...current, [key]: !current[key] }))
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-zinc-900">
          Configurações Gerais
        </h2>
        <p className="text-sm text-zinc-500">
          Preferências do tablet de atendimento no salão.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="rounded-lg border border-zinc-200 bg-white p-3 shadow-sm">
          <div className="relative mb-3">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
            />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar"
              className="h-9 pl-8 text-sm"
            />
          </div>
          <nav className="space-y-1">
            {CATEGORIES.map((item) => {
              const active = !search && category === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSearch('')
                    setCategory(item.id)
                  }}
                  className={cn(
                    'flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors',
                    active
                      ? 'bg-indigo-50 font-medium text-indigo-700'
                      : 'text-zinc-600 hover:bg-zinc-50'
                  )}
                >
                  <span className={active ? 'text-indigo-600' : 'text-zinc-400'}>
                    {item.icon}
                  </span>
                  <span className="flex-1">{item.label}</span>
                  <ChevronRight
                    size={14}
                    className={active ? 'text-indigo-500' : 'text-zinc-300'}
                  />
                </button>
              )
            })}
          </nav>
        </aside>

        <div className="space-y-3">
          {loading || !draft ? (
            <div className="rounded-lg border border-zinc-200 bg-white px-6 py-16 text-center text-sm text-zinc-500">
              Carregando configurações...
            </div>
          ) : (
            <>
              {!search && category === 'carrinho' && (
                <SettingCard
                  title="Quantidade de itens no carrinho"
                  description="Limitar a quantidade total de produtos por pedido que o cliente pode adicionar no carrinho. Use 0 para ilimitado."
                >
                  <NumberControl
                    value={draft.cart_max_items}
                    onChange={(value) => applyPatch({ cart_max_items: value })}
                  />
                </SettingCard>
              )}

              {!search && category === 'energia' && (
                <BrightnessCard
                  value={draft.screen_brightness}
                  onCommit={(value) => applyPatch({ screen_brightness: value })}
                />
              )}

              {filteredDefs.length === 0 ? (
                <div className="rounded-lg border border-zinc-200 bg-white px-6 py-12 text-center text-sm text-zinc-500">
                  Nenhuma configuração encontrada.
                </div>
              ) : (
                filteredDefs.map((def) => {
                  if (!TOGGLE_KEYS.has(def.key)) return null
                  const checked = Boolean(draft[def.key])
                  const isExpanded = Boolean(expanded[def.key])

                  return (
                    <div
                      key={def.key}
                      className="rounded-lg border border-zinc-200 bg-white shadow-sm"
                    >
                      <div className="flex items-start gap-3 px-4 py-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-zinc-900">{def.title}</p>
                            {def.expandable && (
                              <button
                                type="button"
                                onClick={() => toggleExpand(def.key)}
                                className="cursor-pointer rounded p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600"
                              >
                                <ChevronDown
                                  size={14}
                                  className={cn(
                                    'transition-transform',
                                    isExpanded && 'rotate-180'
                                  )}
                                />
                              </button>
                            )}
                          </div>
                          <p className="mt-0.5 text-sm text-zinc-500">
                            {def.description}
                          </p>
                        </div>
                        <SettingToggle
                          checked={checked}
                          onChange={(value) =>
                            applyPatch({
                              [def.key]: value,
                            } as SalonTabletSettingsPatch)
                          }
                        />
                      </div>

                      {def.expandable && isExpanded && (
                        <div className="border-t border-zinc-100 px-4 py-3">
                          {def.key === 'order_product_qty_limit_enabled' && (
                            <div className="grid gap-3 sm:grid-cols-2">
                              <div className="space-y-1.5">
                                <Label>Mínimo por pedido</Label>
                                <NumberControl
                                  value={draft.order_product_qty_min}
                                  disabled={!draft.order_product_qty_limit_enabled}
                                  onChange={(value) =>
                                    applyPatch({ order_product_qty_min: value })
                                  }
                                />
                              </div>
                              <div className="space-y-1.5">
                                <Label>Máximo por pedido</Label>
                                <NumberControl
                                  value={draft.order_product_qty_max}
                                  disabled={!draft.order_product_qty_limit_enabled}
                                  onChange={(value) =>
                                    applyPatch({ order_product_qty_max: value })
                                  }
                                />
                              </div>
                            </div>
                          )}

                          {def.key === 'google_review_boost_enabled' && (
                            <div className="space-y-1.5">
                              <Label htmlFor="google-review-url">
                                Link da avaliação no Google
                              </Label>
                              <Input
                                id="google-review-url"
                                value={draft.google_review_url ?? ''}
                                disabled={!draft.google_review_boost_enabled}
                                placeholder="https://g.page/r/..."
                                onChange={(event) =>
                                  applyPatch({
                                    google_review_url: event.target.value,
                                  })
                                }
                                onBlur={() => {
                                  applyPatch({
                                    google_review_url:
                                      draft.google_review_url?.trim() || null,
                                  })
                                }}
                              />
                            </div>
                          )}

                          {def.key === 'couvert_enabled' && (
                            <div className="space-y-1.5">
                              <Label htmlFor="couvert-price">
                                Valor do couvert (R$)
                              </Label>
                              <Input
                                id="couvert-price"
                                value={couvertInput}
                                disabled={!draft.couvert_enabled}
                                onChange={(event) =>
                                  setCouvertInput(event.target.value)
                                }
                                onBlur={() => {
                                  const cents = parseCentsInput(couvertInput)
                                  if (cents === null) {
                                    toast.error('Valor inválido.')
                                    setCouvertInput(
                                      centsToInput(draft.couvert_cents)
                                    )
                                    return
                                  }
                                  setCouvertInput(centsToInput(cents))
                                  applyPatch({ couvert_cents: cents })
                                }}
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function BrightnessCard({
  value,
  onCommit,
}: {
  value: number
  onCommit: (value: number) => void
}) {
  const [draft, setDraft] = useState(value)
  const draftRef = useRef(value)
  const draggingRef = useRef(false)

  useEffect(() => {
    if (!draggingRef.current) {
      draftRef.current = value
      setDraft(value)
    }
  }, [value])

  function commit() {
    draggingRef.current = false
    const next = draftRef.current
    if (next === value) return
    onCommit(next)
  }

  return (
    <div className="rounded-lg border border-zinc-200 bg-white px-4 py-3 shadow-sm">
      <p className="font-medium text-zinc-900">Brilho da tela</p>
      <p className="mt-0.5 text-sm text-zinc-500">
        Definir brilho de tela ideal para os dispositivos.
      </p>

      <div className="mt-4 space-y-2">
        <div className="flex items-center gap-3">
          <div className="flex shrink-0 items-center gap-1 text-xs text-zinc-400">
            <Moon size={14} />
            <span>0%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={draft}
            aria-label="Brilho da tela"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={draft}
            onPointerDown={(event) => {
              draggingRef.current = true
              event.currentTarget.setPointerCapture(event.pointerId)
            }}
            onChange={(event) => {
              const next = Number(event.target.value)
              draftRef.current = next
              setDraft(next)
            }}
            onPointerUp={commit}
            onPointerCancel={commit}
            onKeyUp={(event) => {
              if (
                event.key === 'ArrowLeft' ||
                event.key === 'ArrowRight' ||
                event.key === 'Home' ||
                event.key === 'End'
              ) {
                commit()
              }
            }}
            className="h-2 min-w-0 flex-1 cursor-pointer accent-indigo-600"
          />
          <div className="flex shrink-0 items-center gap-1 text-xs text-zinc-400">
            <span>100%</span>
            <Sun size={14} className="text-amber-500" />
          </div>
        </div>
        <p className="text-right text-xs font-medium text-zinc-600">{draft}%</p>
      </div>
    </div>
  )
}

function SettingCard({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white px-4 py-3 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-medium text-zinc-900">{title}</p>
          <p className="mt-0.5 text-sm text-zinc-500">{description}</p>
        </div>
        <div className="shrink-0">{children}</div>
      </div>
    </div>
  )
}

function NumberControl({
  value,
  onChange,
  disabled,
}: {
  value: number
  onChange: (value: number) => void
  disabled?: boolean
}) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        disabled={disabled || value <= 0}
        onClick={() => onChange(Math.max(0, value - 1))}
        className="h-8 w-8 cursor-pointer rounded-md border border-zinc-200 text-zinc-600 hover:bg-zinc-50 disabled:opacity-40"
      >
        −
      </button>
      <Input
        type="number"
        min={0}
        value={value}
        disabled={disabled}
        onChange={(event) => {
          const next = Number(event.target.value)
          if (!Number.isFinite(next)) return
          onChange(Math.max(0, Math.floor(next)))
        }}
        className="h-8 w-16 text-center"
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => onChange(value + 1)}
        className="h-8 w-8 cursor-pointer rounded-md border border-zinc-200 text-zinc-600 hover:bg-zinc-50 disabled:opacity-40"
      >
        +
      </button>
    </div>
  )
}
