import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const MONTHS_PT = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
]

const WEEKDAYS_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

function startOfDay(date: Date) {
  const next = new Date(date)
  next.setHours(0, 0, 0, 0)
  return next
}

function endOfDay(date: Date) {
  const next = new Date(date)
  next.setHours(23, 59, 59, 999)
  return next
}

function formatDateBr(date: Date) {
  return date.toLocaleDateString('pt-BR')
}

function sameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

export function defaultDateRange(days = 30) {
  const to = endOfDay(new Date())
  const from = startOfDay(new Date())
  from.setDate(from.getDate() - days)
  return { from, to }
}

export function DateRangePicker({
  from,
  to,
  onChange,
  defaultOpen = false,
  buttonClassName,
  /** Abre sem intervalo pré-selecionado (não reusa filtro antigo). */
  startEmpty = false,
  /** Só o calendário — sem botão extra de período. */
  hideTrigger = false,
  /** Âncora para posicionar o painel (ex.: botão Personalizar). */
  anchorRef,
  onClose,
}: {
  from: Date
  to: Date
  onChange: (range: { from: Date; to: Date }) => void
  defaultOpen?: boolean
  buttonClassName?: string
  startEmpty?: boolean
  hideTrigger?: boolean
  anchorRef?: RefObject<HTMLElement | null>
  onClose?: () => void
}) {
  const [open, setOpen] = useState(defaultOpen)
  const [cursor, setCursor] = useState(() => {
    if (startEmpty) {
      const now = new Date()
      return new Date(now.getFullYear(), now.getMonth(), 1)
    }
    return new Date(from.getFullYear(), from.getMonth(), 1)
  })
  const [draftFrom, setDraftFrom] = useState<Date | null>(
    startEmpty ? null : from
  )
  const [draftTo, setDraftTo] = useState<Date | null>(startEmpty ? null : to)
  const [panelStyle, setPanelStyle] = useState<CSSProperties>({})
  const root = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  function close() {
    setOpen(false)
    onClose?.()
  }

  useEffect(() => {
    if (!open) return
    if (startEmpty) {
      setDraftFrom(null)
      setDraftTo(null)
      const now = new Date()
      setCursor(new Date(now.getFullYear(), now.getMonth(), 1))
      return
    }
    setDraftFrom(from)
    setDraftTo(to)
    setCursor(new Date(from.getFullYear(), from.getMonth(), 1))
  }, [open, from, to, startEmpty])

  useLayoutEffect(() => {
    if (!open) return

    function placePanel() {
      const anchor = anchorRef?.current ?? buttonRef.current
      if (!anchor) return
      const rect = anchor.getBoundingClientRect()
      const sideBySide = window.innerWidth >= 640
      const panelWidth = sideBySide
        ? Math.min(560, window.innerWidth - 24)
        : Math.min(300, window.innerWidth - 24)
      const left = Math.min(
        Math.max(12, rect.left),
        Math.max(12, window.innerWidth - panelWidth - 12)
      )
      const estimatedHeight = sideBySide ? 360 : 560
      const top = Math.min(
        rect.bottom + 8,
        Math.max(12, window.innerHeight - estimatedHeight - 12)
      )
      setPanelStyle({
        position: 'fixed',
        top,
        left,
        width: panelWidth,
        zIndex: 80,
      })
    }

    placePanel()
    window.addEventListener('resize', placePanel)
    window.addEventListener('scroll', placePanel, true)
    return () => {
      window.removeEventListener('resize', placePanel)
      window.removeEventListener('scroll', placePanel, true)
    }
  }, [open, anchorRef])

  useEffect(() => {
    if (!open) return
    function handleClick(event: MouseEvent) {
      const target = event.target as Node
      if (root.current?.contains(target)) return
      if (panelRef.current?.contains(target)) return
      if (anchorRef?.current?.contains(target)) return
      close()
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, anchorRef])

  function pickDay(day: Date) {
    if (!draftFrom || (draftFrom && draftTo)) {
      setDraftFrom(startOfDay(day))
      setDraftTo(null)
      return
    }
    if (day < draftFrom) {
      setDraftTo(endOfDay(draftFrom))
      setDraftFrom(startOfDay(day))
      return
    }
    setDraftTo(endOfDay(day))
  }

  function apply() {
    if (!draftFrom || !draftTo) return
    onChange({ from: draftFrom, to: draftTo })
    setOpen(false)
  }

  const monthA = cursor
  const monthB = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)

  return (
    <div ref={root} className={hideTrigger ? 'contents' : 'relative'}>
      {!hideTrigger && (
        <button
          ref={buttonRef}
          type="button"
          onClick={() => setOpen((value) => !value)}
          className={cn(
            'inline-flex h-10 cursor-pointer items-center gap-2 rounded-md bg-violet-600 px-3 text-sm font-medium text-white hover:bg-violet-700',
            buttonClassName
          )}
        >
          <CalendarDays size={14} />
          {draftFrom && draftTo
            ? `${formatDateBr(draftFrom)} - ${formatDateBr(draftTo)}`
            : `${formatDateBr(from)} - ${formatDateBr(to)}`}
        </button>
      )}

      {open &&
        createPortal(
          <div
            ref={panelRef}
            style={panelStyle}
            className="rounded-lg border border-zinc-200 bg-white p-4 shadow-xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="flex gap-1">
                <IconBtn
                  label="Ano anterior"
                  onClick={() =>
                    setCursor(
                      new Date(cursor.getFullYear() - 1, cursor.getMonth(), 1)
                    )
                  }
                >
                  <ChevronsLeft size={14} />
                </IconBtn>
                <IconBtn
                  label="Mês anterior"
                  onClick={() =>
                    setCursor(
                      new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1)
                    )
                  }
                >
                  <ChevronLeft size={14} />
                </IconBtn>
              </div>
              <div className="flex gap-1">
                <IconBtn
                  label="Próximo mês"
                  onClick={() =>
                    setCursor(
                      new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)
                    )
                  }
                >
                  <ChevronRight size={14} />
                </IconBtn>
                <IconBtn
                  label="Próximo ano"
                  onClick={() =>
                    setCursor(
                      new Date(cursor.getFullYear() + 1, cursor.getMonth(), 1)
                    )
                  }
                >
                  <ChevronsRight size={14} />
                </IconBtn>
              </div>
            </div>

            <div
              className="flex flex-col gap-4 sm:flex-row sm:gap-6"
              style={{ width: '100%' }}
            >
              <MonthGrid
                month={monthA}
                from={draftFrom}
                to={draftTo}
                onPick={pickDay}
              />
              <MonthGrid
                month={monthB}
                from={draftFrom}
                to={draftTo}
                onPick={pickDay}
              />
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={close}
                className="h-9 cursor-pointer rounded-md border border-zinc-300 px-3 text-sm text-zinc-700 hover:bg-zinc-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!draftFrom || !draftTo}
                onClick={apply}
                className="h-9 cursor-pointer rounded-md bg-violet-600 px-3 text-sm font-medium text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Aplicar
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}

function IconBtn({
  children,
  onClick,
  label,
}: {
  children: ReactNode
  onClick: () => void
  label: string
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100"
    >
      {children}
    </button>
  )
}

function MonthGrid({
  month,
  from,
  to,
  onPick,
}: {
  month: Date
  from: Date | null
  to: Date | null
  onPick: (day: Date) => void
}) {
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const first = new Date(year, monthIndex, 1)
  const startWeekday = first.getDay()
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const cells: Array<Date | null> = []

  for (let i = 0; i < startWeekday; i += 1) cells.push(null)
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(year, monthIndex, day))
  }

  return (
    <div
      style={{
        width: '100%',
        maxWidth: 248,
        flex: '1 1 248px',
        overflow: 'hidden',
      }}
    >
      <p className="mb-2 text-center text-sm font-semibold text-zinc-800">
        {year} {MONTHS_PT[monthIndex]}
      </p>
      <div
        className="mb-1 gap-1 text-center text-[11px] text-zinc-400"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
        }}
      >
        {WEEKDAYS_PT.map((day) => (
          <span key={day} className="min-w-0 truncate">
            {day}
          </span>
        ))}
      </div>
      <div
        className="gap-1"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
        }}
      >
        {cells.map((day, index) => {
          if (!day) return <span key={`empty-${index}`} className="h-8" />
          const selected =
            (from && sameDay(day, from)) || (to && sameDay(day, to))
          const inRange =
            from && to && day >= startOfDay(from) && day <= startOfDay(to)
          return (
            <button
              key={day.toISOString()}
              type="button"
              onClick={() => onPick(day)}
              className={cn(
                'inline-flex h-8 w-full min-w-0 cursor-pointer items-center justify-center rounded-md text-sm',
                inRange && !selected && 'bg-violet-50 text-violet-700',
                selected && 'border-2 border-violet-700 text-violet-800',
                !selected && 'text-zinc-700 hover:bg-zinc-100'
              )}
            >
              {day.getDate()}
            </button>
          )
        })}
      </div>
    </div>
  )
}
