import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { createPortal } from 'react-dom'
import {
  Eye,
  EyeOff,
  GripVertical,
  ImageIcon,
  MoreVertical,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { ACCEPTED_IMAGE_TYPES, ImageError, prepareImageUpload } from '@/lib/image'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tooltip } from '@/components/ui/tooltip'
import { useDragReorder, type DragReorder } from '@/hooks/useDragReorder'
import {
  PRODUCT_DESCRIPTION_MAX,
  PRODUCT_NAME_MAX,
  createMenuProduct,
  getMenuProduct,
  removeMenuProductImage,
  reorderMenuProductImages,
  updateMenuProduct,
  uploadMenuProductImage,
  uploadMenuProductSkuImage,
  type MenuCategory,
  type MenuOptionGroup,
  type MenuProduct,
  type MenuProductImage,
  type MenuSpicyLevel,
  type RestaurantPrinter,
} from '@/services/menu'
import { ModeloOpcoesModal } from '@/pages/dashboard/ModeloOpcoesModal'

const SERVES_OPTIONS = [1, 2, 3, 4, 5, 6, 8, 10]

const SPICY_OPTIONS: Array<{ value: MenuSpicyLevel; label: string }> = [
  { value: 'off', label: 'Desativado' },
  { value: 'mild', label: 'Pouco picante' },
  { value: 'medium', label: 'Picante' },
  { value: 'hot', label: 'Muito picante' },
]

interface DraftSku {
  id: string
  name: string
  description: string
  pdv_code: string
  price: string
  is_visible: boolean
  is_optional: boolean
  linked_product_id: string | null
  photo: {
    preview: string
    blob?: Blob
    path: string | null
  } | null
  /** Opcionais ligados a esta linha (SKU), separados da seção Opções do item. */
  optionals: AttachedOption[]
}

interface DraftPhoto {
  id: string
  preview: string
  blob?: Blob
  existing?: MenuProductImage
}

interface AttachedOption {
  id: string
  /** Vazio enquanto o select ainda está em "Selecione". */
  option_group_id: string
  name: string
  is_visible: boolean
}

function parseCents(value: string): number | null {
  const normalized = value.trim().replace(/\s/g, '').replace(',', '.')
  if (normalized === '') return 0
  const n = Number(normalized)
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null
}

export function ProdutoModal({
  productId,
  defaultCategoryId,
  categories,
  printers,
  catalog,
  optionGroups,
  onClose,
  onSaved,
}: {
  productId: string | null
  defaultCategoryId: string | null
  categories: MenuCategory[]
  printers: RestaurantPrinter[]
  catalog: MenuProduct[]
  optionGroups: MenuOptionGroup[]
  onClose: () => void
  onSaved: (product: MenuProduct) => void
}) {
  const [loading, setLoading] = useState(Boolean(productId))
  const [name, setName] = useState('')
  const [categoryId, setCategoryId] = useState(defaultCategoryId ?? '')
  const [description, setDescription] = useState('')
  const [minQty, setMinQty] = useState('1')
  const [maxQty, setMaxQty] = useState('')
  const [printerId, setPrinterId] = useState('')
  const [blockCart, setBlockCart] = useState(false)
  const [separatePrint, setSeparatePrint] = useState(false)
  const [is18Plus, setIs18Plus] = useState(false)
  const [glutenFree, setGlutenFree] = useState(false)
  const [lactoseFree, setLactoseFree] = useState(false)
  const [vegetarian, setVegetarian] = useState(false)
  const [vegan, setVegan] = useState(false)
  const [isNew, setIsNew] = useState(false)
  const [isCombo, setIsCombo] = useState(false)
  const [isPizza, setIsPizza] = useState(false)
  const [serves, setServes] = useState('')
  const [spicy, setSpicy] = useState<MenuSpicyLevel>('off')
  const [photos, setPhotos] = useState<DraftPhoto[]>([])
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([])
  const [skus, setSkus] = useState<DraftSku[]>([emptySku(false)])
  const [attached, setAttached] = useState<AttachedOption[]>([])
  const [groups, setGroups] = useState(optionGroups)
  const [linkProductId, setLinkProductId] = useState('')
  const [linkOptionId, setLinkOptionId] = useState('')
  const [optionEditorId, setOptionEditorId] = useState<string | null | false>(false)
  const [saving, setSaving] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const skuFileInputs = useRef<Record<string, HTMLInputElement | null>>({})

  const skuDrag = useDragReorder(setSkus)
  const optionDrag = useDragReorder(setAttached)
  const photoDrag = useDragReorder(setPhotos, { axis: 'x' })

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  useEffect(
    () => () => {
      photos.forEach((photo) => {
        if (photo.blob) URL.revokeObjectURL(photo.preview)
      })
    },
    [photos]
  )

  useEffect(() => {
    if (!productId) {
      setLoading(false)
      return
    }

    let active = true
    getMenuProduct(productId)
      .then((product) => {
        if (!active) return
        hydrate(product)
      })
      .catch((error) => {
        toast.error(getApiErrorMessage(error, 'Não foi possível carregar o produto.'))
        onClose()
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [productId, onClose])

  function hydrate(product: MenuProduct) {
    setName(product.name)
    setCategoryId(product.category_id ?? '')
    setDescription(product.description ?? '')
    setMinQty(String(product.min_qty ?? 1))
    setMaxQty(product.max_qty != null ? String(product.max_qty) : '')
    setPrinterId(product.printer_id ?? '')
    setBlockCart(product.block_add_to_cart)
    setSeparatePrint(product.separate_print)
    setIs18Plus(product.is_18_plus)
    setGlutenFree(product.is_gluten_free)
    setLactoseFree(product.is_lactose_free)
    setVegetarian(product.is_vegetarian)
    setVegan(product.is_vegan)
    setIsNew(product.is_new)
    setIsCombo(product.is_combo)
    setIsPizza(product.is_pizza)
    setServes(product.serves != null ? String(product.serves) : '')
    setSpicy(product.spicy_level ?? 'off')
    setPhotos(
      (product.images ?? []).map((image) => ({
        id: image.id,
        preview: image.image_url,
        existing: image,
      }))
    )
    setSkus(
      (product.skus ?? []).length > 0
        ? product.skus!.map((sku) => ({
            id: sku.id,
            name: sku.name,
            description: sku.description ?? '',
            pdv_code: sku.pdv_code ?? '',
            price: (sku.price_cents / 100).toFixed(2).replace('.', ','),
            is_visible: sku.is_visible,
            is_optional: sku.is_optional,
            linked_product_id: sku.linked_product_id ?? null,
            photo: sku.image_url
              ? {
                  preview: sku.image_url,
                  path: sku.image_path ?? null,
                }
              : null,
            optionals: (sku.option_groups ?? []).map((group) => ({
              id: `${sku.id}-${group.option_group_id}`,
              option_group_id: group.option_group_id,
              name: group.name,
              is_visible: group.is_visible,
            })),
          }))
        : [emptySku(false, product.name, product.price_cents)]
    )
    setAttached(
      (product.option_groups ?? []).map((group) => ({
        id: group.id,
        option_group_id: group.option_group_id,
        name: group.name,
        is_visible: group.is_visible,
      }))
    )
  }

  const availableOptions = useMemo(
    () =>
      groups.filter(
        (group) =>
          !attached.some(
            (item) => item.option_group_id && item.option_group_id === group.id
          )
      ),
    [groups, attached]
  )

  const canSubmit =
    name.trim().length > 0 &&
    skus.some((sku) => sku.name.trim().length > 0) &&
    skus.every((sku) => parseCents(sku.price) !== null) &&
    !saving &&
    !loading

  async function pickPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const blob = await prepareImageUpload(file)
      setPhotos((prev) => [
        ...prev,
        { id: crypto.randomUUID(), blob, preview: URL.createObjectURL(blob) },
      ])
    } catch (error) {
      toast.error(
        error instanceof ImageError ? error.message : 'Não foi possível processar a imagem.'
      )
    }
  }

  function removePhoto(photo: DraftPhoto) {
    setPhotos((prev) => prev.filter((item) => item.id !== photo.id))
    if (photo.existing) {
      setRemovedImageIds((prev) => [...prev, photo.existing!.id])
    }
    if (photo.blob) URL.revokeObjectURL(photo.preview)
  }

  function updateSku(id: string, patch: Partial<DraftSku>) {
    setSkus((prev) => prev.map((sku) => (sku.id === id ? { ...sku, ...patch } : sku)))
  }

  function linkCatalogProduct(sourceId: string) {
    const source = catalog.find((item) => item.id === sourceId)
    if (!source) return
    if (skus.some((sku) => sku.linked_product_id === source.id)) {
      toast.error('Esse produto já está vinculado.')
      setLinkProductId('')
      return
    }
    setSkus((prev) => [
      ...prev,
      {
        ...emptySku(false, source.name, source.price_cents, source.description ?? ''),
        linked_product_id: source.id,
        photo: source.image_url
          ? { preview: source.image_url, path: null }
          : null,
      },
    ])
    setLinkProductId('')
  }

  function attachOption(groupId: string) {
    const group = groups.find((item) => item.id === groupId)
    if (!group) return
    setAttached((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        option_group_id: group.id,
        name: group.name,
        is_visible: true,
      },
    ])
    setLinkOptionId('')
  }

  /** Abre uma linha aninhada sob um SKU (não mistura com a seção Opções). */
  function addSkuOptional(skuId: string) {
    setSkus((prev) =>
      prev.map((sku) =>
        sku.id === skuId
          ? {
              ...sku,
              optionals: [
                ...sku.optionals,
                {
                  id: crypto.randomUUID(),
                  option_group_id: '',
                  name: '',
                  is_visible: true,
                },
              ],
            }
          : sku
      )
    )
  }

  function chooseSkuOptional(skuId: string, optionalId: string, groupId: string) {
    const group = groups.find((item) => item.id === groupId)
    setSkus((prev) =>
      prev.map((sku) => {
        if (sku.id !== skuId) return sku
        if (
          groupId &&
          sku.optionals.some(
            (item) => item.id !== optionalId && item.option_group_id === groupId
          )
        ) {
          toast.error('Esse modelo de opção já está vinculado neste item.')
          return sku
        }
        return {
          ...sku,
          optionals: sku.optionals.map((item) =>
            item.id === optionalId
              ? {
                  ...item,
                  option_group_id: groupId,
                  name: group?.name ?? '',
                }
              : item
          ),
        }
      })
    )
  }

  async function pickSkuPhoto(skuId: string, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const blob = await prepareImageUpload(file)
      setSkus((prev) =>
        prev.map((sku) => {
          if (sku.id !== skuId) return sku
          if (sku.photo?.blob) URL.revokeObjectURL(sku.photo.preview)
          return {
            ...sku,
            photo: {
              blob,
              preview: URL.createObjectURL(blob),
              path: null,
            },
          }
        })
      )
    } catch (error) {
      toast.error(
        error instanceof ImageError ? error.message : 'Não foi possível processar a imagem.'
      )
    }
  }

  function clearSkuPhoto(skuId: string) {
    setSkus((prev) =>
      prev.map((sku) => {
        if (sku.id !== skuId) return sku
        if (sku.photo?.blob) URL.revokeObjectURL(sku.photo.preview)
        return { ...sku, photo: null }
      })
    )
  }

  function handleOptionModelSaved(saved: MenuOptionGroup) {
    setGroups((prev) => {
      const exists = prev.some((group) => group.id === saved.id)
      const next = exists
        ? prev.map((group) => (group.id === saved.id ? { ...group, ...saved } : group))
        : [...prev, saved]
      return next.sort((a, b) => a.name.localeCompare(b.name))
    })
    setAttached((prev) => {
      if (prev.some((item) => item.option_group_id === saved.id)) {
        return prev.map((item) =>
          item.option_group_id === saved.id ? { ...item, name: saved.name } : item
        )
      }
      return [
        ...prev,
        {
          id: crypto.randomUUID(),
          option_group_id: saved.id,
          name: saved.name,
          is_visible: true,
        },
      ]
    })
    setSkus((prev) =>
      prev.map((sku) => ({
        ...sku,
        optionals: sku.optionals.map((item) =>
          item.option_group_id === saved.id ? { ...item, name: saved.name } : item
        ),
      }))
    )
    setOptionEditorId(false)
  }

  async function save() {
    const draftSkus = skus.filter((sku) => sku.name.trim().length > 0)
    const parsedSkus = draftSkus.map((sku) => ({
      name: sku.name.trim(),
      description: sku.description.trim() || null,
      pdv_code: sku.pdv_code.trim() || null,
      price_cents: parseCents(sku.price) ?? 0,
      is_visible: sku.is_visible,
      is_optional: sku.is_optional,
      linked_product_id: sku.linked_product_id,
      image_path: sku.photo?.blob ? null : (sku.photo?.path ?? null),
      option_groups: sku.optionals
        .filter((item) => item.option_group_id)
        .map((item) => ({
          option_group_id: item.option_group_id,
          is_visible: item.is_visible,
        })),
    }))

    if (parsedSkus.length === 0) {
      toast.error('Adicione ao menos um item em Produtos.')
      return
    }

    setSaving(true)
    const payload = {
      name: name.trim(),
      category_id: categoryId || null,
      description: description.trim() || null,
      min_qty: Number(minQty) || 1,
      max_qty: maxQty.trim() ? Number(maxQty) : null,
      printer_id: printerId || null,
      block_add_to_cart: blockCart,
      separate_print: separatePrint,
      is_18_plus: is18Plus,
      is_gluten_free: glutenFree,
      is_lactose_free: lactoseFree,
      is_vegetarian: vegetarian,
      is_vegan: vegan,
      is_new: isNew,
      is_combo: isCombo,
      is_pizza: isPizza,
      serves: serves ? Number(serves) : null,
      spicy_level: spicy,
      skus: parsedSkus,
      option_groups: attached
        .filter((group) => group.option_group_id)
        .map((group) => ({
          option_group_id: group.option_group_id,
          is_visible: group.is_visible,
        })),
    }

    try {
      let saved = productId
        ? await updateMenuProduct(productId, payload)
        : await createMenuProduct(payload)

      for (const imageId of removedImageIds) {
        saved = await removeMenuProductImage(saved.id, imageId)
      }

      const orderedImageIds: string[] = []
      for (const photo of photos) {
        if (photo.existing) {
          if (!removedImageIds.includes(photo.existing.id)) {
            orderedImageIds.push(photo.existing.id)
          }
          continue
        }
        if (!photo.blob) continue

        const beforeIds = new Set((saved.images ?? []).map((image) => image.id))
        saved = await uploadMenuProductImage(saved.id, photo.blob)
        const added = (saved.images ?? []).find((image) => !beforeIds.has(image.id))
        if (added) orderedImageIds.push(added.id)
      }

      if (orderedImageIds.length > 0) {
        saved = await reorderMenuProductImages(saved.id, orderedImageIds)
      }

      const savedSkus = [...(saved.skus ?? [])].sort(
        (a, b) => a.sort_order - b.sort_order
      )
      for (let index = 0; index < draftSkus.length; index += 1) {
        const draft = draftSkus[index]
        const target = savedSkus[index]
        if (!draft?.photo?.blob || !target) continue
        saved = await uploadMenuProductSkuImage(saved.id, target.id, draft.photo.blob)
      }

      toast.success(productId ? 'Produto atualizado.' : 'Produto criado.')
      onSaved(saved)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível salvar o produto.'))
      setSaving(false)
    }
  }

  const produtoPortal = createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
      <button
        type="button"
        aria-label="Fechar"
        className="absolute inset-0 cursor-default bg-black/40"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-labelledby="product-modal-title"
        className="relative z-10 flex max-h-[94vh] w-full max-w-[1180px] flex-col overflow-hidden rounded-lg bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3">
          <h2 id="product-modal-title" className="text-lg font-semibold text-zinc-800">
            {productId ? 'Editar Item' : 'Adicionar Novo Item'}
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

        {loading ? (
          <p className="px-6 py-16 text-center text-sm text-zinc-500">Carregando item...</p>
        ) : (
          <div className="grid min-h-0 flex-1 gap-0 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
            <div className="space-y-4 border-b border-zinc-200 px-5 py-4 lg:border-r lg:border-b-0">
              <Field
                label="Fotos"
                hint="A primeira foto aparece na listagem. Arraste para reordenar. Use imagens quadradas; elas são reduzidas antes do envio."
              >
                <input
                  ref={fileInput}
                  type="file"
                  accept={ACCEPTED_IMAGE_TYPES}
                  onChange={(event) => void pickPhoto(event)}
                  className="hidden"
                />
                <div className="flex flex-wrap gap-2">
                  {photos.map((photo, index) => (
                    <div
                      key={photo.id}
                      {...photoDrag.itemProps(photo.id)}
                      className={cn(
                        'relative h-[72px] w-[72px]',
                        photoDrag.isDragging(photo.id) && 'opacity-50'
                      )}
                    >
                      <img
                        src={photo.preview}
                        alt=""
                        className="h-full w-full rounded-md border border-zinc-200 object-cover"
                      />
                      {index === 0 && (
                        <span className="pointer-events-none absolute inset-x-0 bottom-0 rounded-b-md bg-black/55 py-0.5 text-center text-[9px] font-semibold tracking-wide text-white uppercase">
                          Capa
                        </span>
                      )}
                      <ModalDragHandle
                        drag={photoDrag}
                        id={photo.id}
                        size={12}
                        className="absolute top-0.5 left-0.5 rounded bg-black/45 p-0.5 text-white hover:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => removePhoto(photo)}
                        aria-label="Remover foto"
                        className="absolute -top-1.5 -right-1.5 inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-zinc-800 text-white"
                      >
                        <X size={11} />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    className="flex h-[72px] w-[88px] cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed border-zinc-300 bg-zinc-50 text-[10px] font-semibold tracking-wide text-zinc-500 uppercase hover:bg-zinc-100"
                  >
                    <Plus size={14} />
                    Adicionar
                    <br />
                    foto
                  </button>
                </div>
              </Field>

              <Field label="Nome" htmlFor="product-name">
                <Input
                  id="product-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={PRODUCT_NAME_MAX}
                  autoFocus={!productId}
                  className="h-9 border-zinc-300"
                />
              </Field>

              <Field label="Descrição" htmlFor="product-description">
                <textarea
                  id="product-description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  maxLength={PRODUCT_DESCRIPTION_MAX}
                  rows={4}
                  className="w-full resize-y rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-800"
                />
                <p className="mt-1 text-xs italic text-zinc-400">
                  Produtos com uma boa descrição vendem 50% mais!
                </p>
              </Field>

              <Field label="Categoria" htmlFor="product-category">
                <select
                  id="product-category"
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                  className="h-9 w-full cursor-pointer rounded-md border border-zinc-300 bg-white px-3 text-sm uppercase"
                >
                  <option value="">Sem categoria</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Qtd. mínima" htmlFor="product-min-qty">
                  <Input
                    id="product-min-qty"
                    inputMode="numeric"
                    value={minQty}
                    onChange={(event) => setMinQty(event.target.value)}
                    className="h-9 border-zinc-300"
                  />
                </Field>
                <Field label="Qtd. máxima" htmlFor="product-max-qty">
                  <Input
                    id="product-max-qty"
                    inputMode="numeric"
                    value={maxQty}
                    onChange={(event) => setMaxQty(event.target.value)}
                    className="h-9 border-zinc-300"
                  />
                </Field>
              </div>

              <Field
                label="Impressora"
                htmlFor="product-printer"
                hint="As impressoras da loja são registradas pelo agente instalado no restaurante."
              >
                <select
                  id="product-printer"
                  value={printerId}
                  onChange={(event) => setPrinterId(event.target.value)}
                  className="h-9 w-full cursor-pointer rounded-md border border-zinc-300 bg-white px-3 text-sm"
                >
                  <option value="">
                    {printers.length === 0 ? 'Nenhuma impressora cadastrada' : ''}
                  </option>
                  {printers.map((printer) => (
                    <option key={printer.id} value={printer.id}>
                      {printer.name}
                    </option>
                  ))}
                </select>
              </Field>

              <div className="space-y-2 pl-[0px] sm:pl-0">
                <Flag
                  checked={blockCart}
                  onChange={setBlockCart}
                  hint="Impede que o cliente coloque este item no carrinho do tablet."
                >
                  Bloquear adicionar ao carrinho
                </Flag>
                <Flag checked={separatePrint} onChange={setSeparatePrint}>
                  Impressão separada
                </Flag>
                <Flag
                  checked={is18Plus}
                  onChange={setIs18Plus}
                  hint="Exibe aviso de restrição etária no cardápio."
                >
                  Maiores de 18
                </Flag>
                <Flag checked={glutenFree} onChange={setGlutenFree}>
                  Não contém glúten
                </Flag>
                <Flag checked={lactoseFree} onChange={setLactoseFree}>
                  Não contém lactose
                </Flag>
                <Flag checked={vegetarian} onChange={setVegetarian}>
                  Vegetariano
                </Flag>
                <Flag checked={vegan} onChange={setVegan}>
                  Vegano
                </Flag>
                <Flag checked={isNew} onChange={setIsNew}>
                  Novidade
                </Flag>
                <Flag
                  checked={isCombo}
                  onChange={setIsCombo}
                  hint="Marca o item como combo no cardápio do tablet."
                >
                  Combo
                </Flag>
                <Flag checked={isPizza} onChange={setIsPizza}>
                  Pizza
                </Flag>
              </div>

              <Field label="Prato atende a" htmlFor="product-serves">
                <select
                  id="product-serves"
                  value={serves}
                  onChange={(event) => setServes(event.target.value)}
                  className="h-9 w-full cursor-pointer rounded-md border border-zinc-300 bg-white px-3 text-sm"
                >
                  <option value="">Desativado</option>
                  {SERVES_OPTIONS.map((count) => (
                    <option key={count} value={count}>
                      {count} {count === 1 ? 'Pessoa' : 'Pessoas'}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Item Picante" htmlFor="product-spicy">
                <select
                  id="product-spicy"
                  value={spicy}
                  onChange={(event) => setSpicy(event.target.value as MenuSpicyLevel)}
                  className="h-9 w-full cursor-pointer rounded-md border border-zinc-300 bg-white px-3 text-sm"
                >
                  {SPICY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="space-y-5 bg-zinc-50/60 px-5 py-4">
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-zinc-800">Produtos</h3>
                <select
                  value={linkProductId}
                  onChange={(event) => {
                    const id = event.target.value
                    if (id) linkCatalogProduct(id)
                  }}
                  className="h-9 w-full cursor-pointer rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-500"
                >
                  <option value="">Clique para vincular um produto</option>
                  {catalog
                    .filter((item) => item.id !== productId)
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                </select>

                <div className="space-y-3">
                  {skus.map((sku) => {
                    const linkedName = sku.linked_product_id
                      ? catalog.find((item) => item.id === sku.linked_product_id)?.name
                      : null
                    const photoPreview =
                      sku.photo?.preview ??
                      (sku.linked_product_id
                        ? catalog.find((item) => item.id === sku.linked_product_id)
                            ?.image_url
                        : null)

                    return (
                      <div
                        key={sku.id}
                        {...skuDrag.itemProps(sku.id)}
                        className={cn(
                          'rounded-md border border-zinc-200 bg-white p-3',
                          skuDrag.isDragging(sku.id) && 'opacity-50'
                        )}
                      >
                        <div className="flex items-start gap-2">
                          <ModalDragHandle drag={skuDrag} id={sku.id} className="mt-2" />
                          <div className="shrink-0">
                            <input
                              ref={(node) => {
                                skuFileInputs.current[sku.id] = node
                              }}
                              type="file"
                              accept={ACCEPTED_IMAGE_TYPES}
                              className="hidden"
                              onChange={(event) => void pickSkuPhoto(sku.id, event)}
                            />
                            {photoPreview ? (
                              <div className="relative h-9 w-9">
                                <img
                                  src={photoPreview}
                                  alt=""
                                  className="h-9 w-9 rounded border border-zinc-200 object-cover"
                                />
                                <button
                                  type="button"
                                  aria-label="Remover foto do item"
                                  onClick={() => clearSkuPhoto(sku.id)}
                                  className="absolute -top-1.5 -right-1.5 inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded-full bg-zinc-800 text-white"
                                >
                                  <X size={10} />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                aria-label="Adicionar foto do item"
                                onClick={() => skuFileInputs.current[sku.id]?.click()}
                                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded border border-dashed border-zinc-300 bg-zinc-50 text-zinc-400 hover:bg-zinc-100"
                              >
                                <ImageIcon size={16} />
                              </button>
                            )}
                            {photoPreview && (
                              <button
                                type="button"
                                onClick={() => skuFileInputs.current[sku.id]?.click()}
                                className="mt-1 w-9 cursor-pointer text-[10px] text-blue-600 hover:text-blue-700"
                              >
                                Trocar
                              </button>
                            )}
                          </div>
                          <div className="min-w-0 flex-1 space-y-2">
                            {linkedName && (
                              <p className="text-[11px] font-medium text-blue-600">
                                Vinculado: {linkedName}
                              </p>
                            )}
                            <div className="grid grid-cols-[1fr_88px_90px] gap-1.5">
                              <Input
                                value={sku.name}
                                onChange={(event) =>
                                  updateSku(sku.id, { name: event.target.value })
                                }
                                placeholder="Nome"
                                className="h-8 border-zinc-300"
                              />
                              <Input
                                value={sku.pdv_code}
                                onChange={(event) =>
                                  updateSku(sku.id, { pdv_code: event.target.value })
                                }
                                placeholder="Nº PDV"
                                title="Código do produto no PDV"
                                className="h-8 border-zinc-300"
                              />
                              <Input
                                value={sku.price}
                                onChange={(event) =>
                                  updateSku(sku.id, { price: event.target.value })
                                }
                                placeholder="0,00"
                                className="h-8 border-zinc-300"
                              />
                            </div>
                            <Input
                              value={sku.description}
                              onChange={(event) =>
                                updateSku(sku.id, { description: event.target.value })
                              }
                              placeholder="Descrição do item"
                              className="h-8 border-zinc-300"
                            />
                            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-zinc-600">
                              <input
                                type="checkbox"
                                checked={sku.is_optional}
                                onChange={(event) =>
                                  updateSku(sku.id, { is_optional: event.target.checked })
                                }
                                className="h-3.5 w-3.5 cursor-pointer rounded border-zinc-300"
                              />
                              Item opcional
                            </label>
                          </div>
                          <div className="flex shrink-0 items-center gap-0.5">
                            <button
                              type="button"
                              aria-label={sku.is_visible ? 'Esconder item' : 'Exibir item'}
                              onClick={() =>
                                updateSku(sku.id, { is_visible: !sku.is_visible })
                              }
                              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                            >
                              {sku.is_visible ? <Eye size={14} /> : <EyeOff size={14} />}
                            </button>
                            <button
                              type="button"
                              aria-label="Excluir item"
                              onClick={() => {
                                if (sku.photo?.blob) URL.revokeObjectURL(sku.photo.preview)
                                setSkus((prev) => prev.filter((item) => item.id !== sku.id))
                              }}
                              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded text-zinc-400 hover:bg-zinc-100 hover:text-red-600"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        <SkuOptionals
                          sku={sku}
                          groups={groups}
                          onAdd={() => addSkuOptional(sku.id)}
                          onChoose={(optionalId, groupId) =>
                            chooseSkuOptional(sku.id, optionalId, groupId)
                          }
                          onToggleVisible={(optionalId) =>
                            setSkus((prev) =>
                              prev.map((row) =>
                                row.id === sku.id
                                  ? {
                                      ...row,
                                      optionals: row.optionals.map((opt) =>
                                        opt.id === optionalId
                                          ? { ...opt, is_visible: !opt.is_visible }
                                          : opt
                                      ),
                                    }
                                  : row
                              )
                            )
                          }
                          onRemove={(optionalId) =>
                            setSkus((prev) =>
                              prev.map((row) =>
                                row.id === sku.id
                                  ? {
                                      ...row,
                                      optionals: row.optionals.filter(
                                        (opt) => opt.id !== optionalId
                                      ),
                                    }
                                  : row
                              )
                            )
                          }
                          onEdit={(groupId) => setOptionEditorId(groupId)}
                          onReorder={(next) =>
                            setSkus((prev) =>
                              prev.map((row) =>
                                row.id === sku.id ? { ...row, optionals: next } : row
                              )
                            )
                          }
                        />
                      </div>
                    )
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setSkus((prev) => [...prev, emptySku(false)])}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md bg-[#E94B3C] px-3 text-sm font-medium text-white hover:bg-[#D03F32]"
                >
                  <Plus size={14} />
                  Adicionar Item
                </button>
              </section>

              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-zinc-800">Opções</h3>
                  <button
                    type="button"
                    onClick={() => setOptionEditorId(null)}
                    className="cursor-pointer text-sm whitespace-nowrap text-blue-600 hover:text-blue-700"
                  >
                    + Modelo de Opções
                  </button>
                </div>

                <select
                  value={linkOptionId}
                  onChange={(event) => {
                    const id = event.target.value
                    if (id) attachOption(id)
                  }}
                  className="h-9 w-full cursor-pointer rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-500"
                >
                  <option value="">Clique para vincular um modelo de opção</option>
                  {availableOptions.map((group) => (
                    <option key={group.id} value={group.id}>
                      {group.name}
                    </option>
                  ))}
                </select>

                <div className="overflow-hidden rounded-md border border-zinc-200 bg-white">
                  {attached
                    .filter((item) => item.option_group_id)
                    .map((item, index, list) => (
                    <div
                      key={item.id}
                      {...optionDrag.itemProps(item.id)}
                      className={cn(
                        'flex items-center gap-2 px-3 py-2',
                        index < list.length - 1 && 'border-b border-zinc-100',
                        optionDrag.isDragging(item.id) && 'opacity-50'
                      )}
                    >
                      <ModalDragHandle drag={optionDrag} id={item.id} />
                      <p className="min-w-0 flex-1 truncate text-sm text-zinc-800">
                        {item.name}
                      </p>
                      <button
                        type="button"
                        aria-label={item.is_visible ? 'Esconder opção' : 'Exibir opção'}
                        onClick={() =>
                          setAttached((prev) =>
                            prev.map((group) =>
                              group.id === item.id
                                ? { ...group, is_visible: !group.is_visible }
                                : group
                            )
                          )
                        }
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded text-zinc-400 hover:bg-zinc-100"
                      >
                        {item.is_visible ? <Eye size={14} /> : <EyeOff size={14} />}
                      </button>
                      <button
                        type="button"
                        aria-label="Editar opção"
                        onClick={() => setOptionEditorId(item.option_group_id)}
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        aria-label="Desvincular opção"
                        onClick={() =>
                          setAttached((prev) =>
                            prev.filter((group) => group.id !== item.id)
                          )
                        }
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded text-zinc-400 hover:bg-zinc-100 hover:text-red-600"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                  {attached.every((item) => !item.option_group_id) && (
                    <p className="px-3 py-6 text-center text-sm text-zinc-400">
                      Nenhuma opção vinculada.
                    </p>
                  )}
                </div>
              </section>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-zinc-200 bg-zinc-50 px-5 py-3">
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
            className="h-10 cursor-pointer bg-blue-600 px-6 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? 'Salvando...' : 'SALVAR'}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  )

  return (
    <>
      {produtoPortal}
      {optionEditorId !== false && (
        <ModeloOpcoesModal
          groupId={optionEditorId}
          catalog={groups}
          onClose={() => setOptionEditorId(false)}
          onSaved={handleOptionModelSaved}
        />
      )}
    </>
  )
}

function emptySku(
  optional: boolean,
  name = '',
  priceCents = 0,
  description = ''
): DraftSku {
  return {
    id: crypto.randomUUID(),
    name,
    description,
    pdv_code: '',
    price: priceCents ? (priceCents / 100).toFixed(2).replace('.', ',') : '',
    is_visible: true,
    is_optional: optional,
    linked_product_id: null,
    photo: null,
    optionals: [],
  }
}

function ModalDragHandle({
  drag,
  id,
  className,
  size = 16,
}: {
  drag: DragReorder
  id: string
  className?: string
  size?: number
}) {
  return (
    <button
      type="button"
      aria-label="Arrastar para reordenar"
      title="Arrastar para reordenar"
      {...drag.handleProps(id)}
      className={cn(
        'shrink-0 text-zinc-400 transition-colors',
        drag.enabled
          ? 'cursor-grab hover:text-zinc-600 active:cursor-grabbing'
          : 'cursor-not-allowed opacity-50',
        className
      )}
    >
      <GripVertical size={size} />
    </button>
  )
}

function SkuOptionals({
  sku,
  groups,
  onAdd,
  onChoose,
  onToggleVisible,
  onRemove,
  onEdit,
  onReorder,
}: {
  sku: DraftSku
  groups: MenuOptionGroup[]
  onAdd: () => void
  onChoose: (optionalId: string, groupId: string) => void
  onToggleVisible: (optionalId: string) => void
  onRemove: (optionalId: string) => void
  onEdit: (groupId: string) => void
  onReorder: (next: AttachedOption[]) => void
}) {
  const [items, setItems] = useState(sku.optionals)

  useEffect(() => {
    setItems(sku.optionals)
  }, [sku.optionals])

  const drag = useDragReorder(setItems, {
    onCommit: (next) => onReorder(next),
  })

  return (
    <div className="mt-2 space-y-2 pl-1">
      {items.map((item) => {
        const optionsForSlot = groups.filter(
          (group) =>
            group.id === item.option_group_id ||
            !items.some(
              (other) => other.id !== item.id && other.option_group_id === group.id
            )
        )

        return (
          <div
            key={item.id}
            {...drag.itemProps(item.id)}
            className={cn(
              'flex w-full items-center gap-2 pl-2',
              drag.isDragging(item.id) && 'opacity-50'
            )}
          >
            <ModalDragHandle drag={drag} id={item.id} />
            <span aria-hidden className="w-4 shrink-0 text-lg leading-none text-zinc-300">
              └
            </span>
            <select
              value={item.option_group_id}
              onChange={(event) => onChoose(item.id, event.target.value)}
              className="h-8 min-w-0 flex-1 cursor-pointer rounded-md border border-zinc-300 bg-white px-2 text-sm text-zinc-700"
            >
              <option value="">Selecione</option>
              {optionsForSlot.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              aria-label={item.is_visible ? 'Esconder opção' : 'Exibir opção'}
              onClick={() => onToggleVisible(item.id)}
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded text-zinc-400 hover:bg-zinc-100"
            >
              {item.is_visible ? <Eye size={14} /> : <EyeOff size={14} />}
            </button>
            <button
              type="button"
              aria-label="Remover vínculo"
              onClick={() => onRemove(item.id)}
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded text-zinc-400 hover:bg-zinc-100 hover:text-red-600"
            >
              <Trash2 size={14} />
            </button>
            <button
              type="button"
              aria-label="Mais opções"
              onClick={() => {
                if (item.option_group_id) onEdit(item.option_group_id)
              }}
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
            >
              <MoreVertical size={14} />
            </button>
          </div>
        )
      })}

      <button
        type="button"
        onClick={onAdd}
        className="cursor-pointer pl-2 text-sm text-blue-600 hover:text-blue-700"
      >
        + Vincular opcional
      </button>
    </div>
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
    <div className="grid gap-1.5 sm:grid-cols-[110px_1fr] sm:items-start sm:gap-3">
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

function Flag({
  checked,
  onChange,
  hint,
  children,
}: {
  checked: boolean
  onChange: (value: boolean) => void
  hint?: string
  children: React.ReactNode
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-700">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 cursor-pointer rounded border-zinc-300"
      />
      {children}
      {hint && (
        <Tooltip content={hint}>
          <span className="inline-flex h-4 w-4 cursor-help items-center justify-center rounded-full bg-zinc-400 text-[10px] font-bold text-white">
            ?
          </span>
        </Tooltip>
      )}
    </label>
  )
}
