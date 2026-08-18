import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react'
import { useParams } from 'react-router-dom'
import {
  Plus,
  Filter,
  GripVertical,
  Eye,
  Pencil,
  Copy,
  Clock,
  Wine,
  Trash2,
  Percent,
  Star,
  UtensilsCrossed,
  CakeSlice,
  CupSoda,
  Beer,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { useDragReorder, type DragReorder } from '@/hooks/useDragReorder'
import {
  getMenuOverview,
  reorderMenuResource,
  updateMenuLanguage,
  updateMenuProduct,
  type Menu,
  type MenuCategory,
  type MenuHighlight,
  type MenuLanguage,
  type MenuOffer,
  type MenuOverview,
  type MenuProduct,
  type MenuResource,
} from '@/services/menu'

const SECTIONS: Record<string, string> = {
  produtos: 'Produtos do Cardápio',
  categorias: 'Categorias',
  menus: 'Menus',
  destaques: 'Destaques',
  ofertas: 'Ofertas',
  traducoes: 'Traduções',
}

const MENU_ICONS: Record<string, LucideIcon> = {
  percent: Percent,
  star: Star,
  utensils: UtensilsCrossed,
  cake: CakeSlice,
  cup: CupSoda,
  beer: Beer,
}

const ALL_MENUS = 'Todos os Menus'
const ALL_CATEGORIES = 'Todas as categorias'

const currency = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

function formatPrice(cents: number): string {
  return currency.format(cents / 100)
}

function useMenuOverview() {
  const [data, setData] = useState<MenuOverview | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    try {
      setData(await getMenuOverview())
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível carregar o cardápio.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  return { data, loading, reload: load }
}

/** Reordena localmente enquanto arrasta e persiste a ordem final na API. */
function useMenuReorder<T extends { id: string }>(
  resource: MenuResource,
  setItems: Dispatch<SetStateAction<T[]>>,
  enabled: boolean,
  reload: () => Promise<void>
): DragReorder {
  return useDragReorder(setItems, {
    enabled,
    onCommit: async (items) => {
      try {
        await reorderMenuResource(
          resource,
          items.map((item) => item.id)
        )
      } catch (error) {
        toast.error(getApiErrorMessage(error, 'Não foi possível salvar a nova ordem.'))
        void reload()
      }
    },
  })
}

export default function Cardapio() {
  const { section } = useParams()
  const title = (section && SECTIONS[section]) || 'Cardápio'

  if (section === 'produtos') {
    return <ProdutosDoCardapio />
  }

  if (section === 'categorias') {
    return <CategoriasDoCardapio />
  }

  if (section === 'menus') {
    return <MenusDoCardapio />
  }

  if (section === 'destaques') {
    return <DestaquesDoCardapio />
  }

  if (section === 'ofertas') {
    return <OfertasDoCardapio />
  }

  if (section === 'traducoes') {
    return <TraducoesDoCardapio />
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900">{title}</h1>
      <div className="rounded-lg border border-zinc-200 bg-white px-6 py-16 text-center">
        <p className="text-sm text-zinc-500">Esta tela será implementada em breve.</p>
      </div>
    </div>
  )
}

function TraducoesDoCardapio() {
  const { data, loading, reload } = useMenuOverview()
  const [languages, setLanguages] = useState<MenuLanguage[]>([])
  const canManage = data?.permissions.manage ?? false
  const drag = useMenuReorder('languages', setLanguages, canManage, reload)

  useEffect(() => {
    if (data) setLanguages(data.languages)
  }, [data])

  async function toggleLanguage(language: MenuLanguage) {
    const next = !language.is_enabled
    setLanguages((prev) =>
      prev.map((item) =>
        item.id === language.id ? { ...item, is_enabled: next } : item
      )
    )
    try {
      await updateMenuLanguage(language.id, { is_enabled: next })
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível atualizar o idioma.'))
      void reload()
    }
  }

  if (loading) return <SectionLoading />

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
        Multilinguagens
      </h1>

      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
        <div className="grid grid-cols-[28px_1fr_88px_72px] gap-4 border-b border-zinc-100 px-4 py-3 text-xs font-semibold tracking-wide text-zinc-400 uppercase">
          <span className="sr-only">Ordem</span>
          <span>Linguagem</span>
          <span className="text-right">Bandeira</span>
          <span className="text-right">Status</span>
        </div>

        {languages.map((lang, index) => (
          <div
            key={lang.id}
            {...drag.itemProps(lang.id)}
            className={cn(
              'grid grid-cols-[28px_1fr_88px_72px] items-center gap-4 px-4 py-3',
              index % 2 === 0 ? 'bg-zinc-50' : 'bg-white',
              index < languages.length - 1 && 'border-b border-zinc-100',
              drag.isDragging(lang.id) && 'opacity-50'
            )}
          >
            <DragHandle drag={drag} id={lang.id} />

            {lang.is_default ? (
              <span className="text-sm text-zinc-800">{lang.name}</span>
            ) : (
              <button
                type="button"
                className="cursor-pointer justify-self-start text-left text-sm text-blue-600 transition-colors hover:text-blue-700"
              >
                {lang.name}
              </button>
            )}

            <span className="justify-self-end text-xl leading-none" aria-hidden>
              {lang.flag}
            </span>

            <button
              type="button"
              role="switch"
              aria-checked={lang.is_enabled}
              aria-label={`Ativar ${lang.name}`}
              disabled={!canManage}
              onClick={() => void toggleLanguage(lang)}
              className={cn(
                'relative h-5 w-9 justify-self-end rounded-full transition-colors',
                canManage ? 'cursor-pointer' : 'cursor-not-allowed opacity-60',
                lang.is_enabled ? 'bg-emerald-500' : 'bg-zinc-300'
              )}
            >
              <span
                className={cn(
                  'absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform',
                  lang.is_enabled && 'translate-x-4'
                )}
              />
            </button>
          </div>
        ))}

        {languages.length === 0 && (
          <EmptyRow>Nenhum idioma configurado.</EmptyRow>
        )}
      </div>
    </div>
  )
}

function OfertasDoCardapio() {
  const { data, loading, reload } = useMenuOverview()
  const [offers, setOffers] = useState<MenuOffer[]>([])
  const canManage = data?.permissions.manage ?? false
  const drag = useMenuReorder('offers', setOffers, canManage, reload)

  useEffect(() => {
    if (data) setOffers(data.offers)
  }, [data])

  if (loading) return <SectionLoading />

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Ofertas</h1>
        <button
          type="button"
          className="inline-flex h-9 cursor-pointer items-center gap-1 self-start rounded-md bg-emerald-500 px-3 text-sm font-medium text-white transition-colors hover:bg-emerald-600 sm:self-auto"
        >
          <Plus size={14} />
          Adicionar Nova Oferta
        </button>
      </div>

      <div className="space-y-3 rounded-lg border border-zinc-200 bg-zinc-50/60 p-3 sm:p-4">
        {offers.map((item) => (
          <OfferRow key={item.id} item={item} drag={drag} />
        ))}

        {offers.length === 0 && (
          <div className="rounded-lg border border-zinc-200 bg-white px-6 py-12 text-center text-sm text-zinc-400">
            Nenhuma oferta cadastrada.
          </div>
        )}
      </div>

      <button
        type="button"
        className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-emerald-500 text-sm font-medium text-white transition-colors hover:bg-emerald-600"
      >
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-white/70">
          <Plus size={12} />
        </span>
        Adicionar Nova Oferta
      </button>
    </div>
  )
}

function OfferRow({ item, drag }: { item: MenuOffer; drag: DragReorder }) {
  const [imgError, setImgError] = useState(false)

  return (
    <div
      {...drag.itemProps(item.id)}
      className={cn(
        'flex items-center gap-5 rounded-lg border border-zinc-200 bg-white px-3 py-3 sm:px-4',
        drag.isDragging(item.id) && 'opacity-50'
      )}
    >
      <DragHandle drag={drag} id={item.id} />

      {!item.image_url || imgError ? (
        <div className="ml-1 flex h-16 w-16 shrink-0 items-center justify-center rounded-md bg-zinc-200 text-xs text-zinc-500">
          Sem foto
        </div>
      ) : (
        <img
          src={item.image_url}
          alt={item.title}
          draggable={false}
          onError={() => setImgError(true)}
          className="ml-1 h-16 w-16 shrink-0 rounded-md object-cover"
        />
      )}

      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="font-semibold text-zinc-900">{item.title}</p>
        {item.description && (
          <p className="text-sm text-zinc-500">{item.description}</p>
        )}
      </div>

      <div className="flex w-[92px] shrink-0 flex-col items-end gap-2">
        <VisibilityBadge visible={item.is_visible} />
        <div className="flex items-center gap-1 rounded-md border border-zinc-200 bg-white p-0.5">
          <IconAction label="Editar">
            <Pencil size={14} />
          </IconAction>
          <IconAction label="Agendamento">
            <Clock size={14} />
          </IconAction>
          <IconAction label="Excluir">
            <Trash2 size={14} />
          </IconAction>
        </div>
      </div>
    </div>
  )
}

function DestaquesDoCardapio() {
  const { data, loading, reload } = useMenuOverview()
  const [highlights, setHighlights] = useState<MenuHighlight[]>([])
  const canManage = data?.permissions.manage ?? false
  const drag = useMenuReorder('highlights', setHighlights, canManage, reload)

  useEffect(() => {
    if (data) setHighlights(data.highlights)
  }, [data])

  if (loading) return <SectionLoading />

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Destaques</h1>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-md bg-emerald-500 px-3 text-sm font-medium text-white transition-colors hover:bg-emerald-600"
          >
            <Plus size={14} />
            Adicionar Novo Destaque
          </button>
          <button
            type="button"
            className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-700 transition-colors hover:bg-zinc-50"
          >
            <Filter size={14} />
            Filtro
          </button>
        </div>
      </div>

      <div className="space-y-3 rounded-lg border border-zinc-200 bg-zinc-50/60 p-3 sm:p-4">
        {highlights.map((item) => (
          <HighlightRow key={item.id} item={item} drag={drag} />
        ))}

        {highlights.length === 0 && (
          <div className="rounded-lg border border-zinc-200 bg-white px-6 py-12 text-center text-sm text-zinc-400">
            Nenhum destaque cadastrado.
          </div>
        )}
      </div>

      <button
        type="button"
        className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-emerald-500 text-sm font-medium text-white transition-colors hover:bg-emerald-600"
      >
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-white/70">
          <Plus size={12} />
        </span>
        Adicionar Novo Destaque
      </button>
    </div>
  )
}

function HighlightRow({
  item,
  drag,
}: {
  item: MenuHighlight
  drag: DragReorder
}) {
  const [imgError, setImgError] = useState(false)

  return (
    <div
      {...drag.itemProps(item.id)}
      className={cn(
        'flex items-center gap-4 rounded-lg border border-zinc-200 bg-white px-3 py-3 sm:px-4',
        drag.isDragging(item.id) && 'opacity-50'
      )}
    >
      <DragHandle drag={drag} id={item.id} />

      {!item.image_url || imgError ? (
        <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded-md bg-zinc-200 text-xs text-zinc-500 sm:h-20 sm:w-28">
          Sem foto
        </div>
      ) : (
        <img
          src={item.image_url}
          alt={item.title || item.eyebrow || 'Destaque'}
          draggable={false}
          onError={() => setImgError(true)}
          className="h-16 w-24 shrink-0 rounded-md object-cover sm:h-20 sm:w-28"
        />
      )}

      <div className="min-w-0 flex-1 space-y-0.5">
        {item.eyebrow && <p className="text-xs text-zinc-400">{item.eyebrow}</p>}
        {item.title && (
          <p className="font-semibold text-zinc-900">{item.title}</p>
        )}
        {item.description && (
          <p className="text-sm text-zinc-500">{item.description}</p>
        )}
      </div>

      <div className="flex w-[92px] shrink-0 flex-col items-end gap-2">
        <VisibilityBadge visible={item.is_visible} />
        <div className="flex items-center gap-1 rounded-md border border-zinc-200 bg-white p-0.5">
          <IconAction label="Editar">
            <Pencil size={14} />
          </IconAction>
          <IconAction label="Agendamento">
            <Clock size={14} />
          </IconAction>
          <IconAction label="Excluir">
            <Trash2 size={14} />
          </IconAction>
        </div>
      </div>
    </div>
  )
}

function MenusDoCardapio() {
  const { data, loading, reload } = useMenuOverview()
  const [menus, setMenus] = useState<Menu[]>([])
  const canManage = data?.permissions.manage ?? false
  const drag = useMenuReorder('menus', setMenus, canManage, reload)

  useEffect(() => {
    if (data) setMenus(data.menus)
  }, [data])

  if (loading) return <SectionLoading />

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Menus</h1>
        <button
          type="button"
          className="inline-flex h-9 cursor-pointer items-center gap-1 self-start rounded-md bg-emerald-500 px-3 text-sm font-medium text-white transition-colors hover:bg-emerald-600 sm:self-auto"
        >
          <Plus size={14} />
          Adicionar Novo Menu
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
        {menus.map((menu, index) => {
          const Icon = MENU_ICONS[menu.icon] ?? UtensilsCrossed
          return (
            <div
              key={menu.id}
              {...drag.itemProps(menu.id)}
              className={cn(
                'flex items-center gap-5 bg-white px-4 py-3',
                index < menus.length - 1 && 'border-b border-zinc-100',
                drag.isDragging(menu.id) && 'opacity-50'
              )}
            >
              <DragHandle drag={drag} id={menu.id} />

              <div className="ml-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-white">
                <Icon size={16} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <p className="font-semibold uppercase text-zinc-900">{menu.name}</p>
                  {menu.description && (
                    <p className="text-sm text-zinc-500">{menu.description}</p>
                  )}
                </div>
              </div>

              <div className="flex w-[148px] shrink-0 items-center justify-end gap-2">
                <VisibilityBadge visible={menu.is_visible} />
                <div className="flex w-[84px] items-center justify-end gap-1">
                  <IconAction label="Editar">
                    <Pencil size={14} />
                  </IconAction>
                  <IconAction label="Agendamento">
                    <Clock size={14} />
                  </IconAction>
                  {menu.is_system ? (
                    <span className="inline-flex h-7 w-7" aria-hidden />
                  ) : (
                    <IconAction label="Excluir">
                      <Trash2 size={14} />
                    </IconAction>
                  )}
                </div>
              </div>
            </div>
          )
        })}

        {menus.length === 0 && <EmptyRow>Nenhum menu cadastrado.</EmptyRow>}
      </div>

      <button
        type="button"
        className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-emerald-500 text-sm font-medium text-white transition-colors hover:bg-emerald-600"
      >
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-white/70">
          <Plus size={12} />
        </span>
        Adicionar Novo Menu
      </button>
    </div>
  )
}

function CategoriasDoCardapio() {
  const { data, loading, reload } = useMenuOverview()
  const [categories, setCategories] = useState<MenuCategory[]>([])
  const [selectedMenuId, setSelectedMenuId] = useState<string | null>(null)
  const canManage = data?.permissions.manage ?? false
  const drag = useMenuReorder('categories', setCategories, canManage, reload)

  useEffect(() => {
    if (data) setCategories(data.categories)
  }, [data])

  const menus = useMemo(
    () =>
      (data?.menus ?? []).filter((menu) =>
        categories.some((category) => category.menu_id === menu.id)
      ),
    [data, categories]
  )

  const filtered = categories.filter(
    (category) => !selectedMenuId || category.menu_id === selectedMenuId
  )

  if (loading) return <SectionLoading />

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-3">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Categorias</h1>
          <div className="flex flex-wrap gap-2">
            <Pill
              active={selectedMenuId === null}
              onClick={() => setSelectedMenuId(null)}
            >
              {ALL_CATEGORIES}
            </Pill>
            {menus.map((menu) => (
              <Pill
                key={menu.id}
                active={selectedMenuId === menu.id}
                onClick={() => setSelectedMenuId(menu.id)}
              >
                {`MENU: ${menu.name}`}
              </Pill>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 lg:pt-1">
          <button
            type="button"
            className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-md bg-emerald-500 px-3 text-sm font-medium text-white transition-colors hover:bg-emerald-600"
          >
            <Plus size={14} />
            Adicionar Nova Categoria
          </button>
          <button
            type="button"
            className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-700 transition-colors hover:bg-zinc-50"
          >
            <Filter size={14} />
            Filtro
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
        {filtered.map((category, index) => (
          <div
            key={category.id}
            {...drag.itemProps(category.id)}
            className={cn(
              'flex items-center gap-3 px-4 py-3',
              index % 2 === 1 ? 'bg-zinc-50' : 'bg-white',
              index < filtered.length - 1 && 'border-b border-zinc-100',
              drag.isDragging(category.id) && 'opacity-50'
            )}
          >
            <DragHandle drag={drag} id={category.id} />

            <div className="min-w-0 flex-1">
              <p className="font-semibold uppercase text-zinc-900">{category.name}</p>
              <p className="mt-0.5 text-sm text-zinc-500 sm:hidden">
                {category.printer ? `${category.printer} · ` : ''}
                {formatProductsCount(category.products_count)}
              </p>
            </div>

            <div className="hidden min-w-[180px] text-sm text-zinc-500 sm:block">
              {category.printer && (
                <span className="mr-3 text-zinc-400">{category.printer}</span>
              )}
              {formatProductsCount(category.products_count)}
            </div>

            <div className="flex shrink-0 flex-col items-end gap-2">
              <div className="flex flex-col items-end gap-1">
                {category.is_visible && (
                  <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-xs font-medium text-white">
                    Visível
                  </span>
                )}
                {category.is_available && (
                  <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-medium text-white">
                    Disponível
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1 rounded-md border border-zinc-200 bg-white p-0.5">
                <IconAction label="Editar">
                  <Pencil size={14} />
                </IconAction>
                <IconAction label="Agendamento">
                  <Clock size={14} />
                </IconAction>
                <IconAction label="Excluir">
                  <Trash2 size={14} />
                </IconAction>
              </div>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <EmptyRow>Nenhuma categoria encontrada para este filtro.</EmptyRow>
        )}
      </div>

      <button
        type="button"
        className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-emerald-500 text-sm font-medium text-white transition-colors hover:bg-emerald-600"
      >
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-white/70">
          <Plus size={12} />
        </span>
        Adicionar Nova Categoria
      </button>
    </div>
  )
}

function ProdutosDoCardapio() {
  const { data, loading, reload } = useMenuOverview()
  const [products, setProducts] = useState<MenuProduct[]>([])
  const [selectedMenuId, setSelectedMenuId] = useState<string | null>(null)
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null)
  const canManage = data?.permissions.manage ?? false
  const drag = useMenuReorder('products', setProducts, canManage, reload)

  useEffect(() => {
    if (data) setProducts(data.products)
  }, [data])

  const allCategories = useMemo(() => data?.categories ?? [], [data])

  const menus = useMemo(
    () =>
      (data?.menus ?? []).filter((menu) =>
        allCategories.some((category) => category.menu_id === menu.id)
      ),
    [data, allCategories]
  )

  const categories = useMemo(
    () =>
      allCategories.filter(
        (category) => !selectedMenuId || category.menu_id === selectedMenuId
      ),
    [allCategories, selectedMenuId]
  )

  const visibleCategoryIds = useMemo(
    () =>
      new Set(
        (selectedCategoryId
          ? categories.filter((category) => category.id === selectedCategoryId)
          : categories
        ).map((category) => category.id)
      ),
    [categories, selectedCategoryId]
  )

  const filtered = useMemo(
    () => products.filter((product) => visibleCategoryIds.has(product.category_id)),
    [products, visibleCategoryIds]
  )

  function selectMenu(menuId: string | null) {
    setSelectedMenuId(menuId)
    setSelectedCategoryId(null)
  }

  async function toggleRecommend(product: MenuProduct) {
    const next = !product.is_recommended
    setProducts((prev) =>
      prev.map((item) =>
        item.id === product.id ? { ...item, is_recommended: next } : item
      )
    )
    try {
      await updateMenuProduct(product.id, { is_recommended: next })
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível atualizar o produto.'))
      void reload()
    }
  }

  if (loading) return <SectionLoading />

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
        Itens do cardápio
      </h1>

      {/* Menus */}
      <div className="flex flex-wrap gap-2">
        <Pill active={selectedMenuId === null} onClick={() => selectMenu(null)}>
          {ALL_MENUS}
        </Pill>
        {menus.map((menu) => (
          <Pill
            key={menu.id}
            active={selectedMenuId === menu.id}
            onClick={() => selectMenu(menu.id)}
          >
            {`MENU: ${menu.name}`}
          </Pill>
        ))}
      </div>

      <div className="border-t border-zinc-200" />

      {/* Categorias */}
      <div className="flex flex-wrap items-center gap-2">
        <Pill
          active={selectedCategoryId === null}
          onClick={() => setSelectedCategoryId(null)}
        >
          {ALL_CATEGORIES}
        </Pill>
        {categories.map((category) => (
          <Pill
            key={category.id}
            active={selectedCategoryId === category.id}
            onClick={() => setSelectedCategoryId(category.id)}
          >
            {category.name}
          </Pill>
        ))}
        <button
          type="button"
          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-blue-600 px-3 text-sm font-medium text-white transition-colors hover:bg-blue-700"
        >
          <Plus size={14} />
          Adicionar Categoria
        </button>
      </div>

      {/* Ações */}
      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-md bg-emerald-500 px-3 text-sm font-medium text-white transition-colors hover:bg-emerald-600"
        >
          <Plus size={14} />
          Adicionar Novo Item
        </button>
        <button
          type="button"
          className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-700 transition-colors hover:bg-zinc-50"
        >
          <Plus size={14} />
          Modelos de Opções
        </button>
        <button
          type="button"
          className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-700 transition-colors hover:bg-zinc-50"
        >
          <Filter size={14} />
          Filtro
        </button>
      </div>

      {/* Lista */}
      <div className="space-y-3">
        {filtered.map((item) => (
          <ProductRow
            key={item.id}
            item={item}
            drag={drag}
            canManage={canManage}
            onToggleRecommend={() => void toggleRecommend(item)}
          />
        ))}

        {filtered.length === 0 && (
          <div className="rounded-lg border border-zinc-200 bg-white px-6 py-12 text-center text-sm text-zinc-400">
            Nenhum item encontrado para este filtro.
          </div>
        )}
      </div>

      <button
        type="button"
        className="flex h-11 w-full cursor-pointer items-center justify-center gap-1 rounded-md bg-emerald-500 text-sm font-medium text-white transition-colors hover:bg-emerald-600"
      >
        <Plus size={16} />
        Adicionar Novo Item
      </button>
    </div>
  )
}

function Pill({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'h-8 cursor-pointer rounded-full px-3 text-sm font-medium transition-colors',
        active
          ? 'bg-blue-600 text-white'
          : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
      )}
    >
      {children}
    </button>
  )
}

function ProductRow({
  item,
  drag,
  canManage,
  onToggleRecommend,
}: {
  item: MenuProduct
  drag: DragReorder
  canManage: boolean
  onToggleRecommend: () => void
}) {
  const [imgError, setImgError] = useState(false)

  return (
    <div
      {...drag.itemProps(item.id)}
      className={cn(
        'rounded-lg border border-zinc-200 bg-zinc-50/80 p-3 sm:p-4',
        drag.isDragging(item.id) && 'opacity-50'
      )}
    >
      <div className="flex gap-3">
        <DragHandle drag={drag} id={item.id} className="mt-1" />

        {!item.image_url || imgError ? (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-md bg-zinc-200 text-xs text-zinc-500 sm:h-20 sm:w-20">
            Sem foto
          </div>
        ) : (
          <img
            src={item.image_url}
            alt={item.name}
            draggable={false}
            onError={() => setImgError(true)}
            className="h-16 w-16 shrink-0 rounded-md object-cover sm:h-20 sm:w-20"
          />
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-3 lg:flex-row lg:justify-between">
            <div className="min-w-0 space-y-1">
              <p className="font-semibold text-zinc-900">{item.name}</p>
              {item.description && (
                <p className="text-sm text-zinc-500">{item.description}</p>
              )}
              {item.modifiers.length > 0 && (
                <div className="space-y-0.5 pt-1">
                  {item.modifiers.map((modifier) => (
                    <p key={modifier} className="text-sm text-zinc-400">
                      {modifier}
                    </p>
                  ))}
                </div>
              )}
            </div>

            <div className="flex shrink-0 flex-col items-start gap-2 lg:items-end">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-zinc-800">
                  {formatPrice(item.price_cents)}
                </span>
                <Eye size={16} className="text-zinc-400" />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {item.is_visible && (
                  <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-xs font-medium text-white">
                    Visível
                  </span>
                )}
                {item.is_available && (
                  <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-medium text-white">
                    Disponível
                  </span>
                )}
                <label
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full bg-zinc-200 px-2 py-0.5 text-xs text-zinc-600',
                    canManage ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'
                  )}
                >
                  <input
                    type="checkbox"
                    checked={item.is_recommended}
                    disabled={!canManage}
                    onChange={onToggleRecommend}
                    className={cn(
                      'h-3 w-3 rounded border-zinc-300',
                      canManage ? 'cursor-pointer' : 'cursor-not-allowed'
                    )}
                  />
                  Recomendar
                </label>
              </div>

              <div className="flex items-center gap-1">
                <IconAction label="Editar">
                  <Pencil size={14} />
                </IconAction>
                <IconAction label="Duplicar">
                  <Copy size={14} />
                </IconAction>
                <IconAction label="Agendamento">
                  <Clock size={14} />
                </IconAction>
                <IconAction label="Opções">
                  <Wine size={14} />
                </IconAction>
                <IconAction label="Excluir">
                  <Trash2 size={14} />
                </IconAction>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function formatProductsCount(count: number): string {
  return count === 1 ? '1 produto associado' : `${count} produtos associados`
}

function SectionLoading() {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white px-6 py-16 text-center text-sm text-zinc-500">
      Carregando cardápio...
    </div>
  )
}

function EmptyRow({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-6 py-12 text-center text-sm text-zinc-400">{children}</div>
  )
}

function VisibilityBadge({ visible }: { visible: boolean }) {
  return (
    <span
      className={cn(
        'rounded-full px-2 py-0.5 text-xs font-medium text-white',
        visible ? 'bg-emerald-500' : 'bg-red-500'
      )}
    >
      {visible ? 'Visível' : 'Invisível'}
    </span>
  )
}

function DragHandle({
  drag,
  id,
  className,
}: {
  drag: DragReorder
  id: string
  className?: string
}) {
  const label = drag.enabled
    ? 'Arrastar para reordenar'
    : 'Você não tem permissão para reordenar'

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...drag.handleProps(id)}
      className={cn(
        'shrink-0 text-zinc-400 transition-colors',
        drag.enabled
          ? 'cursor-grab hover:text-zinc-600 active:cursor-grabbing'
          : 'cursor-not-allowed opacity-50',
        className
      )}
    >
      <GripVertical size={16} />
    </button>
  )
}

function IconAction({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded text-zinc-400 transition-colors hover:bg-zinc-200 hover:text-zinc-700"
    >
      {children}
    </button>
  )
}
