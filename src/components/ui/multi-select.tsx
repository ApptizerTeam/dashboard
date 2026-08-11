import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface MultiSelectProps {
  label?: string
  options: string[]
  value: string[]
  onChange: (value: string[]) => void
  placeholder?: string
  className?: string
}

export function MultiSelect({
  label,
  options,
  value,
  onChange,
  placeholder = 'Selecione',
  className,
}: MultiSelectProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    function handlePointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  function toggle(option: string) {
    if (value.includes(option)) {
      onChange(value.filter((item) => item !== option))
    } else {
      onChange([...value, option])
    }
  }

  function remove(option: string) {
    onChange(value.filter((item) => item !== option))
  }

  return (
    <div className={cn('space-y-1.5', className)} ref={rootRef}>
      {label && <p className="text-sm font-medium text-zinc-500">{label}</p>}

      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-haspopup="listbox"
          className="flex min-h-10 w-full cursor-pointer items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2 py-1.5 pr-8 text-left shadow-sm transition-colors hover:border-zinc-300"
        >
          {value.length === 0 ? (
            <span className="px-1 text-sm text-zinc-400">{placeholder}</span>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {value.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1 rounded bg-zinc-100 px-2 py-0.5 text-sm text-zinc-700"
                >
                  {item}
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation()
                      remove(item)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        e.stopPropagation()
                        remove(item)
                      }
                    }}
                    className="cursor-pointer rounded p-0.5 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-700"
                    aria-label={`Remover ${item}`}
                  >
                    <X size={12} />
                  </span>
                </span>
              ))}
            </div>
          )}
          <ChevronDown
            size={14}
            className={cn(
              'pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 transition-transform',
              open && 'rotate-180'
            )}
          />
        </button>

        {open && (
          <ul
            role="listbox"
            aria-multiselectable
            className="absolute left-0 right-0 z-20 mt-1 max-h-56 overflow-auto rounded-md border border-zinc-200 bg-white py-1 shadow-lg"
          >
            {options.map((option) => {
              const selected = value.includes(option)
              return (
                <li key={option}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => toggle(option)}
                    className={cn(
                      'flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm transition-colors',
                      selected
                        ? 'bg-indigo-50 font-medium text-indigo-700'
                        : 'text-zinc-700 hover:bg-zinc-50'
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                        selected
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-zinc-300 bg-white'
                      )}
                    >
                      {selected && <Check size={10} strokeWidth={3} />}
                    </span>
                    {option}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
