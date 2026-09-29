import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type Dispatch,
  type SetStateAction,
} from 'react'
import { createPortal } from 'react-dom'
import { useParams } from 'react-router-dom'
import {
  Plus,
  Filter,
  GripVertical,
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
  Soup,
  Sandwich,
  Fish,
  Pizza,
  Martini,
  Cookie,
  Croissant,
  Coffee,
  GlassWater,
  Minus,
  X,
  Camera,
  CircleHelp,
  Search,
  ChevronDown,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { ACCEPTED_IMAGE_TYPES, ImageError, prepareImageUpload } from '@/lib/image'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Input } from '@/components/ui/input'
import { Tooltip } from '@/components/ui/tooltip'
import { useDragReorder, type DragReorder } from '@/hooks/useDragReorder'
import { ProdutoModal } from '@/pages/dashboard/ProdutoModal'
import { ModelosOpcoesListaModal } from '@/pages/dashboard/ModelosOpcoesListaModal'
import { HarmonizacaoModal } from '@/pages/dashboard/HarmonizacaoModal'
import {
  CATEGORY_DESCRIPTION_MAX,
  createMenu,
  createMenuCategory,
  createMenuHighlight,
  createMenuOffer,
  deleteMenu,
  deleteMenuCategory,
  deleteMenuHighlight,
  deleteMenuOffer,
  deleteMenuProduct,
  duplicateMenuProduct,
  getCategorySchedules,
  getHighlightSchedules,
  getOfferSchedules,
  getMenuOverview,
  getMenuSchedules,
  getProductSchedules,
  removeMenuCategoryImage,
  removeMenuHighlightImage,
  removeMenuOfferImage,
  reorderMenuResource,
  replaceCategorySchedules,
  replaceHighlightSchedules,
  replaceOfferSchedules,
  replaceMenuSchedules,
  replaceProductSchedules,
  updateMenu,
  updateMenuCategory,
  updateMenuHighlight,
  updateMenuOffer,
  updateMenuLanguage,
  updateMenuProduct,
  uploadMenuCategoryImage,
  uploadMenuHighlightImage,
  uploadMenuOfferImage,
  uploadMenuProductImage,
  getMenuProduct,
  removeMenuProductImage,
  type Menu,
  type MenuCategory,
  type MenuHighlight,
  type MenuLanguage,
  type MenuOffer,
  type MenuOptionGroup,
  type MenuOverview,
  type MenuProduct,
  type MenuResource,
  type RestaurantPrinter,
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
  beer: Beer,
  utensils: UtensilsCrossed,
  star: Star,
  soup: Soup,
  sandwich: Sandwich,
  percent: Percent,
  cake: CakeSlice,
  fish: Fish,
  pizza: Pizza,
  wine: Wine,
  martini: Martini,
  cup: CupSoda,
  cookie: Cookie,
  croissant: Croissant,
  coffee: Coffee,
  glass: GlassWater,
}

const MENU_ICON_OPTIONS = [
  'beer',
  'utensils',
  'star',
  'soup',
  'sandwich',
  'percent',
  'cake',
  'fish',
  'pizza',
  'wine',
  'martini',
  'cup',
  'cookie',
  'croissant',
  'coffee',
  'glass',
] as const

type MenuIconKey = (typeof MENU_ICON_OPTIONS)[number]

const ALL_MENUS = 'Todos os Menus'
const ALL_CATEGORIES = 'Todas as categorias'

/** Filtro para os produtos que perderam a categoria quando ela foi excluída. */
const UNCATEGORIZED = 'uncategorized'

const currency = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

function formatPrice(cents: number): string {
  return currency.format(cents / 100)
}

/** Faixa cinza no 1º item, branco no 2º, intercalando; hover um tom mais escuro. */
function listRowTone(index: number) {
  return cn(
    'transition-colors hover:bg-zinc-100',
    index % 2 === 0 ? 'bg-zinc-50' : 'bg-white'
  )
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
              listRowTone(index),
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
                className="cursor-pointer justify-self-start text-left text-sm text-[#E94B3C] transition-colors hover:text-[#D03F32]"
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
                lang.is_enabled ? 'bg-[#E94B3C]' : 'bg-zinc-300'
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
  const [editing, setEditing] = useState<MenuOffer | null>(null)
  const [creating, setCreating] = useState(false)
  const [scheduling, setScheduling] = useState<MenuOffer | null>(null)
  const [deleting, setDeleting] = useState<MenuOffer | null>(null)
  const [hiding, setHiding] = useState<MenuOffer | null>(null)
  const [visibility, setVisibility] = useState<VisibilityFilterValue>('all')
  const [busy, setBusy] = useState(false)
  const canManage = data?.permissions.manage ?? false
  const drag = useMenuReorder('offers', setOffers, canManage, reload)

  useEffect(() => {
    if (data) setOffers(data.offers)
  }, [data])

  const counts = useMemo(
    () => ({
      total: offers.length,
      visible: offers.filter((item) => item.is_visible).length,
      invisible: offers.filter((item) => !item.is_visible).length,
    }),
    [offers]
  )

  const filtered = useMemo(
    () =>
      offers.filter((item) => {
        if (visibility === 'visible') return item.is_visible
        if (visibility === 'invisible') return !item.is_visible
        return true
      }),
    [offers, visibility]
  )

  function applySaved(saved: MenuOffer) {
    setOffers((prev) =>
      prev.some((item) => item.id === saved.id)
        ? prev.map((item) => (item.id === saved.id ? saved : item))
        : [...prev, saved]
    )
    setEditing(null)
    setCreating(false)
  }

  async function applyVisibility(item: MenuOffer, is_visible: boolean) {
    setOffers((prev) =>
      prev.map((row) => (row.id === item.id ? { ...row, is_visible } : row))
    )
    try {
      const saved = await updateMenuOffer(item.id, { is_visible })
      setOffers((prev) =>
        prev.map((row) => (row.id === saved.id ? saved : row))
      )
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível atualizar a oferta.'))
      void reload()
    }
  }

  function toggleVisible(item: MenuOffer) {
    if (item.is_visible) {
      setHiding(item)
      return
    }
    void applyVisibility(item, true)
  }

  async function confirmHide() {
    if (!hiding) return
    setBusy(true)
    await applyVisibility(hiding, false)
    setBusy(false)
    setHiding(null)
  }

  async function confirmDelete() {
    if (!deleting) return
    setBusy(true)
    try {
      await deleteMenuOffer(deleting.id)
      setOffers((prev) => prev.filter((item) => item.id !== deleting.id))
      toast.success('Oferta excluída.')
      setDeleting(null)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível excluir a oferta.'))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <SectionLoading />

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Ofertas</h1>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!canManage}
            onClick={() => setCreating(true)}
            className={cn(
              'inline-flex h-9 items-center gap-1 rounded-md bg-[#E94B3C] px-3 text-sm font-medium text-white transition-colors',
              canManage
                ? 'cursor-pointer hover:bg-[#D03F32]'
                : 'cursor-not-allowed opacity-60'
            )}
          >
            <Plus size={14} />
            Adicionar Nova Oferta
          </button>
          <VisibilityFilter
            counts={counts}
            value={visibility}
            onApply={setVisibility}
          />
        </div>
      </div>

      <div className="space-y-3 rounded-lg border border-zinc-200 bg-zinc-50/60 p-3 sm:p-4">
        {filtered.map((item, index) => (
          <OfferRow
            key={item.id}
            item={item}
            drag={drag}
            index={index}
            canManage={canManage}
            onEdit={() => setEditing(item)}
            onSchedule={() => setScheduling(item)}
            onDelete={() => setDeleting(item)}
            onToggleVisible={() => toggleVisible(item)}
          />
        ))}

        {filtered.length === 0 && (
          <div className="rounded-lg border border-zinc-200 bg-white px-6 py-12 text-center text-sm text-zinc-400">
            Nenhuma oferta encontrada para este filtro.
          </div>
        )}
      </div>

      <button
        type="button"
        disabled={!canManage}
        onClick={() => setCreating(true)}
        className={cn(
          'flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#E94B3C] text-sm font-medium text-white transition-colors',
          canManage
            ? 'cursor-pointer hover:bg-[#D03F32]'
            : 'cursor-not-allowed opacity-60'
        )}
      >
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-white/70">
          <Plus size={12} />
        </span>
        Adicionar Nova Oferta
      </button>

      {(editing || creating) && (
        <OfertaModal
          offer={editing}
          products={data?.products ?? []}
          categories={data?.categories ?? []}
          onClose={() => {
            setEditing(null)
            setCreating(false)
          }}
          onSaved={applySaved}
        />
      )}

      {scheduling && (
        <AgendamentoHorariosModal
          title="Horários ativos da oferta"
          entityId={scheduling.id}
          load={() => getOfferSchedules(scheduling.id)}
          save={(schedules) =>
            replaceOfferSchedules(scheduling.id, schedules).then(() => undefined)
          }
          onClose={() => setScheduling(null)}
        />
      )}

      {hiding && (
        <ConfirmDialog
          busy={busy}
          onCancel={() => setHiding(null)}
          onConfirm={() => void confirmHide()}
          message={
            <>
              <p>
                A oferta{' '}
                <strong>
                  {hiding.product_name ?? hiding.title ?? 'sem título'}
                </strong>{' '}
                ficará invisível.
              </p>
              <p>Deseja continuar?</p>
            </>
          }
        />
      )}

      {deleting && (
        <ConfirmDialog
          busy={busy}
          confirmLabel="EXCLUIR"
          onCancel={() => setDeleting(null)}
          onConfirm={() => void confirmDelete()}
          message={
            <>
              <p>
                A oferta{' '}
                <strong>
                  {deleting.product_name ?? deleting.title ?? 'sem título'}
                </strong>{' '}
                será excluída permanentemente.
              </p>
              <p>Essa ação não pode ser desfeita. Deseja continuar?</p>
            </>
          }
        />
      )}
    </div>
  )
}

function OfferRow({
  item,
  drag,
  index,
  canManage,
  onEdit,
  onSchedule,
  onDelete,
  onToggleVisible,
}: {
  item: MenuOffer
  drag: DragReorder
  index: number
  canManage: boolean
  onEdit: () => void
  onSchedule: () => void
  onDelete: () => void
  onToggleVisible: () => void
}) {
  const [imgError, setImgError] = useState(false)
  const label = item.product_name ?? item.title ?? 'Oferta sem item'

  return (
    <div
      {...drag.itemProps(item.id)}
      className={cn(
        'flex items-center gap-4 rounded-lg border border-zinc-200 px-3 py-3 sm:px-4',
        listRowTone(index),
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
          alt={label}
          draggable={false}
          onError={() => setImgError(true)}
          className="h-16 w-24 shrink-0 rounded-md object-cover sm:h-20 sm:w-28"
        />
      )}

      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="font-semibold text-zinc-900">{label}</p>
        {item.description && (
          <p className="text-sm text-zinc-500">{item.description}</p>
        )}
      </div>

      <div className="flex w-[92px] shrink-0 flex-col items-end gap-2">
        <StatusBadge
          on={item.is_visible}
          tone="visibility"
          onLabel="Visível"
          offLabel="Invisível"
          hint={
            item.is_visible
              ? 'Clique para esconder esta oferta'
              : 'Clique para exibir esta oferta'
          }
          disabled={!canManage}
          onClick={onToggleVisible}
        />
        <div className="flex items-center gap-1 rounded-md border border-zinc-200 bg-white p-0.5">
          <IconAction
            label={canManage ? 'Editar oferta' : 'Você não tem permissão para editar'}
            disabled={!canManage}
            onClick={onEdit}
          >
            <Pencil size={14} />
          </IconAction>
          <IconAction
            label={
              canManage
                ? 'Horários ativos'
                : 'Você não tem permissão para alterar horários'
            }
            disabled={!canManage}
            onClick={onSchedule}
          >
            <Clock size={14} />
          </IconAction>
          <IconAction
            label={
              canManage ? 'Excluir oferta' : 'Você não tem permissão para excluir'
            }
            disabled={!canManage}
            onClick={onDelete}
          >
            <Trash2 size={14} />
          </IconAction>
        </div>
      </div>
    </div>
  )
}

function OfertaModal({
  offer,
  products,
  categories,
  onClose,
  onSaved,
}: {
  offer: MenuOffer | null
  products: MenuProduct[]
  categories: MenuCategory[]
  onClose: () => void
  onSaved: (offer: MenuOffer) => void
}) {
  const [productId, setProductId] = useState(offer?.product_id ?? '')
  const [photo, setPhoto] = useState<{ blob: Blob; preview: string } | null>(null)
  const [photoRemoved, setPhotoRemoved] = useState(false)
  const [saving, setSaving] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  const preview =
    photo?.preview ?? (photoRemoved ? null : (offer?.image_url ?? null))
  const canSubmit = !saving

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo.preview)
    },
    [photo]
  )

  async function pickPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const blob = await prepareImageUpload(file)
      setPhoto({ blob, preview: URL.createObjectURL(blob) })
      setPhotoRemoved(false)
    } catch (error) {
      toast.error(
        error instanceof ImageError
          ? error.message
          : 'Não foi possível processar a imagem.'
      )
    }
  }

  async function save() {
    setSaving(true)
    const fields = {
      product_id: productId || null,
    }

    try {
      let saved = offer
        ? await updateMenuOffer(offer.id, fields)
        : await createMenuOffer(fields)

      if (photo) {
        saved = await uploadMenuOfferImage(saved.id, photo.blob)
      } else if (photoRemoved && offer?.image_url) {
        saved = await removeMenuOfferImage(saved.id)
      }

      toast.success(offer ? 'Oferta atualizada.' : 'Oferta criada.')
      onSaved(saved)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível salvar a oferta.'))
      setSaving(false)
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
        aria-labelledby="offer-modal-title"
        className="relative z-10 flex max-h-[92vh] w-full max-w-[640px] flex-col overflow-hidden rounded-lg bg-white shadow-xl"
      >
        <div className="border-b border-zinc-200 px-6 py-4">
          <h2
            id="offer-modal-title"
            className="text-lg font-semibold text-zinc-800"
          >
            {offer ? 'Editar Oferta' : 'Adicionar Nova Oferta'}
          </h2>
        </div>

        <div className="space-y-5 overflow-y-auto px-6 py-5">
          <div className="grid grid-cols-[120px_minmax(0,1fr)] items-start gap-3">
            <div className="flex items-center gap-1 pt-2 text-sm font-medium text-zinc-700">
              Foto:
              <Tooltip content="Imagem exibida na seção de ofertas do cardápio.">
                <span className="inline-flex text-zinc-400">
                  <CircleHelp size={14} />
                </span>
              </Tooltip>
            </div>
            <div>
              <input
                ref={fileInput}
                type="file"
                accept={ACCEPTED_IMAGE_TYPES}
                className="hidden"
                onChange={(event) => void pickPhoto(event)}
              />
              {preview ? (
                <div className="relative inline-block">
                  <img
                    src={preview}
                    alt=""
                    className="h-24 w-36 rounded-md border border-zinc-200 object-cover"
                  />
                  <button
                    type="button"
                    aria-label="Remover foto"
                    onClick={() => {
                      setPhoto(null)
                      setPhotoRemoved(true)
                    }}
                    className="absolute -top-1.5 -right-1.5 inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-zinc-800 text-white"
                  >
                    <X size={11} />
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    className="mt-1 block cursor-pointer text-xs text-[#E94B3C] hover:text-[#D03F32]"
                  >
                    Trocar foto
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="flex h-24 w-36 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed border-zinc-300 bg-zinc-50 text-xs font-medium uppercase tracking-wide text-zinc-500 hover:bg-zinc-100"
                >
                  <Plus size={16} />
                  Adicionar foto
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-[120px_minmax(0,1fr)] items-center gap-3">
            <span className="text-sm font-medium text-zinc-700">Item:</span>
            <ProductCategoryPicker
              value={productId}
              products={products}
              categories={categories}
              placeholder="Selecione um produto"
              onChange={setProductId}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-zinc-200 px-6 py-4">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={saving}
            className="uppercase"
          >
            Fechar
          </Button>
          <Button
            type="button"
            disabled={!canSubmit}
            onClick={() => void save()}
            className="bg-[#E94B3C] uppercase text-white hover:bg-[#D03F32]"
          >
            {saving ? 'Salvando…' : 'Salvar'}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  )
}

function ProductCategoryPicker({
  value,
  products,
  categories,
  placeholder,
  onChange,
}: {
  value: string
  products: MenuProduct[]
  categories: MenuCategory[]
  placeholder: string
  onChange: (productId: string) => void
}) {
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [menuStyle, setMenuStyle] = useState<CSSProperties>({})

  const selectedName = useMemo(() => {
    if (!value) return null
    return products.find((product) => product.id === value)?.name ?? null
  }, [products, value])

  const categoryNameById = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories]
  )

  const grouped = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const byCategory = new Map<string, MenuProduct[]>()

    for (const item of products) {
      if (needle && !item.name.toLowerCase().includes(needle)) continue
      const label = item.category_id
        ? (categoryNameById.get(item.category_id) ?? 'Sem categoria')
        : 'Sem categoria'
      const list = byCategory.get(label) ?? []
      list.push(item)
      byCategory.set(label, list)
    }

    return [...byCategory.entries()]
      .map(([name, items]) => ({
        name,
        items: [...items].sort((a, b) => a.name.localeCompare(b.name)),
      }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [products, categoryNameById, query])

  const updatePosition = useCallback(() => {
    const el = triggerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const gap = 4
    const preferred = 280
    const spaceBelow = window.innerHeight - rect.bottom - gap - 12
    const spaceAbove = rect.top - gap - 12
    const openUp = spaceBelow < 200 && spaceAbove > spaceBelow
    const maxHeight = Math.max(160, Math.min(preferred, openUp ? spaceAbove : spaceBelow))

    setMenuStyle({
      position: 'fixed',
      left: rect.left,
      width: rect.width,
      zIndex: 70,
      maxHeight,
      ...(openUp
        ? { bottom: window.innerHeight - rect.top + gap, top: 'auto' }
        : { top: rect.bottom + gap, bottom: 'auto' }),
    })
  }, [])

  useEffect(() => {
    if (!open) return
    updatePosition()
    function handleReposition() {
      updatePosition()
    }
    window.addEventListener('resize', handleReposition)
    window.addEventListener('scroll', handleReposition, true)
    return () => {
      window.removeEventListener('resize', handleReposition)
      window.removeEventListener('scroll', handleReposition, true)
    }
  }, [open, updatePosition])

  useEffect(() => {
    if (!open) return
    function handleClick(event: MouseEvent) {
      const target = event.target as Node
      if (triggerRef.current?.contains(target)) return
      if (menuRef.current?.contains(target)) return
      setOpen(false)
      setQuery('')
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation()
        setOpen(false)
        setQuery('')
      }
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  function choose(productId: string) {
    onChange(productId)
    setOpen(false)
    setQuery('')
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          setOpen((current) => !current)
          setQuery('')
        }}
        className={cn(
          'flex h-10 w-full items-center gap-2 rounded-md border border-zinc-300 bg-white px-3 text-left text-sm',
          selectedName ? 'text-zinc-800' : 'text-zinc-400',
          'cursor-pointer hover:bg-zinc-50'
        )}
      >
        <span className="min-w-0 flex-1 truncate">
          {selectedName ?? placeholder}
        </span>
        {selectedName && (
          <span
            role="button"
            tabIndex={0}
            aria-label="Limpar item"
            onClick={(event) => {
              event.stopPropagation()
              onChange('')
              setOpen(false)
              setQuery('')
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                event.stopPropagation()
                onChange('')
                setOpen(false)
                setQuery('')
              }
            }}
            className="inline-flex shrink-0 cursor-pointer text-zinc-400 hover:text-zinc-600"
          >
            <X size={14} />
          </span>
        )}
        <ChevronDown size={16} className="shrink-0 text-zinc-400" />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            style={menuStyle}
            className="flex flex-col overflow-hidden rounded-md border border-zinc-200 bg-white shadow-lg"
          >
            <div className="relative shrink-0 border-b border-zinc-100 p-2">
              <Search
                size={14}
                className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-zinc-400"
              />
              <Input
                autoFocus
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Pesquisar item..."
                className="h-9 border-zinc-200 pl-8"
              />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto py-1">
              {grouped.length === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-zinc-400">
                  Nenhum item encontrado.
                </p>
              ) : (
                grouped.map((group) => (
                  <div key={group.name} className="py-1">
                    <p className="px-3 py-1.5 text-xs font-semibold tracking-wide text-zinc-500 uppercase">
                      {group.name}
                    </p>
                    {group.items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => choose(item.id)}
                        className={cn(
                          'flex w-full cursor-pointer px-3 py-2 text-left text-sm text-zinc-800 hover:bg-[#FFF6EC]',
                          item.id === value && 'bg-[#FFF6EC]'
                        )}
                      >
                        {item.name}
                      </button>
                    ))}
                  </div>
                ))
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  )
}

function DestaquesDoCardapio() {
  const { data, loading, reload } = useMenuOverview()
  const [highlights, setHighlights] = useState<MenuHighlight[]>([])
  const [editing, setEditing] = useState<MenuHighlight | null>(null)
  const [creating, setCreating] = useState(false)
  const [scheduling, setScheduling] = useState<MenuHighlight | null>(null)
  const [deleting, setDeleting] = useState<MenuHighlight | null>(null)
  const [hiding, setHiding] = useState<MenuHighlight | null>(null)
  const [visibility, setVisibility] = useState<VisibilityFilterValue>('all')
  const [busy, setBusy] = useState(false)
  const canManage = data?.permissions.manage ?? false
  const drag = useMenuReorder('highlights', setHighlights, canManage, reload)

  useEffect(() => {
    if (data) setHighlights(data.highlights)
  }, [data])

  const counts = useMemo(
    () => ({
      total: highlights.length,
      visible: highlights.filter((item) => item.is_visible).length,
      invisible: highlights.filter((item) => !item.is_visible).length,
    }),
    [highlights]
  )

  const filtered = useMemo(
    () =>
      highlights.filter((item) => {
        if (visibility === 'visible') return item.is_visible
        if (visibility === 'invisible') return !item.is_visible
        return true
      }),
    [highlights, visibility]
  )

  function applySaved(saved: MenuHighlight) {
    setHighlights((prev) =>
      prev.some((item) => item.id === saved.id)
        ? prev.map((item) => (item.id === saved.id ? saved : item))
        : [...prev, saved]
    )
    setEditing(null)
    setCreating(false)
  }

  async function applyVisibility(item: MenuHighlight, is_visible: boolean) {
    setHighlights((prev) =>
      prev.map((row) => (row.id === item.id ? { ...row, is_visible } : row))
    )
    try {
      const saved = await updateMenuHighlight(item.id, { is_visible })
      setHighlights((prev) =>
        prev.map((row) => (row.id === saved.id ? saved : row))
      )
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível atualizar o destaque.'))
      void reload()
    }
  }

  function toggleVisible(item: MenuHighlight) {
    if (item.is_visible) {
      setHiding(item)
      return
    }
    void applyVisibility(item, true)
  }

  async function confirmHide() {
    if (!hiding) return
    setBusy(true)
    await applyVisibility(hiding, false)
    setBusy(false)
    setHiding(null)
  }

  async function confirmDelete() {
    if (!deleting) return
    setBusy(true)
    try {
      await deleteMenuHighlight(deleting.id)
      setHighlights((prev) => prev.filter((item) => item.id !== deleting.id))
      toast.success('Destaque excluído.')
      setDeleting(null)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível excluir o destaque.'))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <SectionLoading />

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Destaques</h1>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!canManage}
            onClick={() => setCreating(true)}
            className={cn(
              'inline-flex h-9 items-center gap-1 rounded-md bg-[#E94B3C] px-3 text-sm font-medium text-white transition-colors',
              canManage
                ? 'cursor-pointer hover:bg-[#D03F32]'
                : 'cursor-not-allowed opacity-60'
            )}
          >
            <Plus size={14} />
            Adicionar Novo Destaque
          </button>
          <VisibilityFilter
            counts={counts}
            value={visibility}
            onApply={setVisibility}
          />
        </div>
      </div>

      <div className="space-y-3 rounded-lg border border-zinc-200 bg-zinc-50/60 p-3 sm:p-4">
        {filtered.map((item, index) => (
          <HighlightRow
            key={item.id}
            item={item}
            drag={drag}
            index={index}
            canManage={canManage}
            onEdit={() => setEditing(item)}
            onSchedule={() => setScheduling(item)}
            onDelete={() => setDeleting(item)}
            onToggleVisible={() => toggleVisible(item)}
          />
        ))}

        {filtered.length === 0 && (
          <div className="rounded-lg border border-zinc-200 bg-white px-6 py-12 text-center text-sm text-zinc-400">
            Nenhum destaque encontrado para este filtro.
          </div>
        )}
      </div>

      <button
        type="button"
        disabled={!canManage}
        onClick={() => setCreating(true)}
        className={cn(
          'flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#E94B3C] text-sm font-medium text-white transition-colors',
          canManage
            ? 'cursor-pointer hover:bg-[#D03F32]'
            : 'cursor-not-allowed opacity-60'
        )}
      >
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-white/70">
          <Plus size={12} />
        </span>
        Adicionar Novo Destaque
      </button>

      {(editing || creating) && (
        <DestaqueModal
          highlight={editing}
          products={data?.products ?? []}
          categories={data?.categories ?? []}
          onClose={() => {
            setEditing(null)
            setCreating(false)
          }}
          onSaved={applySaved}
        />
      )}

      {scheduling && (
        <AgendamentoHorariosModal
          title="Horários ativos do destaque"
          entityId={scheduling.id}
          load={() => getHighlightSchedules(scheduling.id)}
          save={(schedules) =>
            replaceHighlightSchedules(scheduling.id, schedules).then(() => undefined)
          }
          onClose={() => setScheduling(null)}
        />
      )}

      {hiding && (
        <ConfirmDialog
          busy={busy}
          onCancel={() => setHiding(null)}
          onConfirm={() => void confirmHide()}
          message={
            <>
              <p>
                O destaque <strong>{hiding.title ?? 'sem título'}</strong> ficará
                invisível.
              </p>
              <p>Deseja continuar?</p>
            </>
          }
        />
      )}

      {deleting && (
        <ConfirmDialog
          busy={busy}
          confirmLabel="EXCLUIR"
          onCancel={() => setDeleting(null)}
          onConfirm={() => void confirmDelete()}
          message={
            <>
              <p>
                O destaque <strong>{deleting.title ?? 'sem título'}</strong> será
                excluído permanentemente.
              </p>
              <p>Essa ação não pode ser desfeita. Deseja continuar?</p>
            </>
          }
        />
      )}
    </div>
  )
}

function HighlightRow({
  item,
  drag,
  index,
  canManage,
  onEdit,
  onSchedule,
  onDelete,
  onToggleVisible,
}: {
  item: MenuHighlight
  drag: DragReorder
  index: number
  canManage: boolean
  onEdit: () => void
  onSchedule: () => void
  onDelete: () => void
  onToggleVisible: () => void
}) {
  const [imgError, setImgError] = useState(false)

  return (
    <div
      {...drag.itemProps(item.id)}
      className={cn(
        'flex items-center gap-4 rounded-lg border border-zinc-200 px-3 py-3 sm:px-4',
        listRowTone(index),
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
        {item.product_name && (
          <p className="text-xs text-zinc-400">Item: {item.product_name}</p>
        )}
      </div>

      <div className="flex w-[92px] shrink-0 flex-col items-end gap-2">
        <StatusBadge
          on={item.is_visible}
          tone="visibility"
          onLabel="Visível"
          offLabel="Invisível"
          hint={
            item.is_visible
              ? 'Clique para esconder este destaque'
              : 'Clique para exibir este destaque'
          }
          disabled={!canManage}
          onClick={onToggleVisible}
        />
        <div className="flex items-center gap-1 rounded-md border border-zinc-200 bg-white p-0.5">
          <IconAction
            label={canManage ? 'Editar destaque' : 'Você não tem permissão para editar'}
            disabled={!canManage}
            onClick={onEdit}
          >
            <Pencil size={14} />
          </IconAction>
          <IconAction
            label={
              canManage
                ? 'Horários ativos'
                : 'Você não tem permissão para alterar horários'
            }
            disabled={!canManage}
            onClick={onSchedule}
          >
            <Clock size={14} />
          </IconAction>
          <IconAction
            label={
              canManage ? 'Excluir destaque' : 'Você não tem permissão para excluir'
            }
            disabled={!canManage}
            onClick={onDelete}
          >
            <Trash2 size={14} />
          </IconAction>
        </div>
      </div>
    </div>
  )
}

function DestaqueModal({
  highlight,
  products,
  categories,
  onClose,
  onSaved,
}: {
  highlight: MenuHighlight | null
  products: MenuProduct[]
  categories: MenuCategory[]
  onClose: () => void
  onSaved: (highlight: MenuHighlight) => void
}) {
  const [title, setTitle] = useState(highlight?.title ?? '')
  const [description, setDescription] = useState(highlight?.description ?? '')
  const [productId, setProductId] = useState(highlight?.product_id ?? '')
  const [isVisible, setIsVisible] = useState(highlight?.is_visible ?? true)
  const [isProactive, setIsProactive] = useState(highlight?.is_proactive ?? false)
  const [photo, setPhoto] = useState<{ blob: Blob; preview: string } | null>(null)
  const [photoRemoved, setPhotoRemoved] = useState(false)
  const [saving, setSaving] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  const preview =
    photo?.preview ?? (photoRemoved ? null : (highlight?.image_url ?? null))
  const canSubmit = title.trim().length > 0 && !saving

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo.preview)
    },
    [photo]
  )

  async function pickPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const blob = await prepareImageUpload(file)
      setPhoto({ blob, preview: URL.createObjectURL(blob) })
      setPhotoRemoved(false)
    } catch (error) {
      toast.error(
        error instanceof ImageError
          ? error.message
          : 'Não foi possível processar a imagem.'
      )
    }
  }

  async function save() {
    setSaving(true)
    const fields = {
      title: title.trim(),
      description: description.trim() || null,
      product_id: productId || null,
      is_visible: isVisible,
      is_proactive: isProactive,
    }

    try {
      let saved = highlight
        ? await updateMenuHighlight(highlight.id, fields)
        : await createMenuHighlight(fields)

      if (photo) {
        saved = await uploadMenuHighlightImage(saved.id, photo.blob)
      } else if (photoRemoved && highlight?.image_url) {
        saved = await removeMenuHighlightImage(saved.id)
      }

      toast.success(highlight ? 'Destaque atualizado.' : 'Destaque criado.')
      onSaved(saved)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível salvar o destaque.'))
      setSaving(false)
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
        aria-labelledby="highlight-modal-title"
        className="relative z-10 flex max-h-[92vh] w-full max-w-[640px] flex-col overflow-hidden rounded-lg bg-white shadow-xl"
      >
        <div className="border-b border-zinc-200 px-6 py-4">
          <h2
            id="highlight-modal-title"
            className="text-lg font-semibold text-zinc-800"
          >
            {highlight ? 'Editar Destaque' : 'Adicionar Novo Destaque'}
          </h2>
        </div>

        <div className="space-y-5 overflow-y-auto px-6 py-5">
          <div className="grid grid-cols-[120px_minmax(0,1fr)] items-start gap-3">
            <div className="flex items-center gap-1 pt-2 text-sm font-medium text-zinc-700">
              Foto:
              <Tooltip content="Imagem exibida no carrossel de destaques do cardápio.">
                <span className="inline-flex text-zinc-400">
                  <CircleHelp size={14} />
                </span>
              </Tooltip>
            </div>
            <div>
              <input
                ref={fileInput}
                type="file"
                accept={ACCEPTED_IMAGE_TYPES}
                className="hidden"
                onChange={(event) => void pickPhoto(event)}
              />
              {preview ? (
                <div className="relative inline-block">
                  <img
                    src={preview}
                    alt=""
                    className="h-24 w-36 rounded-md border border-zinc-200 object-cover"
                  />
                  <button
                    type="button"
                    aria-label="Remover foto"
                    onClick={() => {
                      setPhoto(null)
                      setPhotoRemoved(true)
                    }}
                    className="absolute -top-1.5 -right-1.5 inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-zinc-800 text-white"
                  >
                    <X size={11} />
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    className="mt-1 block cursor-pointer text-xs text-[#E94B3C] hover:text-[#D03F32]"
                  >
                    Trocar foto
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="flex h-24 w-36 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed border-zinc-300 bg-zinc-50 text-xs text-zinc-500 hover:bg-zinc-100"
                >
                  <Camera size={16} />
                  Adicionar foto
                </button>
              )}
            </div>
          </div>

          <label className="grid grid-cols-[120px_minmax(0,1fr)] items-center gap-3">
            <span className="text-sm font-medium text-zinc-700">Título:</span>
            <Input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Título do Destaque"
              maxLength={120}
              autoFocus={!highlight}
              className="h-10 border-zinc-300"
            />
          </label>

          <label className="grid grid-cols-[120px_minmax(0,1fr)] items-start gap-3">
            <span className="pt-2 text-sm font-medium text-zinc-700">Descrição:</span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Descrição do Destaque"
              maxLength={500}
              rows={3}
              className="w-full resize-y rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-800"
            />
          </label>

          <div className="grid grid-cols-[120px_minmax(0,1fr)] items-center gap-3">
            <span className="text-sm font-medium text-zinc-700">Item:</span>
            <ProductCategoryPicker
              value={productId}
              products={products}
              categories={categories}
              placeholder="Selecione um produto"
              onChange={setProductId}
            />
          </div>

          <div className="space-y-2 pl-[132px]">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-700">
              <input
                type="checkbox"
                checked={isVisible}
                onChange={(event) => setIsVisible(event.target.checked)}
                className="h-4 w-4 cursor-pointer rounded border-zinc-300"
              />
              Mostrar como destaque
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-700">
              <input
                type="checkbox"
                checked={isProactive}
                onChange={(event) => setIsProactive(event.target.checked)}
                className="h-4 w-4 cursor-pointer rounded border-zinc-300"
              />
              Pró-ativo
              <Tooltip content="Quando ativo, o destaque pode ser exibido de forma proativa para o cliente (ex.: popup ou destaque automático).">
                <span className="inline-flex text-zinc-400">
                  <CircleHelp size={14} />
                </span>
              </Tooltip>
            </label>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-zinc-200 px-6 py-4">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            className="cursor-pointer uppercase"
          >
            Fechar
          </Button>
          <Button
            type="button"
            disabled={!canSubmit}
            onClick={() => void save()}
            className="cursor-pointer bg-[#E94B3C] uppercase hover:bg-[#D03F32]"
          >
            {saving ? 'Salvando…' : 'Salvar'}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  )
}

function MenusDoCardapio() {
  const { data, loading, reload } = useMenuOverview()
  const [menus, setMenus] = useState<Menu[]>([])
  const [editing, setEditing] = useState<Menu | null>(null)
  const [creating, setCreating] = useState(false)
  const [scheduling, setScheduling] = useState<Menu | null>(null)
  const [deleting, setDeleting] = useState<Menu | null>(null)
  const [hiding, setHiding] = useState<Menu | null>(null)
  const [busy, setBusy] = useState(false)
  const canManage = data?.permissions.manage ?? false
  const drag = useMenuReorder('menus', setMenus, canManage, reload)

  useEffect(() => {
    if (data) setMenus(data.menus)
  }, [data])

  function applySaved(saved: Menu) {
    setMenus((prev) =>
      prev.some((menu) => menu.id === saved.id)
        ? prev.map((menu) => (menu.id === saved.id ? saved : menu))
        : [...prev, saved]
    )
    setEditing(null)
    setCreating(false)
  }

  async function applyVisibility(menu: Menu, is_visible: boolean) {
    setMenus((prev) =>
      prev.map((item) => (item.id === menu.id ? { ...item, is_visible } : item))
    )
    try {
      const saved = await updateMenu(menu.id, { is_visible })
      setMenus((prev) =>
        prev.map((item) => (item.id === saved.id ? saved : item))
      )
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível atualizar o menu.'))
      void reload()
    }
  }

  function toggleVisible(menu: Menu) {
    if (menu.is_visible) {
      setHiding(menu)
      return
    }
    void applyVisibility(menu, true)
  }

  async function confirmHide() {
    if (!hiding) return
    setBusy(true)
    await applyVisibility(hiding, false)
    setBusy(false)
    setHiding(null)
  }

  async function confirmDelete() {
    if (!deleting) return
    setBusy(true)
    try {
      await deleteMenu(deleting.id)
      setMenus((prev) => prev.filter((menu) => menu.id !== deleting.id))
      toast.success('Menu excluído.')
      setDeleting(null)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível excluir o menu.'))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <SectionLoading />

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Menus</h1>
        <button
          type="button"
          disabled={!canManage}
          onClick={() => setCreating(true)}
          className={cn(
            'inline-flex h-9 items-center gap-1 self-start rounded-md bg-[#E94B3C] px-3 text-sm font-medium text-white transition-colors sm:self-auto',
            canManage
              ? 'cursor-pointer hover:bg-[#D03F32]'
              : 'cursor-not-allowed opacity-60'
          )}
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
                'flex items-center gap-5 px-4 py-3',
                listRowTone(index),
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
                <StatusBadge
                  on={menu.is_visible}
                  tone="visibility"
                  onLabel="Visível"
                  offLabel="Invisível"
                  hint={
                    menu.is_visible
                      ? 'Clique para esconder este menu'
                      : 'Clique para exibir este menu'
                  }
                  disabled={!canManage}
                  onClick={() => toggleVisible(menu)}
                />
                <div className="flex w-[84px] items-center justify-end gap-1">
                  <IconAction
                    label={
                      canManage ? 'Editar menu' : 'Você não tem permissão para editar'
                    }
                    disabled={!canManage}
                    onClick={() => setEditing(menu)}
                  >
                    <Pencil size={14} />
                  </IconAction>
                  <IconAction
                    label={
                      canManage
                        ? 'Horários ativos'
                        : 'Você não tem permissão para alterar horários'
                    }
                    disabled={!canManage}
                    onClick={() => setScheduling(menu)}
                  >
                    <Clock size={14} />
                  </IconAction>
                  {menu.is_system ? (
                    <span className="inline-flex h-7 w-7" aria-hidden />
                  ) : (
                    <IconAction
                      label={
                        canManage
                          ? 'Excluir menu'
                          : 'Você não tem permissão para excluir'
                      }
                      disabled={!canManage}
                      onClick={() => setDeleting(menu)}
                    >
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
        disabled={!canManage}
        onClick={() => setCreating(true)}
        className={cn(
          'flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#E94B3C] text-sm font-medium text-white transition-colors',
          canManage
            ? 'cursor-pointer hover:bg-[#D03F32]'
            : 'cursor-not-allowed opacity-60'
        )}
      >
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-white/70">
          <Plus size={12} />
        </span>
        Adicionar Novo Menu
      </button>

      {(editing || creating) && (
        <MenuModal
          menu={editing}
          onClose={() => {
            setEditing(null)
            setCreating(false)
          }}
          onSaved={applySaved}
        />
      )}

      {scheduling && (
        <AgendamentoHorariosModal
          title="Horários ativos do menu"
          entityId={scheduling.id}
          load={() => getMenuSchedules(scheduling.id)}
          save={(schedules) =>
            replaceMenuSchedules(scheduling.id, schedules).then(() => undefined)
          }
          onClose={() => setScheduling(null)}
        />
      )}

      {hiding && (
        <ConfirmDialog
          busy={busy}
          onCancel={() => setHiding(null)}
          onConfirm={() => void confirmHide()}
          message={
            <>
              <p>
                O menu <strong>{hiding.name}</strong> ficará invisível no cardápio.
              </p>
              <p>Deseja continuar?</p>
            </>
          }
        />
      )}

      {deleting && (
        <ConfirmDialog
          busy={busy}
          confirmLabel="EXCLUIR"
          onCancel={() => setDeleting(null)}
          onConfirm={() => void confirmDelete()}
          message={
            <>
              <p>
                O menu <strong>{deleting.name}</strong> será excluído.
              </p>
              <p>
                As categorias desse menu também serão removidas. Os produtos
                ficarão sem categoria.
              </p>
              <p>Deseja continuar?</p>
            </>
          }
        />
      )}
    </div>
  )
}

function MenuModal({
  menu,
  onClose,
  onSaved,
}: {
  menu: Menu | null
  onClose: () => void
  onSaved: (menu: Menu) => void
}) {
  const [name, setName] = useState(menu?.name ?? '')
  const [icon, setIcon] = useState<MenuIconKey>(
    (MENU_ICON_OPTIONS.includes(menu?.icon as MenuIconKey)
      ? menu!.icon
      : 'utensils') as MenuIconKey
  )
  const [saving, setSaving] = useState(false)
  const canSubmit = name.trim().length > 0 && !saving

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  async function save() {
    setSaving(true)
    try {
      const payload = { name: name.trim(), icon }
      const saved = menu
        ? await updateMenu(menu.id, payload)
        : await createMenu(payload)
      toast.success(menu ? 'Menu atualizado.' : 'Menu criado.')
      onSaved(saved)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível salvar o menu.'))
      setSaving(false)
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
        aria-labelledby="menu-modal-title"
        className="relative z-10 w-full max-w-[480px] overflow-hidden rounded-lg bg-white shadow-xl"
      >
        <div className="border-b border-zinc-200 px-6 py-4">
          <h2 id="menu-modal-title" className="text-lg font-semibold text-zinc-800">
            Menu
          </h2>
        </div>

        <div className="space-y-5 px-6 py-5">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-zinc-700">Nome:</span>
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={80}
              autoFocus
              className="h-10 border-zinc-300"
            />
          </label>

          <div className="space-y-2">
            <p className="text-sm font-medium text-zinc-700">Selecione o ícone:</p>
            <div className="rounded-md border border-zinc-200 bg-zinc-50 p-3">
              <div className="grid grid-cols-5 gap-2 sm:grid-cols-8">
                {MENU_ICON_OPTIONS.map((key) => {
                  const Icon = MENU_ICONS[key]
                  const selected = icon === key
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-label={`Ícone ${key}`}
                      aria-pressed={selected}
                      onClick={() => setIcon(key)}
                      className={cn(
                        'inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full transition-colors',
                        selected
                          ? 'bg-[#E94B3C] text-white'
                          : 'bg-zinc-700 text-white hover:bg-zinc-600'
                      )}
                    >
                      <Icon size={16} />
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-zinc-200 px-6 py-4">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            className="cursor-pointer uppercase"
          >
            Fechar
          </Button>
          <Button
            type="button"
            disabled={!canSubmit}
            onClick={() => void save()}
            className="cursor-pointer bg-[#E94B3C] uppercase hover:bg-[#D03F32]"
          >
            {saving ? 'Salvando…' : 'Salvar'}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  )
}

function CategoriasDoCardapio() {
  const { data, loading, reload } = useMenuOverview()
  const [categories, setCategories] = useState<MenuCategory[]>([])
  const [selectedMenuId, setSelectedMenuId] = useState<string | null>(null)
  const [editing, setEditing] = useState<MenuCategory | null>(null)
  const [creating, setCreating] = useState(false)
  const [scheduling, setScheduling] = useState<MenuCategory | null>(null)
  const [hiding, setHiding] = useState<MenuCategory | null>(null)
  const [deleting, setDeleting] = useState<MenuCategory | null>(null)
  const [visibility, setVisibility] = useState<VisibilityFilterValue>('all')
  const [savingStatus, setSavingStatus] = useState(false)
  const canManage = data?.permissions.manage ?? false
  const drag = useMenuReorder('categories', setCategories, canManage, reload)

  useEffect(() => {
    if (data) setCategories(data.categories)
  }, [data])

  function applySaved(saved: MenuCategory) {
    setCategories((prev) =>
      prev.some((category) => category.id === saved.id)
        ? prev.map((category) => (category.id === saved.id ? saved : category))
        : [...prev, saved]
    )
    setEditing(null)
    setCreating(false)
  }

  async function applyStatus(
    category: MenuCategory,
    patch: { is_visible?: boolean; is_available?: boolean }
  ) {
    setCategories((prev) =>
      prev.map((item) => (item.id === category.id ? { ...item, ...patch } : item))
    )
    try {
      const saved = await updateMenuCategory(category.id, patch)
      setCategories((prev) =>
        prev.map((item) => (item.id === saved.id ? saved : item))
      )
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível atualizar a categoria.'))
      void reload()
    }
  }

  /** Esconder afeta o que o cliente vê no tablet, então pede confirmação; exibir não. */
  function toggleVisible(category: MenuCategory) {
    if (category.is_visible) {
      setHiding(category)
      return
    }
    void applyStatus(category, { is_visible: true })
  }

  async function confirmHide() {
    if (!hiding) return
    setSavingStatus(true)
    await applyStatus(hiding, { is_visible: false })
    setSavingStatus(false)
    setHiding(null)
  }

  async function confirmDelete() {
    if (!deleting) return
    setSavingStatus(true)
    try {
      await deleteMenuCategory(deleting.id)
      setCategories((prev) => prev.filter((item) => item.id !== deleting.id))
      toast.success('Categoria excluída.')
      setDeleting(null)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível excluir a categoria.'))
    } finally {
      setSavingStatus(false)
    }
  }

  const menus = useMemo(
    () =>
      (data?.menus ?? []).filter((menu) =>
        categories.some((category) => category.menu_id === menu.id)
      ),
    [data, categories]
  )

  const inMenu = useMemo(
    () =>
      categories.filter(
        (category) => !selectedMenuId || category.menu_id === selectedMenuId
      ),
    [categories, selectedMenuId]
  )

  const counts = useMemo(
    () => ({
      total: inMenu.length,
      visible: inMenu.filter((category) => category.is_visible).length,
      invisible: inMenu.filter((category) => !category.is_visible).length,
    }),
    [inMenu]
  )

  const filtered = useMemo(
    () =>
      inMenu.filter((category) => {
        if (visibility === 'visible') return category.is_visible
        if (visibility === 'invisible') return !category.is_visible
        return true
      }),
    [inMenu, visibility]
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
            disabled={!canManage}
            onClick={() => setCreating(true)}
            className={cn(
              'inline-flex h-9 items-center gap-1 rounded-md bg-[#E94B3C] px-3 text-sm font-medium text-white transition-colors',
              canManage
                ? 'cursor-pointer hover:bg-[#D03F32]'
                : 'cursor-not-allowed opacity-60'
            )}
          >
            <Plus size={14} />
            Adicionar Nova Categoria
          </button>
          <VisibilityFilter
            counts={counts}
            value={visibility}
            onApply={setVisibility}
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
        {filtered.map((category, index) => (
          <div
            key={category.id}
            {...drag.itemProps(category.id)}
            className={cn(
              'flex items-center gap-3 px-4 py-3',
              listRowTone(index),
              index < filtered.length - 1 && 'border-b border-zinc-100',
              drag.isDragging(category.id) && 'opacity-50'
            )}
          >
            <DragHandle drag={drag} id={category.id} />

            <CategoryThumb category={category} />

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
                <StatusBadge
                  on={category.is_visible}
                  tone="visibility"
                  onLabel="Visível"
                  offLabel="Invisível"
                  hint={
                    category.is_visible
                      ? 'Clique para esconder esta categoria'
                      : 'Clique para exibir esta categoria'
                  }
                  disabled={!canManage}
                  onClick={() => toggleVisible(category)}
                />
                <StatusBadge
                  on={category.is_available}
                  tone="availability"
                  onLabel="Disponível"
                  offLabel="Indisponível"
                  hint={
                    category.is_available
                      ? 'Clique para marcar como indisponível'
                      : 'Clique para marcar como disponível'
                  }
                  disabled={!canManage}
                  onClick={() =>
                    void applyStatus(category, { is_available: !category.is_available })
                  }
                />
              </div>
              <div className="flex items-center gap-1 rounded-md border border-zinc-200 bg-white p-0.5">
                <IconAction
                  label={
                    canManage ? 'Editar categoria' : 'Você não tem permissão para editar'
                  }
                  disabled={!canManage}
                  onClick={() => setEditing(category)}
                >
                  <Pencil size={14} />
                </IconAction>
                <IconAction
                  label={
                    canManage
                      ? 'Horários ativos'
                      : 'Você não tem permissão para alterar horários'
                  }
                  disabled={!canManage}
                  onClick={() => setScheduling(category)}
                >
                  <Clock size={14} />
                </IconAction>
                <IconAction
                  label={
                    canManage
                      ? 'Excluir categoria'
                      : 'Você não tem permissão para excluir'
                  }
                  disabled={!canManage}
                  onClick={() => setDeleting(category)}
                >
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
        disabled={!canManage}
        onClick={() => setCreating(true)}
        className={cn(
          'flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#E94B3C] text-sm font-medium text-white transition-colors',
          canManage ? 'cursor-pointer hover:bg-[#D03F32]' : 'cursor-not-allowed opacity-60'
        )}
      >
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-white/70">
          <Plus size={12} />
        </span>
        Adicionar Nova Categoria
      </button>

      {(editing || creating) && (
        <CategoriaModal
          category={editing}
          defaultMenuId={selectedMenuId ?? data?.menus[0]?.id ?? ''}
          menus={data?.menus ?? []}
          printers={data?.printers ?? []}
          onClose={() => {
            setEditing(null)
            setCreating(false)
          }}
          onSaved={applySaved}
        />
      )}

      {scheduling && (
        <AgendamentoHorariosModal
          title="Horários ativos da categoria"
          entityId={scheduling.id}
          load={() => getCategorySchedules(scheduling.id)}
          save={(schedules) =>
            replaceCategorySchedules(scheduling.id, schedules).then(() => undefined)
          }
          onClose={() => setScheduling(null)}
        />
      )}

      {hiding && (
        <ConfirmDialog
          busy={savingStatus}
          onCancel={() => setHiding(null)}
          onConfirm={() => void confirmHide()}
          message={
            <>
              <p>
                Ao esconder essa categoria, os produtos também serão escondidos no
                tablet.
              </p>
              <p>Deseja continuar?</p>
            </>
          }
        />
      )}

      {deleting && (
        <ConfirmDialog
          busy={savingStatus}
          confirmLabel="EXCLUIR"
          onCancel={() => setDeleting(null)}
          onConfirm={() => void confirmDelete()}
          message={
            <>
              <p>
                A categoria <strong>{deleting.name}</strong> será excluída.
              </p>
              {deleting.products_count > 0 && (
                <p>
                  Os {deleting.products_count} produtos dela não serão excluídos:
                  ficarão sem categoria, na aba Produtos.
                </p>
              )}
              <p>Essa ação não pode ser desfeita. Deseja continuar?</p>
            </>
          }
        />
      )}
    </div>
  )
}

const STATUS_TONES = {
  visibility: { on: 'bg-emerald-500', off: 'bg-red-500' },
  availability: { on: 'bg-amber-400', off: 'bg-zinc-400' },
} as const

function StatusBadge({
  on,
  tone,
  onLabel,
  offLabel,
  hint,
  disabled,
  onClick,
}: {
  on: boolean
  tone: keyof typeof STATUS_TONES
  onLabel: string
  offLabel: string
  hint: string
  disabled?: boolean
  onClick: () => void
}) {
  const label = on ? onLabel : offLabel

  return (
    <Tooltip content={disabled ? 'Você não tem permissão para alterar' : hint}>
      <button
        type="button"
        aria-pressed={on}
        aria-disabled={disabled}
        onClick={disabled ? undefined : onClick}
        className={cn(
          'rounded-full px-2 py-0.5 text-xs font-medium transition-opacity',
          STATUS_TONES[tone][on ? 'on' : 'off'],
          tone === 'availability' && on ? 'text-zinc-900' : 'text-white',
          disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:opacity-85'
        )}
      >
        {label}
      </button>
    </Tooltip>
  )
}

type VisibilityFilterValue = 'all' | 'visible' | 'invisible'

function itemsLabel(count: number, singular: string, plural: string): string {
  return count > 1 ? `${count} Itens ${plural}` : `${count} Item ${singular}`
}

function VisibilityFilter({
  counts,
  value,
  onApply,
}: {
  counts: { total: number; visible: number; invisible: number }
  value: VisibilityFilterValue
  onApply: (value: VisibilityFilterValue) => void
}) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(value)
  const container = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    function handleClickOutside(event: MouseEvent) {
      if (!container.current?.contains(event.target as Node)) setOpen(false)
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  function toggle(option: Exclude<VisibilityFilterValue, 'all'>) {
    setDraft((current) => (current === option ? 'all' : option))
  }

  return (
    <div ref={container} className="relative">
      <button
        type="button"
        onClick={() => {
          setDraft(value)
          setOpen((current) => !current)
        }}
        aria-expanded={open}
        className={cn(
          'inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm transition-colors',
          value === 'all'
            ? 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
            : 'border-[#FFD0B0] bg-[#FFF6EC] text-[#E94B3C] hover:bg-[#FFE8D4]'
        )}
      >
        <Filter size={14} />
        Filtro
      </button>

      {open && (
        <div className="absolute right-0 z-30 mt-1 w-60 rounded-md border border-zinc-200 bg-white p-3 shadow-lg">
          <div className="flex items-center justify-between gap-2 pb-3">
            <span className="text-sm font-medium text-zinc-700">Filtros</span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onApply(draft)
                  setOpen(false)
                }}
                className="h-7 cursor-pointer rounded bg-[#E94B3C] px-2.5 text-xs font-medium text-white transition-colors hover:bg-[#D03F32]"
              >
                Aplicar
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraft('all')
                  onApply('all')
                  setOpen(false)
                }}
                className="h-7 cursor-pointer rounded border border-zinc-200 bg-white px-2.5 text-xs text-zinc-600 transition-colors hover:bg-zinc-50"
              >
                Limpar
              </button>
            </div>
          </div>

          <div className="space-y-2 border-t border-zinc-100 pt-3">
            <FilterOption
              checked={draft === 'all'}
              onChange={() => setDraft('all')}
              className="bg-zinc-200 text-zinc-700"
            >
              {itemsLabel(counts.total, 'Total', 'Total')}
            </FilterOption>
            <FilterOption
              checked={draft === 'visible'}
              onChange={() => toggle('visible')}
              className="bg-emerald-500 text-white"
            >
              {itemsLabel(counts.visible, 'Visível', 'Visíveis')}
            </FilterOption>
            <FilterOption
              checked={draft === 'invisible'}
              onChange={() => toggle('invisible')}
              className="bg-red-500 text-white"
            >
              {itemsLabel(counts.invisible, 'Invisível', 'Invisíveis')}
            </FilterOption>
          </div>
        </div>
      )}
    </div>
  )
}

function FilterOption({
  checked,
  onChange,
  className,
  children,
}: {
  checked: boolean
  onChange: () => void
  className: string
  children: React.ReactNode
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-4 w-4 cursor-pointer rounded border-zinc-300"
      />
      <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-medium', className)}>
        {children}
      </span>
    </label>
  )
}

function CategoryThumb({ category }: { category: MenuCategory }) {
  const [imgError, setImgError] = useState(false)

  if (!category.image_url || imgError) {
    return (
      <div
        className="hidden h-10 w-10 shrink-0 rounded-md bg-zinc-100 sm:block"
        aria-hidden
      />
    )
  }

  return (
    <img
      src={category.image_url}
      alt=""
      draggable={false}
      onError={() => setImgError(true)}
      className="hidden h-10 w-10 shrink-0 rounded-md object-cover sm:block"
    />
  )
}

/** Criar e editar compartilham o mesmo formulário; `category` nulo significa criação. */
function CategoriaModal({
  category,
  defaultMenuId,
  menus,
  printers,
  onClose,
  onSaved,
}: {
  category: MenuCategory | null
  defaultMenuId: string
  menus: Menu[]
  printers: RestaurantPrinter[]
  onClose: () => void
  onSaved: (category: MenuCategory) => void
}) {
  const [name, setName] = useState(category?.name ?? '')
  const [menuId, setMenuId] = useState(category?.menu_id ?? defaultMenuId)
  const [description, setDescription] = useState(category?.description ?? '')
  const [printerId, setPrinterId] = useState(category?.printer_id ?? '')
  const [photo, setPhoto] = useState<{ blob: Blob; preview: string } | null>(null)
  const [photoRemoved, setPhotoRemoved] = useState(false)
  const [saving, setSaving] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  const preview = photo?.preview ?? (photoRemoved ? null : (category?.image_url ?? null))
  const canSubmit = name.trim().length > 0 && menuId.length > 0 && !saving

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo.preview)
    },
    [photo]
  )

  async function pickPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    try {
      const blob = await prepareImageUpload(file)
      setPhoto({ blob, preview: URL.createObjectURL(blob) })
      setPhotoRemoved(false)
    } catch (error) {
      toast.error(
        error instanceof ImageError
          ? error.message
          : 'Não foi possível processar a imagem.'
      )
    }
  }

  function clearPhoto() {
    setPhoto(null)
    setPhotoRemoved(true)
  }

  async function save() {
    setSaving(true)
    const fields = {
      name: name.trim(),
      menu_id: menuId,
      description: description.trim() || null,
      printer_id: printerId || null,
    }

    try {
      let saved = category
        ? await updateMenuCategory(category.id, fields)
        : await createMenuCategory(fields)

      if (photo) {
        saved = await uploadMenuCategoryImage(saved.id, photo.blob)
      } else if (photoRemoved && category?.image_url) {
        saved = await removeMenuCategoryImage(saved.id)
      }

      toast.success(category ? 'Categoria atualizada.' : 'Categoria criada.')
      onSaved(saved)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível salvar a categoria.'))
      setSaving(false)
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
        aria-labelledby="category-modal-title"
        className="relative z-10 flex max-h-[90vh] w-full max-w-[720px] flex-col overflow-hidden rounded-lg bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
          <h2 id="category-modal-title" className="text-lg font-semibold text-zinc-800">
            {category ? 'Editar Categoria' : 'Adicionar Nova Categoria'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="cursor-pointer text-zinc-400 transition-colors hover:text-zinc-600"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto px-6 py-5">
          <Field
            label="Foto"
            hint="Aparece na listagem do cardápio. Use uma imagem quadrada; ela é reduzida automaticamente antes do envio."
          >
            <input
              ref={fileInput}
              type="file"
              accept={ACCEPTED_IMAGE_TYPES}
              onChange={(event) => void pickPhoto(event)}
              className="hidden"
            />
            {preview ? (
              <div className="w-[100px]">
                <div className="relative h-[100px] w-[100px]">
                  <img
                    src={preview}
                    alt="Foto da categoria"
                    className="h-full w-full rounded-md border border-zinc-200 object-cover"
                  />
                  <button
                    type="button"
                    onClick={clearPhoto}
                    aria-label="Remover foto"
                    className="absolute -top-2 -right-2 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-zinc-800 text-white transition-colors hover:bg-zinc-900"
                  >
                    <X size={13} />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="mt-1.5 w-full cursor-pointer text-xs text-[#E94B3C] transition-colors hover:text-[#D03F32]"
                >
                  Trocar foto
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                className="flex h-[100px] w-[100px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-md border border-dashed border-zinc-300 bg-zinc-50 text-zinc-500 transition-colors hover:bg-zinc-100"
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-zinc-400">
                  <Plus size={14} />
                </span>
                <span className="text-[11px] font-medium leading-tight uppercase">
                  Adicionar
                  <br />
                  foto
                </span>
              </button>
            )}
          </Field>

          <Field label="Nome" htmlFor="category-name">
            <Input
              id="category-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={80}
              placeholder="Nome da Categoria"
              autoFocus={!category}
              className="h-10 border-zinc-300"
            />
          </Field>

          <Field label="Menu" htmlFor="category-menu">
            <select
              id="category-menu"
              value={menuId}
              onChange={(event) => setMenuId(event.target.value)}
              className="h-10 w-full cursor-pointer rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-800 uppercase"
            >
              {menus.map((menu) => (
                <option key={menu.id} value={menu.id}>
                  {menu.name}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Descrição" htmlFor="category-description">
            <textarea
              id="category-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={CATEGORY_DESCRIPTION_MAX}
              rows={3}
              placeholder="Descrição da categoria"
              className="w-full resize-y rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-800 placeholder:text-zinc-400"
            />
            <p className="mt-1 text-right text-xs text-zinc-400">
              {description.length}/{CATEGORY_DESCRIPTION_MAX}
            </p>
          </Field>

          <Field
            label="Impressora"
            htmlFor="category-printer"
            hint="As impressoras da loja são registradas pelo agente instalado no restaurante."
          >
            <select
              id="category-printer"
              value={printerId}
              onChange={(event) => setPrinterId(event.target.value)}
              className="h-10 w-full cursor-pointer rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-800"
            >
              <option value="">
                {printers.length === 0 ? 'Nenhuma impressora cadastrada' : 'Nenhuma'}
              </option>
              {printers.map((printer) => (
                <option key={printer.id} value={printer.id}>
                  {printer.name}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="flex justify-end gap-2 border-t border-zinc-200 bg-zinc-50 px-6 py-4">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-10 cursor-pointer border-zinc-300 bg-white px-5 text-zinc-800 hover:bg-zinc-50"
          >
            FECHAR
          </Button>
          <Button
            type="button"
            disabled={!canSubmit}
            onClick={() => void save()}
            className="h-10 cursor-pointer bg-[#E94B3C] px-6 text-white hover:bg-[#D03F32] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? 'Salvando...' : 'SALVAR'}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  )
}

const WEEKDAYS = [
  { value: 0, label: 'Domingo' },
  { value: 1, label: 'Segunda' },
  { value: 2, label: 'Terça' },
  { value: 3, label: 'Quarta' },
  { value: 4, label: 'Quinta' },
  { value: 5, label: 'Sexta' },
  { value: 6, label: 'Sábado' },
]

/** Grade de 15 em 15 minutos; o fim vai até 23:59 para cobrir o dia inteiro. */
const START_TIMES = Array.from({ length: 96 }, (_, index) => {
  const hour = String(Math.floor(index / 4)).padStart(2, '0')
  const minute = String((index % 4) * 15).padStart(2, '0')
  return `${hour}:${minute}`
})
const END_TIMES = [...START_TIMES.slice(1), '23:59']

interface ScheduleSlot {
  key: string
  weekday: number
  starts_at: string
  ends_at: string
}

function firstEndAfter(start: string): string | null {
  return END_TIMES.find((time) => time > start) ?? null
}

function overlaps(a: ScheduleSlot, b: { starts_at: string; ends_at: string }): boolean {
  return a.starts_at < b.ends_at && b.starts_at < a.ends_at
}

function AgendamentoHorariosModal({
  title,
  entityId,
  load,
  save,
  onClose,
}: {
  title: string
  entityId: string
  load: () => Promise<Array<{ id: string; weekday: number; starts_at: string; ends_at: string }>>
  save: (
    schedules: Array<{ weekday: number; starts_at: string; ends_at: string }>
  ) => Promise<void>
  onClose: () => void
}) {
  const [slots, setSlots] = useState<ScheduleSlot[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  useEffect(() => {
    let active = true
    setLoading(true)

    load()
      .then((schedules) => {
        if (!active) return
        setSlots(
          schedules.map((schedule) => ({
            key: schedule.id,
            weekday: schedule.weekday,
            starts_at: schedule.starts_at,
            ends_at: schedule.ends_at,
          }))
        )
      })
      .catch((error) => {
        toast.error(getApiErrorMessage(error, 'Não foi possível carregar os horários.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
    // entityId trava o reload; load fecha sobre o id atual.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entityId])

  function addSlot(weekday: number) {
    setSlots((prev) => {
      const day = prev.filter((slot) => slot.weekday === weekday)
      const start = day.length > 0 ? day[day.length - 1]!.ends_at : '00:00'
      const end = START_TIMES.includes(start) ? firstEndAfter(start) : null

      if (!end) {
        toast.error('Não há espaço para outro horário neste dia.')
        return prev
      }

      return [
        ...prev,
        { key: crypto.randomUUID(), weekday, starts_at: start, ends_at: end },
      ]
    })
  }

  function updateSlot(key: string, patch: Partial<ScheduleSlot>) {
    setSlots((prev) =>
      prev.map((slot) => {
        if (slot.key !== key) return slot
        const next = { ...slot, ...patch }
        if (next.ends_at <= next.starts_at) {
          next.ends_at = firstEndAfter(next.starts_at) ?? next.ends_at
        }
        return next
      })
    )
  }

  /** Copia o horário para os outros dias, pulando os que já teriam conflito. */
  function replicate(slot: ScheduleSlot) {
    setSlots((prev) => {
      const added = WEEKDAYS.filter((day) => day.value !== slot.weekday)
        .filter(
          (day) =>
            !prev.some(
              (existing) => existing.weekday === day.value && overlaps(existing, slot)
            )
        )
        .map((day) => ({
          key: crypto.randomUUID(),
          weekday: day.value,
          starts_at: slot.starts_at,
          ends_at: slot.ends_at,
        }))

      if (added.length === 0) {
        toast.error('Os outros dias já têm horários que conflitam com esse.')
        return prev
      }

      return [...prev, ...added]
    })
  }

  async function handleSave() {
    setSaving(true)
    try {
      await save(
        slots.map(({ weekday, starts_at, ends_at }) => ({
          weekday,
          starts_at,
          ends_at,
        }))
      )
      toast.success('Horários salvos.')
      onClose()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível salvar os horários.'))
      setSaving(false)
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
        aria-labelledby="schedule-modal-title"
        className="relative z-10 flex max-h-[90vh] w-full max-w-[620px] flex-col overflow-hidden rounded-lg bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
          <h2
            id="schedule-modal-title"
            className="text-lg font-semibold text-zinc-800"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="cursor-pointer text-zinc-400 transition-colors hover:text-zinc-600"
          >
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5">
          <div className="rounded-md bg-sky-50 px-4 py-3 text-sm leading-relaxed text-sky-900">
            <p>
              <strong>Sem</strong> horário definido, estará <strong>sempre</strong>{' '}
              ativo.
            </p>
            <p>
              <strong>Com</strong> horário definido, estará ativo{' '}
              <strong>apenas</strong> no período.
            </p>
          </div>

          {loading ? (
            <p className="py-10 text-center text-sm text-zinc-500">
              Carregando horários...
            </p>
          ) : (
            <div className="mt-5">
              <div className="grid grid-cols-[110px_1fr] gap-3 border-b border-zinc-200 pb-2 text-xs font-semibold tracking-wide text-zinc-500 uppercase">
                <span>Dias da semana</span>
                <span>Horários</span>
              </div>

              {WEEKDAYS.map((day) => {
                const daySlots = slots.filter((slot) => slot.weekday === day.value)
                return (
                  <div
                    key={day.value}
                    className="grid grid-cols-[110px_1fr_auto] items-start gap-3 border-b border-zinc-100 py-2.5"
                  >
                    <span className="pt-1 text-sm text-zinc-700">{day.label}</span>

                    <div className="flex min-w-0 flex-col gap-2">
                      {daySlots.map((slot) => (
                        <div key={slot.key} className="flex flex-wrap items-center gap-1.5">
                          <TimeSelect
                            value={slot.starts_at}
                            options={START_TIMES}
                            label={`Início em ${day.label}`}
                            onChange={(value) =>
                              updateSlot(slot.key, { starts_at: value })
                            }
                          />
                          <span className="text-sm text-zinc-500">até</span>
                          <TimeSelect
                            value={slot.ends_at}
                            options={END_TIMES.filter((time) => time > slot.starts_at)}
                            label={`Fim em ${day.label}`}
                            onChange={(value) => updateSlot(slot.key, { ends_at: value })}
                          />
                          <Tooltip content="Replicar este horário para os outros dias">
                            <button
                              type="button"
                              aria-label="Replicar horário"
                              onClick={() => replicate(slot)}
                              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700"
                            >
                              <Copy size={14} />
                            </button>
                          </Tooltip>
                          <Tooltip content="Remover horário">
                            <button
                              type="button"
                              aria-label="Remover horário"
                              onClick={() =>
                                setSlots((prev) =>
                                  prev.filter((item) => item.key !== slot.key)
                                )
                              }
                              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-red-600"
                            >
                              <Minus size={14} />
                            </button>
                          </Tooltip>
                        </div>
                      ))}
                    </div>

                    <Tooltip content={`Adicionar horário em ${day.label}`}>
                      <button
                        type="button"
                        aria-label={`Adicionar horário em ${day.label}`}
                        onClick={() => addSlot(day.value)}
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded text-emerald-600 transition-colors hover:bg-emerald-50"
                      >
                        <Plus size={16} />
                      </button>
                    </Tooltip>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-zinc-200 bg-zinc-50 px-6 py-4">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-10 cursor-pointer border-zinc-300 bg-white px-5 text-zinc-800 hover:bg-zinc-50"
          >
            FECHAR
          </Button>
          <Button
            type="button"
            disabled={saving || loading}
            onClick={() => void handleSave()}
            className="h-10 cursor-pointer bg-[#E94B3C] px-6 text-white hover:bg-[#D03F32] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? 'Salvando...' : 'SALVAR'}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  )
}

function TimeSelect({
  value,
  options,
  label,
  onChange,
}: {
  value: string
  options: string[]
  label: string
  onChange: (value: string) => void
}) {
  return (
    <select
      value={value}
      aria-label={label}
      onChange={(event) => onChange(event.target.value)}
      className="h-8 cursor-pointer rounded border border-zinc-300 bg-white px-1.5 text-sm text-zinc-800"
    >
      {!options.includes(value) && <option value={value}>{value}</option>}
      {options.map((time) => (
        <option key={time} value={time}>
          {time}
        </option>
      ))}
    </select>
  )
}

function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string
  htmlFor?: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <div className="grid gap-1.5 sm:grid-cols-[110px_1fr] sm:items-start sm:gap-4">
      <div className="flex items-center gap-1.5 sm:pt-2">
        <label htmlFor={htmlFor} className="text-sm text-zinc-700">
          {label}:
        </label>
        {hint && (
          <Tooltip content={hint}>
            <span className="inline-flex h-4 w-4 cursor-help items-center justify-center rounded-full bg-zinc-400 text-[10px] font-bold text-white">
              ?
            </span>
          </Tooltip>
        )}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  )
}

function ProdutosDoCardapio() {
  const { data, loading, reload } = useMenuOverview()
  const [products, setProducts] = useState<MenuProduct[]>([])
  const [selectedMenuId, setSelectedMenuId] = useState<string | null>(null)
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null)
  const [editing, setEditing] = useState<MenuProduct | null>(null)
  const [creating, setCreating] = useState(false)
  const [creatingCategory, setCreatingCategory] = useState(false)
  const [managingOptions, setManagingOptions] = useState(false)
  const [optionGroups, setOptionGroups] = useState<MenuOptionGroup[]>([])
  const [schedulingProduct, setSchedulingProduct] = useState<MenuProduct | null>(null)
  const [pairingProduct, setPairingProduct] = useState<MenuProduct | null>(null)
  const [deletingProduct, setDeletingProduct] = useState<MenuProduct | null>(null)
  const [hidingProduct, setHidingProduct] = useState<MenuProduct | null>(null)
  const [visibility, setVisibility] = useState<VisibilityFilterValue>('all')
  const [savingStatus, setSavingStatus] = useState(false)
  const canManage = data?.permissions.manage ?? false
  const drag = useMenuReorder('products', setProducts, canManage, reload)

  useEffect(() => {
    if (data) {
      setProducts(data.products)
      setOptionGroups(data.option_groups)
    }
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

  const hasUncategorized = useMemo(
    () => products.some((product) => !product.category_id),
    [products]
  )

  const inFilter = useMemo(() => {
    if (selectedCategoryId === UNCATEGORIZED) {
      return products.filter((product) => !product.category_id)
    }
    return products.filter((product) =>
      product.category_id
        ? visibleCategoryIds.has(product.category_id)
        : !selectedMenuId && !selectedCategoryId
    )
  }, [products, visibleCategoryIds, selectedMenuId, selectedCategoryId])

  const productCounts = useMemo(
    () => ({
      total: inFilter.length,
      visible: inFilter.filter((p) => p.is_visible).length,
      invisible: inFilter.filter((p) => !p.is_visible).length,
    }),
    [inFilter]
  )

  const filtered = useMemo(
    () =>
      inFilter.filter((product) => {
        if (visibility === 'visible') return product.is_visible
        if (visibility === 'invisible') return !product.is_visible
        return true
      }),
    [inFilter, visibility]
  )

  function selectMenu(menuId: string | null) {
    setSelectedMenuId(menuId)
    setSelectedCategoryId(null)
  }

  function applyProductSaved(saved: MenuProduct) {
    setProducts((prev) =>
      prev.some((p) => p.id === saved.id)
        ? prev.map((p) => (p.id === saved.id ? saved : p))
        : [...prev, saved]
    )
    setEditing(null)
    setCreating(false)
  }

  function applyCategorySaved(saved: MenuCategory) {
    setCreatingCategory(false)
    setSelectedCategoryId(saved.id)
    if (selectedMenuId && selectedMenuId !== saved.menu_id) {
      setSelectedMenuId(saved.menu_id)
    }
    void reload()
  }

  async function applyProductStatus(
    product: MenuProduct,
    patch: { is_visible?: boolean; is_available?: boolean }
  ) {
    setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, ...patch } : p)))
    try {
      const saved = await updateMenuProduct(product.id, patch)
      setProducts((prev) => prev.map((p) => (p.id === saved.id ? saved : p)))
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível atualizar o produto.'))
      void reload()
    }
  }

  function toggleProductVisible(product: MenuProduct) {
    if (product.is_visible) {
      setHidingProduct(product)
      return
    }
    void applyProductStatus(product, { is_visible: true })
  }

  async function confirmProductHide() {
    if (!hidingProduct) return
    setSavingStatus(true)
    await applyProductStatus(hidingProduct, { is_visible: false })
    setSavingStatus(false)
    setHidingProduct(null)
  }

  async function confirmProductDelete() {
    if (!deletingProduct) return
    setSavingStatus(true)
    try {
      await deleteMenuProduct(deletingProduct.id)
      setProducts((prev) => prev.filter((p) => p.id !== deletingProduct.id))
      toast.success('Produto excluído.')
      setDeletingProduct(null)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível excluir o produto.'))
    } finally {
      setSavingStatus(false)
    }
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

  async function duplicateProduct(product: MenuProduct) {
    try {
      const saved = await duplicateMenuProduct(product.id)
      setProducts((prev) => [...prev, saved])
      toast.success('Produto duplicado.')
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível duplicar o produto.'))
    }
  }

  if (loading) return <SectionLoading />

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Itens do cardápio
        </h1>
        <div className="flex flex-wrap gap-2 lg:pt-1">
          <button
            type="button"
            disabled={!canManage}
            onClick={() => setCreating(true)}
            className={cn(
              'inline-flex h-9 items-center gap-1.5 rounded-md bg-[#E94B3C] px-3 text-sm font-medium text-white transition-colors',
              canManage
                ? 'cursor-pointer hover:bg-[#D03F32]'
                : 'cursor-not-allowed opacity-60'
            )}
          >
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-white/80">
              <Plus size={10} />
            </span>
            Adicionar Novo Item
          </button>
          <button
            type="button"
            onClick={() => setManagingOptions(true)}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-700 transition-colors hover:bg-zinc-50"
          >
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-zinc-700 text-white">
              <Plus size={10} />
            </span>
            Modelos de Opções
          </button>
          <VisibilityFilter
            counts={productCounts}
            value={visibility}
            onApply={setVisibility}
          />
        </div>
      </div>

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
        {hasUncategorized && !selectedMenuId && (
          <Pill
            active={selectedCategoryId === UNCATEGORIZED}
            onClick={() => setSelectedCategoryId(UNCATEGORIZED)}
          >
            Sem categoria
          </Pill>
        )}
        <button
          type="button"
          disabled={!canManage || (data?.menus.length ?? 0) === 0}
          onClick={() => setCreatingCategory(true)}
          className={cn(
            'inline-flex h-8 items-center gap-1.5 rounded-full bg-[#E94B3C] px-3 text-sm font-medium text-white transition-colors',
            canManage && (data?.menus.length ?? 0) > 0
              ? 'cursor-pointer hover:bg-[#D03F32]'
              : 'cursor-not-allowed opacity-60'
          )}
        >
          <span className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-white/80">
            <Plus size={10} />
          </span>
          Adicionar Categoria
        </button>
      </div>

      {/* Lista */}
      <div className="space-y-3">
        {filtered.map((item, index) => (
          <ProductRow
            key={item.id}
            item={item}
            index={index}
            drag={drag}
            canManage={canManage}
            onToggleRecommend={() => void toggleRecommend(item)}
            onEdit={() => setEditing(item)}
            onImageUpdated={(saved) =>
              setProducts((prev) =>
                prev.map((product) => (product.id === saved.id ? saved : product))
              )
            }
            onDuplicate={() => void duplicateProduct(item)}
            onSchedule={() => setSchedulingProduct(item)}
            onPairings={() => setPairingProduct(item)}
            onToggleVisible={() => toggleProductVisible(item)}
            onToggleAvailable={() =>
              void applyProductStatus(item, { is_available: !item.is_available })
            }
            onDelete={() => setDeletingProduct(item)}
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
        disabled={!canManage}
        onClick={() => setCreating(true)}
        className={cn(
          'flex h-11 w-full items-center justify-center gap-1 rounded-md bg-[#E94B3C] text-sm font-medium text-white transition-colors',
          canManage
            ? 'cursor-pointer hover:bg-[#D03F32]'
            : 'cursor-not-allowed opacity-60'
        )}
      >
        <Plus size={16} />
        Adicionar Novo Item
      </button>

      {(editing || creating) && (
        <ProdutoModal
          productId={editing?.id ?? null}
          defaultCategoryId={
            selectedCategoryId && selectedCategoryId !== UNCATEGORIZED
              ? selectedCategoryId
              : null
          }
          categories={allCategories}
          printers={data?.printers ?? []}
          catalog={products}
          optionGroups={optionGroups}
          onClose={() => {
            setEditing(null)
            setCreating(false)
          }}
          onSaved={applyProductSaved}
        />
      )}

      {managingOptions && (
        <ModelosOpcoesListaModal
          groups={optionGroups}
          canManage={canManage}
          onClose={() => setManagingOptions(false)}
          onChange={setOptionGroups}
        />
      )}

      {schedulingProduct && (
        <AgendamentoHorariosModal
          title="Horários ativos do produto"
          entityId={schedulingProduct.id}
          load={() => getProductSchedules(schedulingProduct.id)}
          save={(schedules) =>
            replaceProductSchedules(schedulingProduct.id, schedules).then(() => undefined)
          }
          onClose={() => setSchedulingProduct(null)}
        />
      )}

      {pairingProduct && (
        <HarmonizacaoModal
          product={pairingProduct}
          catalog={products}
          categories={allCategories}
          canManage={canManage}
          onClose={() => setPairingProduct(null)}
        />
      )}

      {creatingCategory && (
        <CategoriaModal
          category={null}
          defaultMenuId={selectedMenuId ?? data?.menus[0]?.id ?? ''}
          menus={data?.menus ?? []}
          printers={data?.printers ?? []}
          onClose={() => setCreatingCategory(false)}
          onSaved={applyCategorySaved}
        />
      )}

      {hidingProduct && (
        <ConfirmDialog
          busy={savingStatus}
          onCancel={() => setHidingProduct(null)}
          onConfirm={() => void confirmProductHide()}
          message={
            <>
              <p>
                O produto <strong>{hidingProduct.name}</strong> ficará invisível no
                cardápio.
              </p>
              <p>Deseja continuar?</p>
            </>
          }
        />
      )}

      {deletingProduct && (
        <ConfirmDialog
          busy={savingStatus}
          confirmLabel="EXCLUIR"
          onCancel={() => setDeletingProduct(null)}
          onConfirm={() => void confirmProductDelete()}
          message={
            <>
              <p>
                O produto <strong>{deletingProduct.name}</strong> será excluído
                permanentemente.
              </p>
              <p>Essa ação não pode ser desfeita. Deseja continuar?</p>
            </>
          }
        />
      )}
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
          ? 'bg-[#E94B3C] text-white'
          : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
      )}
    >
      {children}
    </button>
  )
}

function ProductListThumb({
  item,
  canManage,
  onUpdated,
}: {
  item: MenuProduct
  canManage: boolean
  onUpdated: (product: MenuProduct) => void
}) {
  const [imgError, setImgError] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const hasPhoto = Boolean(item.image_url) && !imgError

  useEffect(() => {
    setImgError(false)
  }, [item.image_url])

  async function pickPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setUploading(true)
    try {
      const blob = await prepareImageUpload(file)
      const detail = await getMenuProduct(item.id)
      const previousIds = (detail.images ?? []).map((image) => image.id)
      let saved = await uploadMenuProductImage(item.id, blob)
      // Remove fotos antigas para a nova virar capa (API de reorder ainda
      // não está no Render; a listagem troca só a foto principal).
      for (const imageId of previousIds) {
        saved = await removeMenuProductImage(item.id, imageId)
      }
      onUpdated(saved)
      toast.success('Foto atualizada.')
    } catch (error) {
      toast.error(
        error instanceof ImageError
          ? error.message
          : getApiErrorMessage(error, 'Não foi possível atualizar a foto.')
      )
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="relative h-16 w-16 shrink-0 sm:h-20 sm:w-20">
      <input
        ref={fileInput}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES}
        className="hidden"
        onChange={(event) => void pickPhoto(event)}
      />
      {hasPhoto ? (
        <img
          src={item.image_url!}
          alt={item.name}
          draggable={false}
          onError={() => setImgError(true)}
          className="h-full w-full rounded-md object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center rounded-md bg-zinc-200 text-xs text-zinc-500">
          Sem foto
        </div>
      )}
      {canManage && (
        <button
          type="button"
          disabled={uploading}
          aria-label={hasPhoto ? 'Editar foto' : 'Adicionar foto'}
          onClick={() => fileInput.current?.click()}
          className={cn(
            'absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-md bg-zinc-900/55 text-white opacity-0 transition-opacity hover:opacity-100 focus-visible:opacity-100',
            uploading && 'pointer-events-none opacity-100'
          )}
        >
          <Camera size={18} strokeWidth={1.75} />
          <span className="text-[9px] font-bold tracking-wide uppercase">
            {uploading ? 'Enviando…' : 'Editar foto'}
          </span>
        </button>
      )}
    </div>
  )
}

function ProductRow({
  item,
  index,
  drag,
  canManage,
  onToggleRecommend,
  onEdit,
  onImageUpdated,
  onDuplicate,
  onSchedule,
  onPairings,
  onToggleVisible,
  onToggleAvailable,
  onDelete,
}: {
  item: MenuProduct
  index: number
  drag: DragReorder
  canManage: boolean
  onToggleRecommend: () => void
  onEdit: () => void
  onImageUpdated: (product: MenuProduct) => void
  onDuplicate: () => void
  onSchedule: () => void
  onPairings: () => void
  onToggleVisible: () => void
  onToggleAvailable: () => void
  onDelete: () => void
}) {
  return (
    <div
      {...drag.itemProps(item.id)}
      className={cn(
        'rounded-lg border border-zinc-200 p-3 sm:p-4',
        listRowTone(index),
        drag.isDragging(item.id) && 'opacity-50'
      )}
    >
      <div className="flex gap-3">
        <DragHandle drag={drag} id={item.id} className="self-center" />

        <div className="flex min-w-0 flex-1 items-center gap-3">
          <ProductListThumb
            item={item}
            canManage={canManage}
            onUpdated={onImageUpdated}
          />

          <div className="min-w-0 flex-1 space-y-1">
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
        </div>

        <div className="flex shrink-0 flex-col items-start gap-2 self-center lg:items-end">
              <span className="text-sm font-semibold text-zinc-800">
                {formatPrice(item.price_cents)}
              </span>

              <div className="flex flex-col items-end gap-1">
                <StatusBadge
                  on={item.is_visible}
                  tone="visibility"
                  onLabel="Visível"
                  offLabel="Invisível"
                  hint={
                    item.is_visible
                      ? 'Clique para esconder este produto'
                      : 'Clique para exibir este produto'
                  }
                  disabled={!canManage}
                  onClick={onToggleVisible}
                />
                <StatusBadge
                  on={item.is_available}
                  tone="availability"
                  onLabel="Disponível"
                  offLabel="Indisponível"
                  hint={
                    item.is_available
                      ? 'Clique para marcar como indisponível'
                      : 'Clique para marcar como disponível'
                  }
                  disabled={!canManage}
                  onClick={onToggleAvailable}
                />
                <Tooltip
                  content={
                    !canManage
                      ? 'Você não tem permissão para alterar'
                      : item.is_recommended
                        ? 'Clique para remover a recomendação'
                        : 'Clique para recomendar este produto'
                  }
                >
                  <button
                    type="button"
                    aria-pressed={item.is_recommended}
                    aria-disabled={!canManage}
                    onClick={canManage ? onToggleRecommend : undefined}
                    className={cn(
                      'rounded-full px-2 py-0.5 text-xs font-medium transition-colors',
                      item.is_recommended
                        ? 'bg-amber-400 text-zinc-900'
                        : 'bg-transparent text-zinc-600 hover:bg-zinc-100',
                      canManage
                        ? 'cursor-pointer'
                        : 'cursor-not-allowed opacity-60'
                    )}
                  >
                    {item.is_recommended ? 'Recomendado pela casa' : 'Recomendar'}
                  </button>
                </Tooltip>
              </div>

              <div className="flex items-center gap-1 rounded-md border border-zinc-200 bg-white p-0.5">
                <IconAction
                  label={canManage ? 'Editar produto' : 'Você não tem permissão para editar'}
                  disabled={!canManage}
                  onClick={onEdit}
                >
                  <Pencil size={14} />
                </IconAction>
                <IconAction
                  label={
                    canManage ? 'Duplicar produto' : 'Você não tem permissão para duplicar'
                  }
                  disabled={!canManage}
                  onClick={onDuplicate}
                >
                  <Copy size={14} />
                </IconAction>
                <IconAction
                  label={
                    canManage
                      ? 'Agendamento'
                      : 'Você não tem permissão para agendar'
                  }
                  disabled={!canManage}
                  onClick={onSchedule}
                >
                  <Clock size={14} />
                </IconAction>
                <IconAction
                  label={
                    canManage
                      ? 'Harmonização'
                      : 'Você não tem permissão para editar'
                  }
                  disabled={!canManage}
                  onClick={onPairings}
                >
                  <Wine size={14} />
                </IconAction>
                <IconAction
                  label={
                    canManage ? 'Excluir produto' : 'Você não tem permissão para excluir'
                  }
                  disabled={!canManage}
                  onClick={onDelete}
                >
                  <Trash2 size={14} />
                </IconAction>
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
  onClick,
  disabled,
  children,
}: {
  label: string
  onClick?: () => void
  disabled?: boolean
  children: React.ReactNode
}) {
  return (
    <Tooltip content={label}>
      <button
        type="button"
        aria-label={label}
        aria-disabled={disabled}
        onClick={disabled ? undefined : onClick}
        className={cn(
          'inline-flex h-7 w-7 items-center justify-center rounded text-zinc-400 transition-colors',
          disabled
            ? 'cursor-not-allowed opacity-50'
            : 'cursor-pointer hover:bg-zinc-200 hover:text-zinc-700'
        )}
      >
        {children}
      </button>
    </Tooltip>
  )
}
