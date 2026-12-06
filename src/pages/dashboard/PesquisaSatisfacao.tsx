import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  Check,
  Eye,
  FileText,
  GripVertical,
  MoreVertical,
  Plus,
  Smile,
  Trash2,
  Copy,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { Input } from '@/components/ui/input'
import { useDragReorder } from '@/hooks/useDragReorder'
import {
  createSurvey,
  deleteSurvey as deleteSurveyRequest,
  duplicateSurvey as duplicateSurveyRequest,
  getSurveyAnalytics,
  listSurveys,
  updateSurvey,
  type Survey,
  type SurveyAnalytics,
  type SurveyPeriod,
  type SurveyQuestion,
  type SurveyQuestionType,
} from '@/services/survey'
import { RespostasTab } from '@/pages/dashboard/PesquisaRespostas'
import {
  DateRangePicker,
  defaultDateRange,
} from '@/components/DateRangePicker'

type TabId = 'analises' | 'respostas' | 'minhas'
type QuestionType = SurveyQuestionType

const TABS: Array<{ id: TabId; label: string }> = [
  { id: 'analises', label: 'Análises' },
  { id: 'respostas', label: 'Respostas' },
  { id: 'minhas', label: 'Minhas Pesquisas' },
]

const PERIODS: Array<{ id: SurveyPeriod; label: string; icon?: boolean }> = [
  { id: '30d', label: 'Últimos 30 dias' },
  { id: 'month', label: 'Este mês' },
  { id: 'custom', label: 'Personalizar', icon: true },
]

const QUESTION_TYPES: Array<{ id: QuestionType; label: string }> = [
  { id: 'open', label: 'Resposta aberta' },
  { id: 'customer_data', label: 'Dados do cliente' },
  { id: 'metrics', label: 'Avaliar métricas' },
  { id: 'nps', label: 'NPS (Net Promote Score)' },
  { id: 'multiple_choice', label: 'Multipla escolha' },
]

function newId() {
  return crypto.randomUUID()
}

function formatCreatedAt(iso: string) {
  const date = new Date(iso)
  const day = date.toLocaleDateString('pt-BR')
  const time = date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })
  return `Criada dia ${day} - ${time}`
}

function defaultQuestion(type: QuestionType = 'open'): SurveyQuestion {
  const titles: Record<QuestionType, string> = {
    open: 'Deixe aqui uma crítica, elogio ou sugestão!',
    customer_data: 'Seus dados de contato',
    metrics: 'Como você avalia nossa experiência?',
    nps: 'Em uma escala de 0 a 10, quanto você recomendaria nosso restaurante?',
    multiple_choice: 'Qual opção melhor descreve sua visita?',
  }
  return {
    id: newId(),
    type,
    title: titles[type],
    required: false,
    options:
      type === 'multiple_choice' ? ['Ótima', 'Boa', 'Regular', 'Ruim'] : [],
    sort_order: 0,
  }
}

function createEmptySurveyDraft(): Survey {
  return {
    id: newId(),
    title: '',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    is_active: true,
    response_count: 0,
    questions: [defaultQuestion('open')],
  }
}

function toQuestionPayload(questions: SurveyQuestion[]) {
  return questions.map((question) => ({
    id: question.id,
    type: question.type,
    title: question.title,
    required: question.required,
    options: question.options,
  }))
}

type EditorState =
  | { open: false }
  | { open: true; mode: 'create' | 'edit'; draft: Survey }

export default function PesquisaSatisfacao() {
  const [searchParams, setSearchParams] = useSearchParams()
  const surveyFromUrl = searchParams.get('survey')?.trim() || ''
  const [tab, setTab] = useState<TabId>('analises')
  const [surveys, setSurveys] = useState<Survey[]>([])
  const [selectedSurveyId, setSelectedSurveyId] = useState(surveyFromUrl)
  const [period, setPeriod] = useState<SurveyPeriod>('month')
  const [editor, setEditor] = useState<EditorState>({ open: false })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const reload = useCallback(async () => {
    const data = await listSurveys()
    setSurveys(data)
    setSelectedSurveyId((current) => {
      if (current && data.some((survey) => survey.id === current)) return current
      if (surveyFromUrl && data.some((survey) => survey.id === surveyFromUrl)) {
        return surveyFromUrl
      }
      return data[0]?.id ?? ''
    })
    return data
  }, [surveyFromUrl])

  useEffect(() => {
    let active = true
    setLoading(true)
    reload()
      .catch((error) => {
        if (!active) return
        toast.error(getApiErrorMessage(error, 'Não foi possível carregar as pesquisas.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [reload])

  useEffect(() => {
    if (!selectedSurveyId) return
    if (searchParams.get('survey') === selectedSurveyId) return
    const next = new URLSearchParams(searchParams)
    next.set('survey', selectedSurveyId)
    setSearchParams(next, { replace: true })
  }, [selectedSurveyId, searchParams, setSearchParams])

  function openCreate() {
    setEditor({ open: true, mode: 'create', draft: createEmptySurveyDraft() })
  }

  function openEdit(survey: Survey) {
    setEditor({
      open: true,
      mode: 'edit',
      draft: {
        ...survey,
        questions: survey.questions.map((question) => ({
          ...question,
          options: [...question.options],
        })),
      },
    })
  }

  function closeEditor() {
    setEditor({ open: false })
    setTab('minhas')
  }

  async function saveDraft(draft: Survey) {
    setSaving(true)
    const payload = {
      title: draft.title.trim() || 'Pesquisa sem título',
      is_active: draft.is_active,
      questions: toQuestionPayload(draft.questions),
    }

    try {
      const saved =
        editor.open && editor.mode === 'edit'
          ? await updateSurvey(draft.id, payload)
          : await createSurvey(payload)

      await reload()
      setSelectedSurveyId(saved.id)
      setEditor({ open: false })
      setTab('minhas')
      toast.success(
        editor.open && editor.mode === 'edit'
          ? 'Pesquisa atualizada.'
          : 'Pesquisa criada.'
      )
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível salvar a pesquisa.'))
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(surveyId: string, isActive: boolean) {
    setSurveys((prev) =>
      prev.map((item) =>
        item.id === surveyId ? { ...item, is_active: isActive } : item
      )
    )
    try {
      const saved = await updateSurvey(surveyId, { is_active: isActive })
      setSurveys((prev) =>
        prev.map((item) => (item.id === saved.id ? saved : item))
      )
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível atualizar o status.'))
      void reload()
    }
  }

  async function removeSurvey(surveyId: string) {
    try {
      await deleteSurveyRequest(surveyId)
      const data = await reload()
      toast.success('Pesquisa excluída.')
      if (selectedSurveyId === surveyId) {
        setSelectedSurveyId(data[0]?.id ?? '')
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível excluir a pesquisa.'))
    }
  }

  async function copySurvey(survey: Survey) {
    try {
      const saved = await duplicateSurveyRequest(survey.id)
      await reload()
      setSelectedSurveyId(saved.id)
      toast.success('Pesquisa duplicada.')
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível duplicar a pesquisa.'))
    }
  }

  function goToResults(surveyId: string) {
    setSelectedSurveyId(surveyId)
    setTab('analises')
  }

  if (editor.open) {
    return (
      <SurveyEditor
        mode={editor.mode}
        draft={editor.draft}
        saving={saving}
        onChange={(draft) => setEditor({ open: true, mode: editor.mode, draft })}
        onBack={closeEditor}
        onSave={() => void saveDraft(editor.draft)}
      />
    )
  }

  if (loading) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-white px-6 py-16 text-center text-sm text-zinc-500">
        Carregando pesquisas...
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
        Pesquisa de Satisfação
      </h1>

      <div className="border-b border-zinc-200">
        <nav className="-mb-px flex flex-wrap gap-6">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                'cursor-pointer border-b-2 pb-2.5 text-sm transition-colors',
                tab === item.id
                  ? 'border-violet-600 font-medium text-violet-700'
                  : 'border-transparent text-zinc-500 hover:text-zinc-700'
              )}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </div>

      {tab === 'analises' && (
        <AnalisesTab
          surveys={surveys}
          surveyId={selectedSurveyId}
          period={period}
          onSurveyChange={setSelectedSurveyId}
          onPeriodChange={setPeriod}
        />
      )}

      {tab === 'minhas' && (
        <MinhasPesquisasTab
          surveys={surveys}
          onCreate={openCreate}
          onEdit={openEdit}
          onToggleActive={(id, active) => void toggleActive(id, active)}
          onDelete={(id) => void removeSurvey(id)}
          onDuplicate={(survey) => void copySurvey(survey)}
          onResults={goToResults}
        />
      )}

      {tab === 'respostas' && (
        <RespostasTab
          surveys={surveys}
          surveyId={selectedSurveyId}
          onSurveyChange={setSelectedSurveyId}
        />
      )}
    </div>
  )
}

function MinhasPesquisasTab({
  surveys,
  onCreate,
  onEdit,
  onToggleActive,
  onDelete,
  onDuplicate,
  onResults,
}: {
  surveys: Survey[]
  onCreate: () => void
  onEdit: (survey: Survey) => void
  onToggleActive: (id: string, isActive: boolean) => void
  onDelete: (id: string) => void
  onDuplicate: (survey: Survey) => void
  onResults: (id: string) => void
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <button
        type="button"
        onClick={onCreate}
        className="flex min-h-[200px] cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-violet-300 bg-white px-4 py-8 text-violet-600 transition-colors hover:border-violet-500 hover:bg-violet-50/40"
      >
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full border-2 border-violet-400">
          <Plus size={22} />
        </span>
        <span className="text-sm font-medium">Nova pesquisa</span>
      </button>

      {surveys.map((survey) => (
        <SurveyCard
          key={survey.id}
          survey={survey}
          onEdit={() => onEdit(survey)}
          onToggleActive={(isActive) => onToggleActive(survey.id, isActive)}
          onDelete={() => onDelete(survey.id)}
          onDuplicate={() => onDuplicate(survey)}
          onResults={() => onResults(survey.id)}
        />
      ))}
    </div>
  )
}

function SurveyCard({
  survey,
  onEdit,
  onToggleActive,
  onDelete,
  onDuplicate,
  onResults,
}: {
  survey: Survey
  onEdit: () => void
  onToggleActive: (isActive: boolean) => void
  onDelete: () => void
  onDuplicate: () => void
  onResults: () => void
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    function handleClick(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [menuOpen])

  return (
    <article className="flex min-h-[200px] flex-col rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <button
            type="button"
            onClick={onEdit}
            className="block w-full cursor-pointer truncate text-left text-base font-semibold text-zinc-900 hover:text-violet-700"
            title={survey.title}
          >
            {survey.title}
          </button>
          <p className="mt-1 text-xs text-zinc-400">
            {formatCreatedAt(survey.created_at)}
          </p>
        </div>

        <div ref={menuRef} className="relative shrink-0">
          <button
            type="button"
            aria-label="Mais opções"
            onClick={() => setMenuOpen((open) => !open)}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600"
          >
            <MoreVertical size={16} />
          </button>
          {menuOpen && (
            <div className="absolute top-9 right-0 z-20 w-40 overflow-hidden rounded-md border border-zinc-200 bg-white py-1 shadow-lg">
              <MenuItem
                onClick={() => {
                  setMenuOpen(false)
                  onEdit()
                }}
              >
                Editar
              </MenuItem>
              <MenuItem
                onClick={() => {
                  setMenuOpen(false)
                  onDuplicate()
                }}
              >
                Duplicar
              </MenuItem>
              <MenuItem
                danger
                onClick={() => {
                  setMenuOpen(false)
                  onDelete()
                }}
              >
                Excluir
              </MenuItem>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-lg bg-[#FFF6EC] px-3 py-2.5 text-sm text-[#252525]">
        <FileText size={15} className="shrink-0 text-[#F15924]" />
        <span className="font-medium">{survey.response_count} respostas</span>
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 pt-5">
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-zinc-600">
          <Toggle
            checked={survey.is_active}
            onChange={onToggleActive}
            ariaLabel={survey.is_active ? 'Desativar pesquisa' : 'Ativar pesquisa'}
          />
          <span className={survey.is_active ? 'font-medium text-violet-700' : ''}>
            {survey.is_active ? 'Ativa' : 'Inativa'}
          </span>
        </label>

        <button
          type="button"
          onClick={onResults}
          className="inline-flex cursor-pointer items-center gap-1 text-sm font-medium text-violet-700 hover:text-violet-800"
        >
          Resultados
          <ArrowRight size={14} />
        </button>
      </div>
    </article>
  )
}

function SurveyEditor({
  mode,
  draft,
  saving,
  onChange,
  onBack,
  onSave,
}: {
  mode: 'create' | 'edit'
  draft: Survey
  saving: boolean
  onChange: (draft: Survey) => void
  onBack: () => void
  onSave: () => void
}) {
  const setQuestions = (
    updater: SurveyQuestion[] | ((prev: SurveyQuestion[]) => SurveyQuestion[])
  ) => {
    onChange({
      ...draft,
      questions:
        typeof updater === 'function' ? updater(draft.questions) : updater,
    })
  }

  const drag = useDragReorder(setQuestions, { enabled: true, axis: 'y' })

  function updateQuestion(id: string, patch: Partial<SurveyQuestion>) {
    setQuestions((prev) =>
      prev.map((question) =>
        question.id === id ? { ...question, ...patch } : question
      )
    )
  }

  function changeType(id: string, type: QuestionType) {
    setQuestions((prev) =>
      prev.map((question) => {
        if (question.id !== id) return question
        const next = defaultQuestion(type)
        return {
          ...next,
          id: question.id,
          title: question.title || next.title,
          required: question.required,
        }
      })
    )
  }

  function addQuestion() {
    setQuestions((prev) => [...prev, defaultQuestion('open')])
  }

  function duplicateQuestion(id: string) {
    setQuestions((prev) => {
      const index = prev.findIndex((question) => question.id === id)
      if (index === -1) return prev
      const source = prev[index]!
      const copy: SurveyQuestion = {
        ...source,
        id: newId(),
        options: [...source.options],
      }
      const next = prev.slice()
      next.splice(index + 1, 0, copy)
      return next
    })
  }

  function removeQuestion(id: string) {
    setQuestions((prev) => {
      if (prev.length <= 1) {
        toast.error('A pesquisa precisa ter ao menos uma pergunta.')
        return prev
      }
      return prev.filter((question) => question.id !== id)
    })
  }

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="cursor-pointer text-sm text-zinc-500 hover:text-violet-700"
      >
        &lt; Minhas pesquisas /{' '}
        <span className="text-zinc-800">
          {mode === 'create' ? 'Nova pesquisa' : 'Editar pesquisa'}
        </span>
      </button>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          {mode === 'create' ? 'Nova pesquisa' : 'Editar pesquisa'}
        </h1>
        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-md bg-violet-600 px-4 text-sm font-medium text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Plus size={16} />
          {saving
            ? 'Salvando…'
            : mode === 'create'
              ? 'Criar pesquisa'
              : 'Salvar pesquisa'}
        </button>
      </div>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium text-zinc-700">Título da pesquisa</span>
        <Input
          value={draft.title}
          onChange={(event) => onChange({ ...draft, title: event.target.value })}
          placeholder="Pesquisa sem título"
          className="h-11 border-zinc-300 text-base"
        />
      </label>

      <div className="space-y-4">
        {draft.questions.map((question, index) => (
          <QuestionEditorCard
            key={question.id}
            question={question}
            index={index}
            drag={drag}
            onChange={(patch) => updateQuestion(question.id, patch)}
            onChangeType={(type) => changeType(question.id, type)}
            onDuplicate={() => duplicateQuestion(question.id)}
            onRemove={() => removeQuestion(question.id)}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={addQuestion}
        className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-violet-300 text-sm font-medium text-violet-700 transition-colors hover:border-violet-500 hover:bg-violet-50/50"
      >
        <Plus size={16} />
        Adicionar nova pergunta
      </button>
    </div>
  )
}

function QuestionEditorCard({
  question,
  index,
  drag,
  onChange,
  onChangeType,
  onDuplicate,
  onRemove,
}: {
  question: SurveyQuestion
  index: number
  drag: ReturnType<typeof useDragReorder<SurveyQuestion>>
  onChange: (patch: Partial<SurveyQuestion>) => void
  onChangeType: (type: QuestionType) => void
  onDuplicate: () => void
  onRemove: () => void
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    function handleClick(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [menuOpen])

  return (
    <div
      {...drag.itemProps(question.id)}
      className={cn(
        'rounded-xl border border-zinc-200 bg-white p-4 shadow-sm',
        drag.isDragging(question.id) && 'opacity-50'
      )}
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(240px,320px)]">
        <div className="space-y-4">
          <div className="flex items-start gap-2">
            <button
              type="button"
              aria-label={`Reordenar pergunta ${index + 1}`}
              className="mt-2 inline-flex cursor-grab touch-none text-zinc-400 active:cursor-grabbing"
              {...drag.handleProps(question.id)}
            >
              <GripVertical size={16} />
            </button>

            <div className="min-w-0 flex-1 space-y-3">
              <label className="grid gap-1.5 sm:grid-cols-[140px_minmax(0,1fr)] sm:items-center">
                <span className="text-sm font-semibold text-zinc-800">
                  Tipo da questão:
                </span>
                <select
                  value={question.type}
                  onChange={(event) =>
                    onChangeType(event.target.value as QuestionType)
                  }
                  className="h-10 w-full cursor-pointer rounded-md border border-violet-300 bg-white px-3 text-sm text-zinc-800 outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-400"
                >
                  {QUESTION_TYPES.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="grid gap-1.5 sm:grid-cols-[140px_minmax(0,1fr)] sm:items-center">
                <span className="text-sm font-semibold text-zinc-800">
                  Título da questão:
                </span>
                <Input
                  value={question.title}
                  onChange={(event) => onChange({ title: event.target.value })}
                  className="h-10 border-zinc-300"
                />
              </label>

              {question.type === 'multiple_choice' && (
                <MultipleChoiceOptions
                  options={question.options}
                  onChange={(options) => onChange({ options })}
                />
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-zinc-100 pt-3 pl-6">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-zinc-700">
              <span>Obrigatória</span>
              <Toggle
                checked={question.required}
                onChange={(required) => onChange({ required })}
                ariaLabel="Marcar pergunta como obrigatória"
              />
            </label>

            <div ref={menuRef} className="relative">
              <button
                type="button"
                aria-label="Opções da pergunta"
                onClick={() => setMenuOpen((open) => !open)}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-zinc-200 text-zinc-500 hover:bg-zinc-50"
              >
                <MoreVertical size={15} />
              </button>
              {menuOpen && (
                <div className="absolute right-0 bottom-9 z-20 w-40 overflow-hidden rounded-md border border-zinc-200 bg-white py-1 shadow-lg">
                  <MenuItem
                    onClick={() => {
                      setMenuOpen(false)
                      onDuplicate()
                    }}
                  >
                    <Copy size={13} /> Duplicar
                  </MenuItem>
                  <MenuItem
                    danger
                    onClick={() => {
                      setMenuOpen(false)
                      onRemove()
                    }}
                  >
                    <Trash2 size={13} /> Excluir
                  </MenuItem>
                </div>
              )}
            </div>
          </div>
        </div>

        <CustomerPreview question={question} />
      </div>
    </div>
  )
}

function MultipleChoiceOptions({
  options,
  onChange,
}: {
  options: string[]
  onChange: (options: string[]) => void
}) {
  return (
    <div className="space-y-2 sm:pl-[140px]">
      <p className="text-xs font-medium tracking-wide text-zinc-500 uppercase">
        Opções
      </p>
      {options.map((option, index) => (
        <div key={index} className="flex items-center gap-2">
          <Input
            value={option}
            onChange={(event) => {
              const next = options.slice()
              next[index] = event.target.value
              onChange(next)
            }}
            className="h-9 border-zinc-300"
          />
          <button
            type="button"
            aria-label="Remover opção"
            onClick={() => onChange(options.filter((_, i) => i !== index))}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-red-600"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...options, `Opção ${options.length + 1}`])}
        className="cursor-pointer text-sm font-medium text-violet-700 hover:text-violet-800"
      >
        + Adicionar opção
      </button>
    </div>
  )
}

function CustomerPreview({ question }: { question: SurveyQuestion }) {
  return (
    <div className="rounded-lg border border-[#FFD0B0] bg-[#FFF6EC] p-3">
      <div className="mb-3 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#252525] uppercase">
        <Eye size={13} />
        Visualização do cliente
      </div>

      <p className="text-sm font-medium text-zinc-800">
        {question.title || 'Pergunta sem título'}
        {question.required && <span className="text-red-500"> *</span>}
      </p>

      <div className="mt-3">
        {question.type === 'open' && (
          <div className="min-h-[72px] rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-400">
            Digite aqui
          </div>
        )}

        {question.type === 'customer_data' && (
          <div className="space-y-2">
            <div className="h-9 rounded-md border border-zinc-200 bg-white px-3 text-sm leading-9 text-zinc-400">
              Nome
            </div>
            <div className="h-9 rounded-md border border-zinc-200 bg-white px-3 text-sm leading-9 text-zinc-400">
              E-mail ou WhatsApp
            </div>
          </div>
        )}

        {question.type === 'metrics' && (
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map((value) => (
              <span
                key={value}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-zinc-200 bg-white text-sm text-zinc-500"
              >
                {value}
              </span>
            ))}
          </div>
        )}

        {question.type === 'nps' && (
          <div className="flex flex-wrap gap-1">
            {Array.from({ length: 11 }, (_, value) => (
              <span
                key={value}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 bg-white text-xs text-zinc-600"
              >
                {value}
              </span>
            ))}
          </div>
        )}

        {question.type === 'multiple_choice' && (
          <div className="space-y-1.5">
            {(question.options.length > 0
              ? question.options
              : ['Opção']
            ).map((option, index) => (
              <div
                key={`${option}-${index}`}
                className="flex items-center gap-2 rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700"
              >
                <span className="h-3.5 w-3.5 rounded-full border border-zinc-300" />
                {option || `Opção ${index + 1}`}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function Toggle({
  checked,
  onChange,
  ariaLabel,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  ariaLabel: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors',
        checked ? 'bg-violet-600' : 'bg-zinc-300'
      )}
    >
      {checked && (
        <Check
          size={11}
          className="absolute left-1.5 text-white"
          strokeWidth={3}
        />
      )}
      <span
        className={cn(
          'inline-block h-5 w-5 rounded-full bg-white shadow transition-transform',
          checked ? 'translate-x-[22px]' : 'translate-x-0.5'
        )}
      />
    </button>
  )
}

function MenuItem({
  children,
  onClick,
  danger,
}: {
  children: ReactNode
  onClick: () => void
  danger?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm hover:bg-zinc-50',
        danger ? 'text-red-600 hover:bg-red-50' : 'text-zinc-700'
      )}
    >
      {children}
    </button>
  )
}

function AnalisesTab({
  surveys,
  surveyId,
  period,
  onSurveyChange,
  onPeriodChange,
}: {
  surveys: Survey[]
  surveyId: string
  period: SurveyPeriod
  onSurveyChange: (id: string) => void
  onPeriodChange: (id: SurveyPeriod) => void
}) {
  const initialRange = useMemo(() => defaultDateRange(), [])
  const [customFrom, setCustomFrom] = useState(initialRange.from)
  const [customTo, setCustomTo] = useState(initialRange.to)
  const [customPickerKey, setCustomPickerKey] = useState(0)
  const [analytics, setAnalytics] = useState<SurveyAnalytics | null>(null)
  const [loading, setLoading] = useState(false)
  const selected = surveys.find((survey) => survey.id === surveyId)

  useEffect(() => {
    if (!surveyId) {
      setAnalytics(null)
      return
    }

    let active = true
    setLoading(true)
    getSurveyAnalytics(surveyId, {
      period,
      ...(period === 'custom'
        ? {
            from: customFrom.toISOString(),
            to: customTo.toISOString(),
          }
        : {}),
    })
      .then((data) => {
        if (active) setAnalytics(data)
      })
      .catch((error) => {
        if (!active) return
        toast.error(getApiErrorMessage(error, 'Não foi possível carregar as análises.'))
        setAnalytics(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [surveyId, period, customFrom, customTo])

  const nps = analytics?.nps

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <label className="block min-w-0 max-w-md flex-1">
          <span className="mb-1.5 block text-sm text-zinc-600">
            Escolha uma pesquisa para visualizar
          </span>
          <select
            value={surveyId}
            onChange={(event) => onSurveyChange(event.target.value)}
            className="h-10 w-full cursor-pointer rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-800 outline-none focus:border-violet-400 focus:ring-1 focus:ring-violet-400"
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
          {PERIODS.map((item) => {
            if (item.id === 'custom') {
              if (period === 'custom') {
                return (
                  <DateRangePicker
                    key={customPickerKey}
                    from={customFrom}
                    to={customTo}
                    defaultOpen
                    buttonClassName="h-9"
                    onChange={(range) => {
                      setCustomFrom(range.from)
                      setCustomTo(range.to)
                    }}
                  />
                )
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onPeriodChange('custom')
                    setCustomPickerKey((value) => value + 1)
                  }}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-violet-300 bg-white px-3 text-sm font-medium text-violet-700 transition-colors hover:bg-violet-50"
                >
                  <CalendarDays size={14} />
                  {item.label}
                </button>
              )
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onPeriodChange(item.id)}
                className={cn(
                  'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border px-3 text-sm font-medium transition-colors',
                  period === item.id
                    ? 'border-violet-600 bg-violet-600 text-white'
                    : 'border-violet-300 bg-white text-violet-700 hover:bg-violet-50'
                )}
              >
                {item.label}
              </button>
            )
          })}

          <div className="inline-flex h-9 items-center rounded-md border border-zinc-200 bg-zinc-100 px-3 text-sm font-medium text-zinc-700">
            {analytics?.total_responses ?? selected?.response_count ?? 0} respostas
          </div>
        </div>
      </div>

      {!surveyId ? (
        <EmptyTab
          title="Nenhuma pesquisa"
          description="Crie uma pesquisa em Minhas Pesquisas para ver as análises."
        />
      ) : loading ? (
        <div className="rounded-lg border border-zinc-200 bg-white px-6 py-16 text-center text-sm text-zinc-500">
          Carregando análises...
        </div>
      ) : !analytics ||
        (!nps &&
          !analytics.metrics &&
          analytics.choices.length === 0 &&
          analytics.recent_feedback.length === 0) ? (
        <EmptyTab
          title="Sem dados para analisar"
          description="Adicione perguntas NPS, métricas, múltipla escolha ou abertas e aguarde respostas."
        />
      ) : (
        <div className="space-y-4">
          {nps ? (
            <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-base font-semibold text-zinc-800">
                  NPS (Net Promoter Score)
                </h2>
                <p className="text-xs text-zinc-400">Escala de −100 a 100</p>
              </div>

              {nps.responses === 0 ? (
                <p className="mt-8 text-center text-sm text-zinc-500">
                  Ainda não há respostas NPS neste período.
                </p>
              ) : (
                <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-stretch">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                    <div className="flex shrink-0 flex-col items-center gap-1.5 sm:items-start">
                      <div
                        className={cn(
                          'flex h-24 w-24 flex-col items-center justify-center rounded-xl text-white shadow-sm',
                          (nps.score ?? 0) < 0
                            ? 'bg-[#A83228]'
                            : (nps.score ?? 0) < 50
                              ? 'bg-[#FF8A3C]'
                              : 'bg-[#F15924]'
                        )}
                      >
                        <Smile size={20} className="mb-1 opacity-90" />
                        <span className="text-4xl font-bold leading-none">
                          {nps.score ?? '—'}
                        </span>
                      </div>
                      <p className="text-sm text-zinc-500">
                        {nps.responses} respostas
                      </p>
                    </div>

                    <div className="min-w-0 flex-1 space-y-3.5">
                      <NpsBar
                        label="Detratores"
                        detail={`${nps.detractors.pct}% · ${nps.detractors.count}`}
                        pct={nps.detractors.pct}
                        color="bg-[#A83228]"
                      />
                      <NpsBar
                        label="Neutros"
                        detail={`${nps.neutrals.pct}% · ${nps.neutrals.count}`}
                        pct={nps.neutrals.pct}
                        color="bg-[#FF8A3C]"
                      />
                      <NpsBar
                        label="Promotores"
                        detail={`${nps.promoters.pct}% · ${nps.promoters.count}`}
                        pct={nps.promoters.pct}
                        color="bg-[#F15924]"
                      />
                    </div>
                  </div>

                  <div className="flex min-h-0 flex-col rounded-lg border border-zinc-100 bg-zinc-50/80 p-3">
                    <p className="mb-2 text-xs font-medium tracking-wide text-zinc-500 uppercase">
                      Evolução no período
                    </p>
                    {nps.trend.length === 0 ? (
                      <p className="flex flex-1 items-center justify-center text-sm text-zinc-400">
                        Sem pontos no período
                      </p>
                    ) : (
                      <NpsTrend points={nps.trend} />
                    )}
                  </div>
                </div>
              )}
            </section>
          ) : null}

          {analytics.metrics ? (
            <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-base font-semibold text-zinc-800">
                  Métricas · {analytics.metrics.title}
                </h2>
                <p className="text-xs text-zinc-400">
                  Média {analytics.metrics.average ?? '—'} ·{' '}
                  {analytics.metrics.responses} respostas
                </p>
              </div>
              <div className="mt-4 space-y-3">
                {analytics.metrics.distribution.map((item) => (
                  <NpsBar
                    key={item.value}
                    label={`${item.value} estrela${item.value === 1 ? '' : 's'}`}
                    detail={`${item.pct}% · ${item.count}`}
                    pct={item.pct}
                    color="bg-violet-500"
                  />
                ))}
              </div>
            </section>
          ) : null}

          {analytics.choices.map((choice) => (
            <section
              key={choice.question_id}
              className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-base font-semibold text-zinc-800">
                  {choice.title}
                </h2>
                <p className="text-xs text-zinc-400">
                  {choice.responses} respostas
                </p>
              </div>
              <div className="mt-4 space-y-3">
                {choice.options.map((option) => (
                  <NpsBar
                    key={option.label}
                    label={option.label}
                    detail={`${option.pct}% · ${option.count}`}
                    pct={option.pct}
                    color="bg-indigo-500"
                  />
                ))}
              </div>
            </section>
          ))}

          {analytics.recent_feedback.length > 0 ? (
            <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
              <h2 className="text-base font-semibold text-zinc-800">
                Feedbacks recentes
              </h2>
              <ul className="mt-4 divide-y divide-zinc-100">
                {analytics.recent_feedback.map((item) => (
                  <li key={`${item.response_id}-${item.created_at}`} className="py-3">
                    <p className="text-sm text-zinc-800">{item.text}</p>
                    <p className="mt-1 text-xs text-zinc-400">
                      {item.customer_name || 'Anônimo'} ·{' '}
                      {new Date(item.created_at).toLocaleString('pt-BR', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: false,
                      })}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      )}
    </div>
  )
}

function NpsBar({
  label,
  detail,
  pct,
  color,
}: {
  label: string
  detail: string
  pct: number
  color: string
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium text-zinc-700">{label}</span>
        <span className="tabular-nums text-zinc-500">{detail}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-zinc-100">
        <div
          className={cn('h-full rounded-full transition-all', color)}
          style={{ width: `${Math.max(pct, pct > 0 ? 2 : 0)}%` }}
        />
      </div>
    </div>
  )
}

function pickLabelIndexes(total: number, maxLabels = 5): Set<number> {
  if (total <= maxLabels) {
    return new Set(Array.from({ length: total }, (_, index) => index))
  }

  const indexes = new Set<number>([0, total - 1])
  const inner = maxLabels - 2
  for (let step = 1; step <= inner; step += 1) {
    indexes.add(Math.round((step / (inner + 1)) * (total - 1)))
  }
  return indexes
}

function NpsTrend({
  points,
}: {
  points: Array<{ date: string; value: number }>
}) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)

  const chart = useMemo(() => {
    const width = 420
    const height = 168
    const padL = 36
    const padR = 14
    const padT = 18
    const padB = 32
    const min = -100
    const max = 100
    const span = max - min
    const labelIndexes = pickLabelIndexes(points.length, 5)

    const coords = points.map((point, index) => {
      const x =
        padL +
        (points.length === 1
          ? (width - padL - padR) / 2
          : (index / (points.length - 1)) * (width - padL - padR))
      const y = padT + ((max - point.value) / span) * (height - padT - padB)
      return {
        x,
        y,
        date: point.date,
        value: point.value,
        showLabel: labelIndexes.has(index),
      }
    })

    const line = coords
      .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
      .join(' ')

    const area =
      coords.length > 0
        ? `${line} L ${coords[coords.length - 1]!.x} ${height - padB} L ${coords[0]!.x} ${height - padB} Z`
        : ''

    const gridYs = [100, 50, 0, -50, -100].map((value) => ({
      value,
      y: padT + ((max - value) / span) * (height - padT - padB),
    }))

    return { width, height, padB, coords, line, area, gridYs }
  }, [points])

  const hovered = hoverIndex !== null ? chart.coords[hoverIndex] : null
  const rangeLabel =
    points.length > 1
      ? `${points[0]!.date} — ${points[points.length - 1]!.date}`
      : (points[0]?.date ?? '')

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${chart.width} ${chart.height}`}
        className="h-[168px] w-full"
        role="img"
        aria-label="Evolução do NPS no período"
        onMouseLeave={() => setHoverIndex(null)}
      >
        {chart.gridYs.map((row) => (
          <g key={row.value}>
            <line
              x1={36}
              x2={chart.width - 12}
              y1={row.y}
              y2={row.y}
              stroke="#e4e4e7"
              strokeWidth="1"
              strokeDasharray={row.value === 0 ? '0' : '3 3'}
            />
            <text
              x={30}
              y={row.y + 3}
              textAnchor="end"
              className="fill-zinc-400 text-[9px]"
            >
              {row.value}
            </text>
          </g>
        ))}

        <path d={chart.area} fill="#F15924" fillOpacity="0.12" />
        <path
          d={chart.line}
          fill="none"
          stroke="#F15924"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {chart.coords.map((point, index) => (
          <g key={`${point.date}-${index}`}>
            <circle
              cx={point.x}
              cy={point.y}
              r={hoverIndex === index ? 5.5 : 4}
              fill="#F15924"
              className="cursor-pointer"
              onMouseEnter={() => setHoverIndex(index)}
            />
            <circle
              cx={point.x}
              cy={point.y}
              r={hoverIndex === index ? 2.5 : 1.75}
              fill="white"
              className="pointer-events-none"
            />
            {/* Larger hit area for easier hover */}
            <circle
              cx={point.x}
              cy={point.y}
              r="10"
              fill="transparent"
              className="cursor-pointer"
              onMouseEnter={() => setHoverIndex(index)}
            />
            {point.showLabel && (
              <text
                x={point.x}
                y={chart.height - 10}
                textAnchor="middle"
                className="fill-zinc-500 text-[10px]"
              >
                {point.date}
              </text>
            )}
          </g>
        ))}

        {hovered && (
          <g className="pointer-events-none">
            <line
              x1={hovered.x}
              x2={hovered.x}
              y1={18}
              y2={chart.height - chart.padB}
              stroke="#FFC757"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <rect
              x={Math.min(Math.max(hovered.x - 34, 40), chart.width - 78)}
              y={Math.max(hovered.y - 34, 4)}
              width="68"
              height="28"
              rx="6"
              fill="#252525"
            />
            <text
              x={Math.min(Math.max(hovered.x, 74), chart.width - 44)}
              y={Math.max(hovered.y - 16, 22)}
              textAnchor="middle"
              className="fill-white text-[10px] font-medium"
            >
              {hovered.date} · {hovered.value}
            </text>
          </g>
        )}
      </svg>

      {points.length > 5 && (
        <p className="mt-1 text-center text-[11px] text-zinc-400">
          {rangeLabel} · {points.length} dias · passe o mouse nos pontos
        </p>
      )}
    </div>
  )
}

function EmptyTab({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="flex min-h-[280px] flex-col items-center justify-center rounded-lg border border-zinc-200 bg-white px-6 py-16 text-center">
      <p className="text-base font-medium text-zinc-800">{title}</p>
      <p className="mt-1 text-sm text-zinc-500">{description}</p>
    </div>
  )
}
