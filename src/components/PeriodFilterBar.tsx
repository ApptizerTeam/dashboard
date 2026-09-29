import { CalendarDays } from 'lucide-react'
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
}: PeriodFilterBarProps<T>) {
  const presetPeriods = periods.filter((item) => !item.custom)
  const customPeriod = periods.find((item) => item.custom)

  if (value === customPeriod?.id && customFrom && customTo && onCustomRangeChange) {
    return (
      <DateRangePicker
        key={customPickerKey}
        from={customFrom}
        to={customTo}
        defaultOpen
        buttonClassName="h-9"
        onChange={onCustomRangeChange}
      />
    )
  }

  return (
    <div
      role="group"
      aria-label="Período"
      className="inline-flex flex-wrap overflow-hidden rounded-lg border border-violet-200 bg-zinc-50/80"
    >
      {presetPeriods.map((item, index) => {
        const active = value === item.id
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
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
          type="button"
          onClick={() => {
            onCustomOpen?.()
            onChange(customPeriod.id)
          }}
          className={cn(
            'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-r-lg border-violet-200 px-3.5 text-sm font-medium transition-colors',
            value === customPeriod.id
              ? 'bg-violet-600 text-white'
              : 'bg-white text-violet-700 hover:bg-violet-50'
          )}
        >
          <CalendarDays size={14} />
          {customPeriod.label}
        </button>
      )}
    </div>
  )
}
