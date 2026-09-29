import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  Eye,
  MoreVertical,
  Search,
  Smile,
  UserRound,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { Input } from '@/components/ui/input'
import {
  DateRangePicker,
  defaultDateRange,
} from '@/components/DateRangePicker'
import {
  getSurveyResponse,
  listSurveyResponses,
  updateSurveyResponse,
  type Survey,
  type SurveyResponseDetail,
  type SurveyResponseListItem,
  type SurveyResponseSort,
} from '@/services/survey'

const SORT_OPTIONS: Array<{ id: SurveyResponseSort; label: string }> = [
  { id: 'newest', label: 'Últimas respostas' },
  { id: 'nps_high', label: 'NPS mais alto' },
  { id: 'nps_low', label: 'NPS mais baixo' },
  { id: 'rating_high', label: 'Melhores avaliações' },
  { id: 'rating_low', label: 'Piores avaliações' },
  { id: 'oldest', label: 'Respostas mais antigas' },
]

function formatDateTimeBr(iso: string) {
  const date = new Date(iso)
  return `${date.toLocaleDateString('pt-BR')} - ${date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })}`
}

function npsTone(score: number | null) {
  if (score === null) return 'empty'
  if (score >= 9) return 'good'
  if (score >= 7) return 'mid'
  return 'bad'
}

export function RespostasTab({
  surveys,
  surveyId,
  onSurveyChange,
}: {
  surveys: Survey[]
  surveyId: string
  onSurveyChange: (id: string) => void
}) {
  const initialRange = useMemo(() => defaultDateRange(), [])
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [sort, setSort] = useState<SurveyResponseSort>('newest')
  const [from, setFrom] = useState(initialRange.from)
  const [to, setTo] = useState(initialRange.to)
  const [onlyWithFeedback, setOnlyWithFeedback] = useState(false)
  const [showArchived, setShowArchived] = useState(false)
  const [page, setPage] = useState(1)
  const [items, setItems] = useState<SurveyResponseListItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [menuOpen, setMenuOpen] = useState(false)
  const [detailId, setDetailId] = useState<string | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const pageSize = 10

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [search])

  useEffect(() => {
    setPage(1)
    setSelectedIds([])
  }, [surveyId, debouncedSearch, sort, from, to, onlyWithFeedback, showArchived])

  useEffect(() => {
    if (!menuOpen) return
    function handleClick(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [menuOpen])

  async function reload() {
    if (!surveyId) {
      setItems([])
      setTotal(0)
      return
    }
    setLoading(true)
    try {
      const data = await listSurveyResponses(surveyId, {
        page,
        page_size: pageSize,
        search: debouncedSearch || undefined,
        from: from.toISOString(),
        to: to.toISOString(),
        sort,
        only_with_feedback: onlyWithFeedback || undefined,
        archived: showArchived,
      })
      setItems(data.items)
      setTotal(data.total)
      setSelectedIds((prev) =>
        prev.filter((id) => data.items.some((item) => item.id === id))
      )
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível carregar as respostas.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    surveyId,
    page,
    debouncedSearch,
    sort,
    from,
    to,
    onlyWithFeedback,
    showArchived,
  ])

  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const pageStart = total === 0 ? 0 : (page - 1) * pageSize + 1
  const pageEnd = Math.min(page * pageSize, total)
  const allSelected =
    items.length > 0 && items.every((item) => selectedIds.includes(item.id))

  function toggleAll() {
    if (allSelected) {
      setSelectedIds([])
      return
    }
    setSelectedIds(items.map((item) => item.id))
  }

  function toggleOne(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  async function archiveOne(item: SurveyResponseListItem) {
    try {
      await updateSurveyResponse(item.id, { is_archived: !item.is_archived })
      toast.success(item.is_archived ? 'Resposta restaurada.' : 'Resposta arquivada.')
      if (detailId === item.id) setDetailId(null)
      await reload()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível arquivar a resposta.'))
    }
  }

  function exportCsv() {
    const rows = [
      ['Cliente', 'NPS', 'Avaliação', 'Feedback', 'Data', 'Arquivada'],
      ...items.map((item) => [
        item.customer_name ?? 'Nome não informado',
        item.nps_score?.toString() ?? '',
        item.metrics_score?.toString() ?? '',
        item.feedback ?? '',
        formatDateTimeBr(item.created_at),
        item.is_archived ? 'sim' : 'não',
      ]),
    ]
    const csv = rows
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
      )
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `respostas-${surveyId || 'pesquisa'}.csv`
    link.click()
    URL.revokeObjectURL(url)
    setMenuOpen(false)
  }

  const detailIds = items.map((item) => item.id)

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <label className="block min-w-0 max-w-md flex-1">
          <span className="mb-1.5 block text-sm text-zinc-600">
            Escolha uma pesquisa para visualizar
          </span>
          <select
            value={surveyId}
            onChange={(event) => onSurveyChange(event.target.value)}
            className="h-10 w-full cursor-pointer rounded-md border border-violet-300 bg-white px-3 text-sm text-zinc-800 outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-400"
          >
            {surveys.length === 0 && (
              <option value="">Nenhuma pesquisa criada</option>
            )}
            {surveys.map((survey) => (
              <option key={survey.id} value={survey.id}>
                {survey.title}
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              size={14}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-400"
            />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar"
              className="h-10 w-[180px] border-zinc-300 pl-8"
            />
          </div>

          <DateRangePicker from={from} to={to} onChange={(next) => {
            setFrom(next.from)
            setTo(next.to)
          }} />

          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as SurveyResponseSort)}
            className="h-10 cursor-pointer rounded-md border border-violet-300 bg-white px-3 text-sm text-zinc-700 outline-none focus:border-violet-500"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              aria-label="Mais opções"
              onClick={() => setMenuOpen((open) => !open)}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-zinc-300 bg-white text-zinc-500 hover:bg-zinc-50"
            >
              <MoreVertical size={16} />
            </button>
            {menuOpen && (
              <div className="absolute top-11 right-0 z-20 w-56 overflow-hidden rounded-md border border-zinc-200 bg-white py-1 shadow-lg">
                <label className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-50">
                  <input
                    type="checkbox"
                    checked={onlyWithFeedback}
                    onChange={(event) => setOnlyWithFeedback(event.target.checked)}
                    className="h-4 w-4 cursor-pointer rounded border-zinc-300"
                  />
                  Somente com Feedbacks
                </label>
                <label className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-50">
                  <input
                    type="checkbox"
                    checked={showArchived}
                    onChange={(event) => setShowArchived(event.target.checked)}
                    className="h-4 w-4 cursor-pointer rounded border-zinc-300"
                  />
                  Respostas arquivadas
                </label>
                <div className="my-1 border-t border-zinc-100" />
                <button
                  type="button"
                  onClick={exportCsv}
                  className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm font-medium text-violet-700 hover:bg-violet-50"
                >
                  <Download size={14} />
                  Exportar
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-left text-zinc-500">
              <tr>
                <th className="w-10 px-3 py-3">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    className="h-4 w-4 cursor-pointer rounded border-zinc-300"
                    aria-label="Selecionar todas"
                  />
                </th>
                <th className="px-3 py-3 font-medium">Cliente</th>
                <th className="px-3 py-3 font-medium">NPS</th>
                <th className="px-3 py-3 font-medium">Feedback</th>
                <th className="px-3 py-3 text-right font-medium">Ações</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={5} className="px-3 py-12 text-center text-zinc-400">
                    Carregando respostas...
                  </td>
                </tr>
              )}
              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-3 py-12 text-center text-zinc-400">
                    Nenhuma resposta encontrada para este filtro.
                  </td>
                </tr>
              )}
              {!loading &&
                items.map((item) => {
                  const tone = npsTone(item.nps_score)
                  return (
                    <tr
                      key={item.id}
                      className="border-b border-zinc-100 last:border-b-0 hover:bg-zinc-50/70"
                    >
                      <td className="px-3 py-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(item.id)}
                          onChange={() => toggleOne(item.id)}
                          className="h-4 w-4 cursor-pointer rounded border-zinc-300"
                          aria-label="Selecionar resposta"
                        />
                      </td>
                      <td className="px-3 py-3 text-zinc-800">
                        {item.customer_name?.trim() || 'Nome não informado'}
                      </td>
                      <td className="px-3 py-3">
                        {item.nps_score === null ? (
                          <span className="text-zinc-400">--</span>
                        ) : (
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-white',
                              tone === 'good' && 'bg-[#F15924]',
                              tone === 'mid' && 'bg-[#FF8A3C]',
                              tone === 'bad' && 'bg-[#A83228]'
                            )}
                          >
                            <Smile size={12} />
                            {item.nps_score}
                          </span>
                        )}
                      </td>
                      <td className="max-w-[360px] truncate px-3 py-3 text-zinc-600">
                        {item.feedback || '—'}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            aria-label="Ver detalhes"
                            onClick={() => setDetailId(item.id)}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[#FFD0B0] text-[#E94B3C] hover:bg-[#FFF6EC]"
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            aria-label={
                              item.is_archived
                                ? 'Restaurar resposta'
                                : 'Arquivar resposta'
                            }
                            onClick={() => void archiveOne(item)}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-red-300 text-red-500 hover:bg-red-50"
                          >
                            <Archive size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 px-3 py-3 text-sm text-zinc-500">
          <p>
            Exibindo {pageStart}-{pageEnd} de {total} itens
          </p>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={16} />
            </button>
            {Array.from({ length: totalPages }, (_, index) => index + 1)
              .slice(0, 5)
              .map((pageNumber) => (
                <button
                  key={pageNumber}
                  type="button"
                  onClick={() => setPage(pageNumber)}
                  className={cn(
                    'inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-md px-2',
                    page === pageNumber
                      ? 'border border-violet-500 text-violet-700'
                      : 'text-zinc-600 hover:bg-zinc-100'
                  )}
                >
                  {pageNumber}
                </button>
              ))}
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {detailId && (
        <ResponseDetailModal
          responseId={detailId}
          ids={detailIds}
          onClose={() => setDetailId(null)}
          onNavigate={setDetailId}
          onArchived={() => void reload()}
        />
      )}
    </div>
  )
}


function ResponseDetailModal({
  responseId,
  ids,
  onClose,
  onNavigate,
  onArchived,
}: {
  responseId: string
  ids: string[]
  onClose: () => void
  onNavigate: (id: string) => void
  onArchived: () => void
}) {
  const [detail, setDetail] = useState<SurveyResponseDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const index = ids.indexOf(responseId)
  const hasPrev = index > 0
  const hasNext = index >= 0 && index < ids.length - 1

  useEffect(() => {
    let active = true
    setLoading(true)
    getSurveyResponse(responseId)
      .then((data) => {
        if (active) setDetail(data)
      })
      .catch((error) => {
        toast.error(getApiErrorMessage(error, 'Não foi possível abrir a resposta.'))
        onClose()
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [responseId, onClose])

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  async function archive() {
    if (!detail) return
    try {
      await updateSurveyResponse(detail.id, {
        is_archived: !detail.is_archived,
      })
      toast.success(
        detail.is_archived ? 'Resposta restaurada.' : 'Resposta arquivada.'
      )
      onArchived()
      onClose()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível arquivar a resposta.'))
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
      <div className="relative z-10 flex max-h-[90vh] w-full max-w-[720px] flex-col overflow-hidden rounded-lg bg-white shadow-xl">
        <div className="flex items-center justify-between gap-3 border-b border-zinc-200 px-4 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Fechar"
              onClick={onClose}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100"
            >
              <X size={16} />
            </button>
            <h2 className="text-base font-semibold text-zinc-800">
              Detalhes da resposta
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!hasPrev}
              onClick={() => hasPrev && onNavigate(ids[index - 1]!)}
              className="h-9 cursor-pointer rounded-md border border-zinc-300 px-3 text-sm text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Anterior
            </button>
            <button
              type="button"
              disabled={!hasNext}
              onClick={() => hasNext && onNavigate(ids[index + 1]!)}
              className="h-9 cursor-pointer rounded-md bg-[#E94B3C] px-3 text-sm font-medium text-white hover:bg-[#D03F32] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Próxima avaliação
            </button>
          </div>
        </div>

        <div className="space-y-4 overflow-y-auto px-5 py-5">
          {loading || !detail ? (
            <p className="py-10 text-center text-sm text-zinc-400">Carregando...</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-3 rounded-lg border border-zinc-200 px-4 py-3">
                <span className="inline-flex items-center gap-2 text-sm text-zinc-700">
                  <UserRound size={16} className="text-[#F15924]" />
                  {detail.customer_name?.trim() || 'Nome não informado'}
                </span>
                <span className="inline-flex items-center gap-2 text-sm text-zinc-600">
                  <Clock3 size={15} className="text-[#F15924]" />
                  {formatDateTimeBr(detail.created_at)}
                </span>
                <span className="ml-auto inline-flex items-center gap-2">
                  {detail.nps_score !== null && (
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-white',
                        npsTone(detail.nps_score) === 'good' && 'bg-[#F15924]',
                        npsTone(detail.nps_score) === 'mid' && 'bg-[#FF8A3C]',
                        npsTone(detail.nps_score) === 'bad' && 'bg-[#A83228]'
                      )}
                    >
                      <Smile size={12} />
                      {detail.nps_score}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => void archive()}
                    className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-red-300 px-2 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    <Archive size={13} />
                    {detail.is_archived ? 'Restaurar' : 'Arquivar'}
                  </button>
                </span>
              </div>

              <div className="space-y-4">
                {detail.answers.map((answer) => (
                  <div key={answer.question_id} className="space-y-1">
                    <p className="text-sm font-semibold text-zinc-800">
                      {answer.question_title}
                    </p>
                    <p className="text-sm text-zinc-600">
                      {answer.question_type === 'nps' ||
                      answer.question_type === 'metrics'
                        ? (answer.number_value?.toString() ?? '—')
                        : answer.question_type === 'multiple_choice'
                          ? (answer.option_value ?? '—')
                          : (answer.text_value?.trim() || '—')}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}
