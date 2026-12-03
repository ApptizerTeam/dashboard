import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Clock3, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { MenuOverview } from '@/services/menu'
import {
  DEFAULT_ANALYTICS_FILTERS,
  filtersEqual,
  type AnalyticsFilters,
} from '@/types/analyticsFilters'

interface AnalyticsFilterPanelProps {
  open: boolean
  menu: MenuOverview | null
  applied: AnalyticsFilters
  onClose: () => void
  onApply: (filters: AnalyticsFilters) => void
}

interface SelectOption {
  id: string
  label: string
}

function FilterMultiSelect({
  label,
  options,
  value,
  onChange,
  placeholder,
}: {
  label: string
  options: SelectOption[]
  value: string[]
  onChange: (value: string[]) => void
  placeholder: string
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) {
      setSearch('')
      return
    }
    function handlePointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    return () => document.removeEventListener('mousedown', handlePointerDown)
  }, [open])

  const labelById = useMemo(
    () => new Map(options.map((option) => [option.id, option.label])),
    [options]
  )

  const filteredOptions = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return options
    return options.filter((option) => option.label.toLowerCase().includes(q))
  }, [options, search])

  function toggle(id: string) {
    onChange(
      value.includes(id) ? value.filter((item) => item !== id) : [...value, id]
    )
  }

  return (
    <div ref={rootRef} className="space-y-1.5">
      <p className="text-sm font-medium text-zinc-700">{label}</p>
      <div className="relative">
        <div
          className={cn(
            'flex min-h-10 w-full items-center rounded-md border bg-white shadow-sm',
            open ? 'border-violet-500 ring-1 ring-violet-400' : 'border-zinc-200'
          )}
        >
          <input
            type="text"
            value={
              open
                ? search
                : value.length === 0
                  ? ''
                  : value.map((id) => labelById.get(id) ?? id).join(', ')
            }
            readOnly={!open}
            placeholder={placeholder}
            onFocus={() => setOpen(true)}
            onChange={(event) => setSearch(event.target.value)}
            className="min-h-10 w-full bg-transparent px-3 py-2 text-sm text-zinc-700 outline-none placeholder:text-zinc-400 read-only:cursor-pointer"
          />
          <button
            type="button"
            aria-label="Abrir lista"
            onClick={() => setOpen((current) => !current)}
            className="mr-2 shrink-0 cursor-pointer text-zinc-400"
          >
            ▾
          </button>
        </div>
        {open && (
          <ul className="absolute bottom-full left-0 right-0 z-30 mb-1 max-h-56 overflow-auto rounded-md border border-zinc-200 bg-white py-1 shadow-lg">
            {filteredOptions.length === 0 ? (
              <li className="px-3 py-2 text-sm text-zinc-400">Nenhum resultado</li>
            ) : (
              filteredOptions.map((option) => {
                const selected = value.includes(option.id)
                return (
                  <li key={option.id}>
                    <button
                      type="button"
                      onClick={() => toggle(option.id)}
                      className={cn(
                        'flex w-full cursor-pointer px-3 py-2 text-left text-sm hover:bg-zinc-50',
                        label === 'Grupos' && 'uppercase',
                        selected && 'bg-violet-50 font-medium text-violet-700'
                      )}
                    >
                      {option.label}
                    </button>
                  </li>
                )
              })
            )}
          </ul>
        )}
      </div>
    </div>
  )
}

export function AnalyticsFilterPanel({
  open,
  menu,
  applied,
  onClose,
  onApply,
}: AnalyticsFilterPanelProps) {
  const [draft, setDraft] = useState<AnalyticsFilters>(applied)

  useEffect(() => {
    if (open) setDraft(applied)
  }, [open, applied])

  useEffect(() => {
    if (!open) return
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  const categoryOptions = useMemo<SelectOption[]>(
    () =>
      (menu?.categories ?? []).map((category) => ({
        id: category.id,
        label: category.name,
      })),
    [menu]
  )

  const productOptions = useMemo<SelectOption[]>(
    () =>
      (menu?.products ?? []).map((product) => ({
        id: product.id,
        label: product.name,
      })),
    [menu]
  )

  const canApply = !filtersEqual(draft, applied)

  if (!open) return null

  return createPortal(
    <>
      <div
        className="fixed inset-0 z-[60] bg-black/20"
        onClick={onClose}
        aria-hidden
      />

      <aside
        role="dialog"
        aria-label="Filtro"
        className="fixed inset-y-0 right-0 z-[70] flex w-full max-w-[420px] flex-col bg-white shadow-xl"
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-zinc-200 px-4">
          <button
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100"
          >
            <X size={18} />
          </button>
          <h2 className="text-base font-semibold text-zinc-800">Filtro</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setDraft(DEFAULT_ANALYTICS_FILTERS)
                onApply(DEFAULT_ANALYTICS_FILTERS)
              }}
              className="h-9 cursor-pointer rounded-md px-3 text-sm font-medium text-zinc-600 hover:bg-zinc-100"
            >
              Limpar
            </button>
            <button
              type="button"
              disabled={!canApply}
              onClick={() => onApply(draft)}
              className="h-9 cursor-pointer rounded-md bg-violet-600 px-4 text-sm font-medium text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Aplicar
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <div>
            <p className="mb-2 text-sm font-medium text-zinc-800">Período</p>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              <label className="block">
                <span className="mb-1 block text-xs text-zinc-500">De</span>
                <div className="relative">
                  <Clock3
                    size={14}
                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-400"
                  />
                  <input
                    type="time"
                    value={draft.timeFrom}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        timeFrom: event.target.value,
                      }))
                    }
                    className="h-10 w-full rounded-md border border-zinc-200 bg-white pl-9 pr-3 text-sm text-zinc-800"
                  />
                </div>
              </label>
              <span className="pt-5 text-sm text-zinc-500">até</span>
              <label className="block">
                <span className="mb-1 block text-xs text-zinc-500">&nbsp;</span>
                <div className="relative">
                  <Clock3
                    size={14}
                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-400"
                  />
                  <input
                    type="time"
                    value={draft.timeTo}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        timeTo: event.target.value,
                      }))
                    }
                    className="h-10 w-full rounded-md border border-zinc-200 bg-white pl-9 pr-3 text-sm text-zinc-800"
                  />
                </div>
              </label>
            </div>
          </div>

          <div>
            <p className="text-sm font-medium text-zinc-800">Cardápio</p>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500">
              Os valores totais exibidos neste relatório correspondem aos pedidos
              que incluem os itens de cardápio selecionados abaixo
            </p>

            <div className="mt-4 space-y-4">
              <FilterMultiSelect
                label="Grupos"
                options={categoryOptions}
                value={draft.categoryIds}
                onChange={(categoryIds) =>
                  setDraft((current) => ({ ...current, categoryIds }))
                }
                placeholder="Escolha os grupos aqui"
              />
              <FilterMultiSelect
                label="Produtos"
                options={productOptions}
                value={draft.productIds}
                onChange={(productIds) =>
                  setDraft((current) => ({ ...current, productIds }))
                }
                placeholder="Escolha os produtos aqui"
              />
            </div>
          </div>
        </div>
      </aside>
    </>,
    document.body
  )
}

export { DEFAULT_ANALYTICS_FILTERS }
