import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Copy, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Input } from '@/components/ui/input'
import { Tooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { ModeloOpcoesModal } from '@/pages/dashboard/ModeloOpcoesModal'
import {
  deleteOptionGroup,
  duplicateOptionGroup,
  updateOptionGroup,
  type MenuOptionGroup,
} from '@/services/menu'

export function ModelosOpcoesListaModal({
  groups,
  canManage,
  onClose,
  onChange,
}: {
  groups: MenuOptionGroup[]
  canManage: boolean
  onClose: () => void
  onChange: (groups: MenuOptionGroup[]) => void
}) {
  const [query, setQuery] = useState('')
  const [editorId, setEditorId] = useState<string | null | false>(false)
  const [deleting, setDeleting] = useState<MenuOptionGroup | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [deletingBusy, setDeletingBusy] = useState(false)

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape' && editorId === false && !deleting) onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose, editorId, deleting])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return groups
    return groups.filter((group) => group.name.toLowerCase().includes(needle))
  }, [groups, query])

  function upsertGroup(saved: MenuOptionGroup) {
    const next = groups.some((group) => group.id === saved.id)
      ? groups.map((group) => (group.id === saved.id ? { ...group, ...saved } : group))
      : [...groups, saved]
    onChange(next.sort((a, b) => a.name.localeCompare(b.name)))
    setEditorId(false)
  }

  async function toggleVisible(group: MenuOptionGroup) {
    if (!canManage || busyId) return
    const next = !(group.is_visible ?? true)
    const previous = groups
    const optimistic = groups.map((item) =>
      item.id === group.id ? { ...item, is_visible: next } : item
    )
    setBusyId(group.id)
    onChange(optimistic)
    try {
      const saved = await updateOptionGroup(group.id, { is_visible: next })
      onChange(
        optimistic.map((item) =>
          item.id === group.id ? { ...item, ...saved } : item
        )
      )
    } catch (error) {
      onChange(previous)
      toast.error(getApiErrorMessage(error, 'Não foi possível atualizar o modelo.'))
    } finally {
      setBusyId(null)
    }
  }

  async function duplicate(group: MenuOptionGroup) {
    if (!canManage || busyId) return
    setBusyId(group.id)
    try {
      const saved = await duplicateOptionGroup(group.id)
      onChange([...groups, saved].sort((a, b) => a.name.localeCompare(b.name)))
      toast.success('Modelo duplicado.')
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível duplicar o modelo.'))
    } finally {
      setBusyId(null)
    }
  }

  async function confirmDelete() {
    if (!deleting) return
    setDeletingBusy(true)
    try {
      await deleteOptionGroup(deleting.id)
      onChange(groups.filter((group) => group.id !== deleting.id))
      toast.success('Modelo excluído.')
      setDeleting(null)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível excluir o modelo.'))
    } finally {
      setDeletingBusy(false)
    }
  }

  return (
    <>
      {createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <button
            type="button"
            aria-label="Fechar"
            className="absolute inset-0 cursor-default bg-black/40"
            onClick={onClose}
          />
          <div
            role="dialog"
            aria-labelledby="option-models-list-title"
            className="relative z-10 flex max-h-[90vh] w-full max-w-[820px] flex-col overflow-hidden rounded-lg bg-white shadow-xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-zinc-200 px-5 py-4">
              <h2
                id="option-models-list-title"
                className="text-lg font-semibold text-zinc-800"
              >
                Modelos de Opções
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!canManage}
                  onClick={() =>
                    toast.info('Importação de modelos de opção em breve.')
                  }
                  className={cn(
                    'inline-flex h-9 items-center rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-700 transition-colors',
                    canManage
                      ? 'cursor-pointer hover:bg-zinc-50'
                      : 'cursor-not-allowed opacity-60'
                  )}
                >
                  Importar Modelo de Opção
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Fechar"
                  className="cursor-pointer text-zinc-400 transition-colors hover:text-zinc-600"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="space-y-4 overflow-y-auto px-5 py-4">
              <div className="relative">
                <Search
                  size={16}
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-400"
                />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Pesquise por um Modelo de Opções"
                  className="h-10 border-zinc-300 pl-9"
                />
              </div>

              <div className="overflow-hidden rounded-md border border-zinc-200">
                {filtered.map((group, index) => {
                  const visible = group.is_visible ?? true
                  return (
                    <div
                      key={group.id}
                      className={cn(
                        'flex items-center gap-3 px-4 py-3',
                        index % 2 === 1 ? 'bg-zinc-50' : 'bg-white',
                        index < filtered.length - 1 && 'border-b border-zinc-100'
                      )}
                    >
                      <p className="min-w-0 flex-1 truncate text-sm font-medium text-zinc-800">
                        {group.name}
                      </p>

                      <Tooltip
                        content={
                          canManage
                            ? visible
                              ? 'Clique para esconder este modelo'
                              : 'Clique para exibir este modelo'
                            : 'Você não tem permissão para alterar'
                        }
                      >
                        <button
                          type="button"
                          disabled={!canManage || busyId === group.id}
                          onClick={() => void toggleVisible(group)}
                          className={cn(
                            'rounded-full px-2 py-0.5 text-xs font-medium text-white transition-opacity',
                            visible ? 'bg-emerald-500' : 'bg-red-500',
                            canManage
                              ? 'cursor-pointer hover:opacity-85'
                              : 'cursor-not-allowed opacity-60'
                          )}
                        >
                          {visible ? 'Visível' : 'Invisível'}
                        </button>
                      </Tooltip>

                      <div className="flex shrink-0 items-center gap-0.5">
                        <Tooltip content="Editar">
                          <button
                            type="button"
                            disabled={!canManage}
                            onClick={() => setEditorId(group.id)}
                            className={cn(
                              'inline-flex h-7 w-7 items-center justify-center rounded text-zinc-400 transition-colors',
                              canManage
                                ? 'cursor-pointer hover:bg-zinc-200 hover:text-zinc-700'
                                : 'cursor-not-allowed opacity-50'
                            )}
                          >
                            <Pencil size={14} />
                          </button>
                        </Tooltip>
                        <Tooltip content="Duplicar">
                          <button
                            type="button"
                            disabled={!canManage || busyId === group.id}
                            onClick={() => void duplicate(group)}
                            className={cn(
                              'inline-flex h-7 w-7 items-center justify-center rounded text-zinc-400 transition-colors',
                              canManage
                                ? 'cursor-pointer hover:bg-zinc-200 hover:text-zinc-700'
                                : 'cursor-not-allowed opacity-50'
                            )}
                          >
                            <Copy size={14} />
                          </button>
                        </Tooltip>
                        <Tooltip content="Excluir">
                          <button
                            type="button"
                            disabled={!canManage}
                            onClick={() => setDeleting(group)}
                            className={cn(
                              'inline-flex h-7 w-7 items-center justify-center rounded text-zinc-400 transition-colors',
                              canManage
                                ? 'cursor-pointer hover:bg-zinc-200 hover:text-red-600'
                                : 'cursor-not-allowed opacity-50'
                            )}
                          >
                            <Trash2 size={14} />
                          </button>
                        </Tooltip>
                      </div>
                    </div>
                  )
                })}

                {filtered.length === 0 && (
                  <p className="px-4 py-10 text-center text-sm text-zinc-400">
                    {query.trim()
                      ? 'Nenhum modelo encontrado para esta busca.'
                      : 'Nenhum modelo de opção cadastrado.'}
                  </p>
                )}
              </div>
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
                disabled={!canManage}
                onClick={() => setEditorId(null)}
                className="h-10 cursor-pointer bg-emerald-500 px-5 text-white hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Plus size={14} className="mr-1" />
                CRIAR MODELO
              </Button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {editorId !== false && (
        <ModeloOpcoesModal
          groupId={editorId}
          catalog={groups}
          onClose={() => setEditorId(false)}
          onSaved={upsertGroup}
        />
      )}

      {deleting && (
        <ConfirmDialog
          busy={deletingBusy}
          onCancel={() => setDeleting(null)}
          onConfirm={() => void confirmDelete()}
          message={
            <>
              <p>
                Excluir o modelo <strong>{deleting.name}</strong>?
              </p>
              <p className="mt-2 text-sm text-zinc-500">
                Ele será removido dos produtos e itens em que estiver vinculado.
              </p>
            </>
          }
        />
      )}
    </>
  )
}
