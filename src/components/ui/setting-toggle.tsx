import { Check, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export function SettingToggle({
  checked,
  onChange,
  disabled,
}: {
  checked: boolean
  onChange: (value: boolean) => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors',
        checked ? 'bg-indigo-600' : 'bg-zinc-300',
        disabled && 'cursor-not-allowed opacity-50'
      )}
    >
      <span
        className={cn(
          'inline-flex h-5 w-5 items-center justify-center rounded-full bg-white shadow transition-transform',
          checked ? 'translate-x-6' : 'translate-x-1'
        )}
      >
        {checked ? (
          <Check size={12} className="text-indigo-600" />
        ) : (
          <X size={12} className="text-zinc-400" />
        )}
      </span>
    </button>
  )
}
