import { useRef, useState } from 'react'
import { CalendarDays, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { DateRangePicker } from '@/components/DateRangePicker'

export interface PeriodOption<T extends string> {
  id: T
  label: string
  custom?: boolean
}

interface PeriodFilterBarProps<T extends string> {
  periods: Array<PeriodOption<T>>
  value: T
  onChange: (value: T) => void
  customFrom?: Date
  customTo?: Date
  customPickerKey?: number
  onCustomRangeChange?: (range: { from: Date; to: Date }) => void
  onCustomOpen?: () => void
  /** Volta do período personalizado para o preset padrão. */
  onClear?: () => void
}

export function PeriodFilterBar<T extends string>({
  periods,
  value,
  onChange,
  customFrom,
  customTo,
  customPickerKey,
  onCustomRangeChange,
  onCustomOpen,
  onClear,
}: PeriodFilterBarProps<T>) {
  const presetPeriods = periods.filter((item) => !item.custom)
  const customPeriod = periods.find((item) => item.custom)
  const defaultPreset = presetPeriods[0]
  const [pickingCustom, setPickingCustom] = useState(false)
  const personalizeRef = useRef<HTMLButtonElement>(null)

  const isCustom = Boolean(customPeriod && value === customPeriod.id)

  function clearCustom() {
    setPickingCustom(false)
    if (onClear) {
      onClear()
      return
    }
    if (defaultPreset) onChange(defaultPreset.id)
  }

  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <div
        role="group"
        aria-label="Período"
        className="inline-flex flex-wrap overflow-hidden rounded-lg border border-violet-200 bg-zinc-50/80"
      >
        {presetPeriods.map((item, index) => {
          const active = value === item.id && !pickingCustom
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setPickingCustom(false)
                onChange(item.id)
              }}
              className={cn(
                'inline-flex h-9 cursor-pointer items-center border-r border-violet-200 px-3.5 text-sm font-medium transition-colors last:border-r-0',
                index === 0 && 'rounded-l-lg',
                !customPeriod && index === presetPeriods.length - 1 && 'rounded-r-lg',
                active
                  ? 'bg-violet-600 text-white'
                  : 'bg-white text-violet-700 hover:bg-violet-50'
              )}
            >
              {item.label}
            </button>
          )
        })}

        {customPeriod && (
          <button
            ref={personalizeRef}
            type="button"
            onClick={() => {
              onCustomOpen?.()
              setPickingCustom(true)
            }}
            className={cn(
              'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-r-lg border-violet-200 px-3.5 text-sm font-medium transition-colors',
              isCustom || pickingCustom
                ? 'bg-violet-600 text-white'
                : 'bg-white text-violet-700 hover:bg-violet-50'
            )}
          >
            <CalendarDays size={14} />
            {customPeriod.label}
          </button>
        )}
      </div>

      {isCustom && customFrom && customTo && onCustomRangeChange && customPeriod && (
        <>
          <DateRangePicker
            key={`edit-${customPickerKey}`}
            from={customFrom}
            to={customTo}
            buttonClassName="h-9"
            onChange={(range) => {
              onCustomRangeChange(range)
              onChange(customPeriod.id)
            }}
          />
          <button
            type="button"
            onClick={clearCustom}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-sm font-medium text-zinc-600 hover:bg-zinc-50"
          >
            <X size={14} />
            Limpar
          </button>
        </>
      )}

      {pickingCustom &&
        !isCustom &&
        customPeriod &&
        customFrom &&
        customTo &&
        onCustomRangeChange && (
          <DateRangePicker
            key={`new-${customPickerKey}`}
            from={customFrom}
            to={customTo}
            defaultOpen
            startEmpty
            hideTrigger
            anchorRef={personalizeRef}
            onClose={() => setPickingCustom(false)}
            onChange={(range) => {
              onCustomRangeChange(range)
              onChange(customPeriod.id)
              setPickingCustom(false)
            }}
          />
        )}
    </div>
  )
}
