import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, Plus, Search, Trash2, X } from 'lucide-react'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import {
  getProductPairings,
  replaceProductPairings,
  type MenuCategory,
  type MenuProduct,
} from '@/services/menu'

interface PairingSlot {
  key: string
  productId: string
}

export function HarmonizacaoModal({
  product,
  catalog,
  categories,
  canManage,
  onClose,
}: {
  product: MenuProduct
  catalog: MenuProduct[]
  categories: MenuCategory[]
  canManage: boolean
  onClose: () => void
}) {
  const [slots, setSlots] = useState<PairingSlot[]>([{ key: crypto.randomUUID(), productId: '' }])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        if (openKey) setOpenKey(null)
        else onClose()
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose, openKey])

  useEffect(() => {
    let active = true
    getProductPairings(product.id)
      .then((pairings) => {
        if (!active) return
        setSlots(
          pairings.length > 0
            ? pairings.map((pairing) => ({
                key: pairing.id,
                productId: pairing.paired_product_id,
              }))
            : [{ key: crypto.randomUUID(), productId: '' }]
        )
      })
      .catch((error) => {
        toast.error(getApiErrorMessage(error, 'Não foi possível carregar a harmonização.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [product.id])

  const categoryNameById = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories]
  )

  const selectable = useMemo(
    () => catalog.filter((item) => item.id !== product.id),
    [catalog, product.id]
  )

  const grouped = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const byCategory = new Map<string, MenuProduct[]>()

    for (const item of selectable) {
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
        items: items.sort((a, b) => a.name.localeCompare(b.name)),
      }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [selectable, categoryNameById, query])

  function productLabel(productId: string) {
    return selectable.find((item) => item.id === productId)?.name ?? 'Selecione um Item'
  }

  function choose(slotKey: string, productId: string) {
    if (
      productId &&
      slots.some((slot) => slot.key !== slotKey && slot.productId === productId)
    ) {
      toast.error('Esse item já está na harmonização.')
      return
    }
    setSlots((prev) =>
      prev.map((slot) => (slot.key === slotKey ? { ...slot, productId } : slot))
    )
    setOpenKey(null)
    setQuery('')
  }

  async function save() {
    if (!canManage) return
    setSaving(true)
    try {
      await replaceProductPairings(
        product.id,
        slots.map((slot) => slot.productId).filter(Boolean)
      )
      toast.success('Harmonização salva.')
      onClose()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível salvar a harmonização.'))
      setSaving(false)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
      <button
        type="button"
        aria-label="Fechar"
        className="absolute inset-0 cursor-default bg-black/40"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-labelledby="harmonizacao-title"
        className="relative z-10 flex max-h-[90vh] w-full max-w-[720px] flex-col overflow-hidden rounded-lg bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
          <h2 id="harmonizacao-title" className="text-lg font-semibold text-zinc-800">
            Harmonização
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

        <div className="space-y-5 overflow-y-auto px-5 py-5">
          <div className="flex gap-4">
            {product.image_url ? (
              <img
                src={product.image_url}
                alt=""
                className="h-20 w-20 shrink-0 rounded-lg object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-xs text-zinc-400">
                Sem foto
              </div>
            )}
            <div className="min-w-0 flex-1 space-y-2">
              <div className="grid grid-cols-[88px_1fr] items-start gap-x-3 gap-y-2">
                <span className="text-sm font-semibold text-zinc-800">Nome</span>
                <span className="text-sm text-zinc-700">{product.name}</span>
                <span className="text-sm font-semibold text-zinc-800">Descrição</span>
                <span className="text-sm leading-relaxed text-zinc-700">
                  {product.description?.trim() || 'Sem descrição.'}
                </span>
              </div>
            </div>
          </div>

          {loading ? (
            <p className="py-8 text-center text-sm text-zinc-500">Carregando...</p>
          ) : (
            <div className="space-y-3">
              {slots.map((slot) => (
                <PairingPicker
                  key={slot.key}
                  label={productLabel(slot.productId)}
                  selected={Boolean(slot.productId)}
                  open={openKey === slot.key}
                  query={query}
                  grouped={grouped}
                  disabled={!canManage}
                  onToggle={() => {
                    setOpenKey((current) => (current === slot.key ? null : slot.key))
                    setQuery('')
                  }}
                  onQuery={setQuery}
                  onChoose={(id) => choose(slot.key, id)}
                  onRemove={() =>
                    setSlots((prev) => {
                      const next = prev.filter((item) => item.key !== slot.key)
                      return next.length > 0
                        ? next
                        : [{ key: crypto.randomUUID(), productId: '' }]
                    })
                  }
                />
              ))}

              {canManage && (
                <button
                  type="button"
                  onClick={() =>
                    setSlots((prev) => [
                      ...prev,
                      { key: crypto.randomUUID(), productId: '' },
                    ])
                  }
                  className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-md bg-[#E94B3C] px-3 text-sm font-medium text-white hover:bg-[#D03F32]"
                >
                  <Plus size={14} />
                  Adicionar outro item
                </button>
              )}
            </div>
          )}
        </div>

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
            disabled={!canManage || saving || loading}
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
}

function PairingPicker({
  label,
  selected,
  open,
  query,
  grouped,
  disabled,
  onToggle,
  onQuery,
  onChoose,
  onRemove,
}: {
  label: string
  selected: boolean
  open: boolean
  query: string
  grouped: Array<{ name: string; items: MenuProduct[] }>
  disabled: boolean
  onToggle: () => void
  onQuery: (value: string) => void
  onChoose: (productId: string) => void
  onRemove: () => void
}) {
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function handleClick(event: MouseEvent) {
      if (!root.current?.contains(event.target as Node)) onToggle()
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open, onToggle])

  return (
    <div ref={root} className="flex items-start gap-2">
      <div className="relative min-w-0 flex-1">
        <button
          type="button"
          disabled={disabled}
          onClick={onToggle}
          className={cn(
            'flex h-10 w-full items-center justify-between rounded-md border border-zinc-300 bg-white px-3 text-left text-sm',
            selected ? 'text-zinc-800' : 'text-zinc-400',
            disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:bg-zinc-50'
          )}
        >
          <span className="truncate">{label}</span>
          <ChevronDown size={16} className="shrink-0 text-zinc-400" />
        </button>

        {open && (
          <div className="absolute inset-x-0 top-[calc(100%+4px)] z-20 overflow-hidden rounded-md border border-zinc-200 bg-white shadow-lg">
            <div className="relative border-b border-zinc-100 p-2">
              <Search
                size={14}
                className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-zinc-400"
              />
              <Input
                autoFocus
                value={query}
                onChange={(event) => onQuery(event.target.value)}
                placeholder="Pesquisar item..."
                className="h-9 border-zinc-200 pl-8"
              />
            </div>
            <div className="max-h-64 overflow-y-auto py-1">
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
                        onClick={() => onChoose(item.id)}
                        className="flex w-full cursor-pointer px-3 py-2 text-left text-sm text-zinc-800 hover:bg-blue-50"
                      >
                        {item.name}
                      </button>
                    ))}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        disabled={disabled}
        aria-label="Remover item"
        onClick={onRemove}
        className={cn(
          'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-zinc-500',
          disabled
            ? 'cursor-not-allowed opacity-50'
            : 'cursor-pointer hover:bg-zinc-100 hover:text-red-600'
        )}
      >
        <Trash2 size={16} />
      </button>
    </div>
  )
}
