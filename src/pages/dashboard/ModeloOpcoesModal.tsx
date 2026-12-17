import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Eye,
  EyeOff,
  GripVertical,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tooltip } from '@/components/ui/tooltip'
import {
  createOptionGroup,
  getOptionGroup,
  updateOptionGroup,
  type MenuOptionGroup,
  type MenuOptionPriceForm,
} from '@/services/menu'

interface DraftItem {
  key: string
  name: string
  description: string
  erp_code: string
  price: string
  is_visible: boolean
  linkedSlots: Array<{ key: string; option_group_id: string }>
}

function parseCents(value: string): number | null {
  const normalized = value.trim().replace(/\s/g, '').replace(',', '.')
  if (normalized === '') return 0
  const n = Number(normalized)
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null
}

function emptyItem(): DraftItem {
  return {
    key: crypto.randomUUID(),
    name: '',
    description: '',
    erp_code: '',
    price: '',
    is_visible: true,
    linkedSlots: [],
  }
}

function YesNo({
  value,
  onChange,
  name,
}: {
  value: boolean
  onChange: (value: boolean) => void
  name: string
}) {
  return (
    <div className="flex items-center gap-4 pt-1">
      <label className="inline-flex cursor-pointer items-center gap-1.5 text-sm text-zinc-700">
        <input
          type="radio"
          name={name}
          checked={value}
          onChange={() => onChange(true)}
          className="h-4 w-4 cursor-pointer accent-blue-600"
        />
        Sim
      </label>
      <label className="inline-flex cursor-pointer items-center gap-1.5 text-sm text-zinc-700">
        <input
          type="radio"
          name={name}
          checked={!value}
          onChange={() => onChange(false)}
          className="h-4 w-4 cursor-pointer accent-blue-600"
        />
        Não
      </label>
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
    <div className="grid gap-1.5 sm:grid-cols-[210px_1fr] sm:items-start sm:gap-3">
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

export function ModeloOpcoesModal({
  groupId,
  catalog,
  onClose,
  onSaved,
}: {
  groupId: string | null
  catalog: MenuOptionGroup[]
  onClose: () => void
  onSaved: (group: MenuOptionGroup) => void
}) {
  const [loading, setLoading] = useState(Boolean(groupId))
  const [saving, setSaving] = useState(false)
  const [name, setName] = useState('')
  const [priceForm, setPriceForm] = useState<MenuOptionPriceForm>('individual')
  const [minChoices, setMinChoices] = useState('1')
  const [maxChoices, setMaxChoices] = useState('1')
  const [hasQuantity, setHasQuantity] = useState(false)
  const [isRequired, setIsRequired] = useState(true)
  const [optionalAsProduct, setOptionalAsProduct] = useState(false)
  const [showDetailed, setShowDetailed] = useState(false)
  const [selectedByDefault, setSelectedByDefault] = useState(false)
  const [erpFilter, setErpFilter] = useState('')
  const [items, setItems] = useState<DraftItem[]>([])

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  useEffect(() => {
    if (!groupId) {
      setLoading(false)
      return
    }

    let active = true
    getOptionGroup(groupId)
      .then((group) => {
        if (!active) return
        setName(group.name)
        setPriceForm(group.price_form ?? 'individual')
        setMinChoices(String(group.min_choices ?? 1))
        setMaxChoices(String(group.max_choices ?? 1))
        setHasQuantity(group.has_quantity ?? false)
        setIsRequired(group.is_required ?? true)
        setOptionalAsProduct(group.optional_as_product ?? false)
        setShowDetailed(group.show_detailed ?? false)
        setSelectedByDefault(group.selected_by_default ?? false)
        setItems(
          (group.items ?? []).map((item) => ({
            key: item.id,
            name: item.name,
            description: item.description ?? '',
            erp_code: item.erp_code ?? '',
            price: (item.price_cents / 100).toFixed(2).replace('.', ','),
            is_visible: item.is_visible,
            linkedSlots: item.linked_option_group_ids.map((id) => ({
              key: crypto.randomUUID(),
              option_group_id: id,
            })),
          }))
        )
      })
      .catch((error) => {
        toast.error(getApiErrorMessage(error, 'Não foi possível carregar o modelo.'))
        onClose()
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [groupId, onClose])

  function updateItem(key: string, patch: Partial<DraftItem>) {
    setItems((prev) => prev.map((item) => (item.key === key ? { ...item, ...patch } : item)))
  }

  const filteredItems = erpFilter.trim()
    ? items.filter(
        (item) =>
          item.name.toLowerCase().includes(erpFilter.toLowerCase()) ||
          item.erp_code.toLowerCase().includes(erpFilter.toLowerCase())
      )
    : items

  const canSubmit =
    name.trim().length > 0 &&
    items.every((item) => !item.name.trim() || parseCents(item.price) !== null) &&
    !saving &&
    !loading

  async function save() {
    setSaving(true)
    const payload = {
      name: name.trim(),
      price_form: priceForm,
      min_choices: Number(minChoices) || 0,
      max_choices: Number(maxChoices) || 0,
      has_quantity: hasQuantity,
      is_required: isRequired,
      optional_as_product: optionalAsProduct,
      show_detailed: showDetailed,
      selected_by_default: selectedByDefault,
      items: items
        .filter((item) => item.name.trim())
        .map((item) => ({
          name: item.name.trim(),
          description: item.description.trim() || null,
          erp_code: item.erp_code.trim() || null,
          price_cents: parseCents(item.price) ?? 0,
          is_visible: item.is_visible,
          linked_option_group_ids: item.linkedSlots
            .map((slot) => slot.option_group_id)
            .filter(Boolean),
        })),
    }

    try {
      const saved = groupId
        ? await updateOptionGroup(groupId, payload)
        : await createOptionGroup(payload)

      toast.success(groupId ? 'Modelo atualizado.' : 'Modelo criado.')
      onSaved(saved)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível salvar o modelo.'))
      setSaving(false)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-3">
      <button
        type="button"
        aria-label="Fechar"
        className="absolute inset-0 cursor-default bg-black/40"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-labelledby="option-model-title"
        className="relative z-10 flex max-h-[94vh] w-full max-w-[860px] flex-col overflow-hidden rounded-lg bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3">
          <h2 id="option-model-title" className="text-lg font-semibold text-zinc-800">
            Modelo de Opções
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
          <p className="px-6 py-16 text-center text-sm text-zinc-500">Carregando modelo...</p>
        ) : (
          <div className="space-y-4 overflow-y-auto px-5 py-4">
            <Field label="Nome" htmlFor="option-model-name">
              <Input
                id="option-model-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Nome do modelo de opção"
                autoFocus={!groupId}
                className="h-9 border-zinc-300"
              />
            </Field>

            <Field
              label="Forma de preço"
              htmlFor="option-price-form"
              hint="Individual: cada opção tem seu preço. Compartilhado: o preço vem do item pai."
            >
              <select
                id="option-price-form"
                value={priceForm}
                onChange={(event) =>
                  setPriceForm(event.target.value as MenuOptionPriceForm)
                }
                className="h-9 w-full max-w-xs cursor-pointer rounded-md border border-zinc-300 bg-white px-3 text-sm"
              >
                <option value="individual">Individual</option>
                <option value="shared">Compartilhado</option>
              </select>
            </Field>

            <Field label="Qtd. escolha mínima" htmlFor="option-min">
              <Input
                id="option-min"
                inputMode="numeric"
                value={minChoices}
                onChange={(event) => setMinChoices(event.target.value)}
                className="h-9 w-24 border-zinc-300"
              />
            </Field>

            <Field label="Qtd. escolha máxima" htmlFor="option-max">
              <Input
                id="option-max"
                inputMode="numeric"
                value={maxChoices}
                onChange={(event) => setMaxChoices(event.target.value)}
                className="h-9 w-24 border-zinc-300"
              />
            </Field>

            <Field label="Quantidade de opcionais">
              <YesNo name="has-quantity" value={hasQuantity} onChange={setHasQuantity} />
            </Field>
            <Field
              label="Escolha Obrigatória"
              hint="Se sim, o cliente precisa escolher ao menos o mínimo antes de avançar."
            >
              <YesNo name="is-required" value={isRequired} onChange={setIsRequired} />
            </Field>
            <Field label="Opcional como produto">
              <YesNo
                name="optional-as-product"
                value={optionalAsProduct}
                onChange={setOptionalAsProduct}
              />
            </Field>
            <Field label="Mostra opcional detalhado">
              <YesNo name="show-detailed" value={showDetailed} onChange={setShowDetailed} />
            </Field>
            <Field label="Opcionais selecionados por padrão">
              <YesNo
                name="selected-by-default"
                value={selectedByDefault}
                onChange={setSelectedByDefault}
              />
            </Field>

            <div className="pt-2">
              <div className="mb-3 flex items-center gap-3">
                <h3 className="text-sm font-semibold text-zinc-800">Opções:</h3>
                <div className="h-px flex-1 bg-zinc-200" />
              </div>

              <Input
                value={erpFilter}
                onChange={(event) => setErpFilter(event.target.value)}
                placeholder="Carregar do ERP - Sistema de Gestão"
                className="mb-3 h-9 border-zinc-300"
              />

              <div className="space-y-3">
                {filteredItems.map((item) => (
                    <div
                      key={item.key}
                      className="rounded-md border border-zinc-200 bg-zinc-50/50 p-3"
                    >
                      <div className="flex gap-3">
                        <GripVertical size={16} className="mt-2 shrink-0 text-zinc-300" />

                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="grid grid-cols-[1fr_120px_80px] gap-1.5">
                            <Input
                              value={item.name}
                              onChange={(event) =>
                                updateItem(item.key, { name: event.target.value })
                              }
                              placeholder="Nome"
                              className="h-8 border-zinc-300 bg-white"
                            />
                            <Input
                              value={item.erp_code}
                              onChange={(event) =>
                                updateItem(item.key, { erp_code: event.target.value })
                              }
                              placeholder="Código (ERP)"
                              className="h-8 border-zinc-300 bg-white"
                            />
                            <Input
                              value={item.price}
                              onChange={(event) =>
                                updateItem(item.key, { price: event.target.value })
                              }
                              placeholder="0,00"
                              className="h-8 border-zinc-300 bg-white"
                            />
                          </div>
                          <Input
                            value={item.description}
                            onChange={(event) =>
                              updateItem(item.key, { description: event.target.value })
                            }
                            placeholder="Descrição da Opção"
                            className="h-8 border-zinc-300 bg-white"
                          />

                          <button
                            type="button"
                            onClick={() =>
                              updateItem(item.key, {
                                linkedSlots: [
                                  ...item.linkedSlots,
                                  { key: crypto.randomUUID(), option_group_id: '' },
                                ],
                              })
                            }
                            className="cursor-pointer text-xs text-blue-600 hover:text-blue-700"
                          >
                            + Vincular opcional
                          </button>

                          {item.linkedSlots.length > 0 && (
                            <div className="flex flex-col gap-2 pt-1">
                              {item.linkedSlots.map((slot) => (
                                <div
                                  key={slot.key}
                                  className="flex items-center gap-2 pl-1"
                                >
                                  <span className="text-zinc-300">└</span>
                                  <select
                                    value={slot.option_group_id}
                                    onChange={(event) =>
                                      updateItem(item.key, {
                                        linkedSlots: item.linkedSlots.map((row) =>
                                          row.key === slot.key
                                            ? {
                                                ...row,
                                                option_group_id: event.target.value,
                                              }
                                            : row
                                        ),
                                      })
                                    }
                                    className="h-8 min-w-0 flex-1 cursor-pointer rounded-md border border-zinc-300 bg-white px-2 text-sm"
                                  >
                                    <option value="">Selecione</option>
                                    {catalog
                                      .filter((group) => group.id !== groupId)
                                      .map((group) => (
                                        <option key={group.id} value={group.id}>
                                          {group.name}
                                        </option>
                                      ))}
                                  </select>
                                  <button
                                    type="button"
                                    aria-label="Remover vínculo"
                                    onClick={() =>
                                      updateItem(item.key, {
                                        linkedSlots: item.linkedSlots.filter(
                                          (row) => row.key !== slot.key
                                        ),
                                      })
                                    }
                                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded text-zinc-400 hover:bg-zinc-100 hover:text-red-600"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex shrink-0 flex-col gap-0.5">
                          <button
                            type="button"
                            aria-label={item.is_visible ? 'Esconder' : 'Exibir'}
                            onClick={() =>
                              updateItem(item.key, { is_visible: !item.is_visible })
                            }
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded text-zinc-400 hover:bg-zinc-100"
                          >
                            {item.is_visible ? <Eye size={14} /> : <EyeOff size={14} />}
                          </button>
                          <button
                            type="button"
                            aria-label="Excluir opção"
                            onClick={() =>
                              setItems((prev) => prev.filter((row) => row.key !== item.key))
                            }
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded text-zinc-400 hover:bg-zinc-100 hover:text-red-600"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                ))}
              </div>

              <div className="mt-3 flex flex-col items-start gap-3">
                <button
                  type="button"
                  onClick={() => setItems((prev) => [...prev, emptyItem()])}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md bg-[#E94B3C] px-3 text-sm font-medium text-white hover:bg-[#D03F32]"
                >
                  <Plus size={14} />
                  Adicionar Opção
                </button>
              </div>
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
}
