import { useState } from 'react'
import { ChevronDown, MessagesSquare, Printer, Settings2 } from 'lucide-react'

export default function ChamarGarcom() {
  const [dateRange, setDateRange] = useState('01/06/2026 - 01/06/2026')

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Chamar Garçom</h1>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-700 shadow-sm transition-colors hover:bg-zinc-50"
          >
            <Printer size={14} className="text-zinc-500" />
            Locais de Impressão
          </button>

          <button
            type="button"
            className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-700 shadow-sm transition-colors hover:bg-zinc-50"
          >
            <Settings2 size={14} className="text-zinc-500" />
            Critérios do Chamar Garçom
          </button>

          <div className="relative">
            <input
              type="text"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="h-9 w-[210px] cursor-pointer rounded-md border border-zinc-200 bg-white px-3 pr-8 text-sm text-zinc-700 shadow-sm outline-none focus-visible:ring-1 focus-visible:ring-ring"
              aria-label="Período"
            />
            <ChevronDown
              size={14}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400"
            />
          </div>
        </div>
      </div>

      <div className="flex min-h-[360px] flex-col items-center justify-center rounded-lg border border-zinc-200 bg-white px-6 py-16">
        <MessagesSquare size={56} strokeWidth={1.25} className="text-zinc-300" />
        <p className="mt-4 text-sm text-zinc-400">Sem chamados de garçom para o filtro</p>
      </div>
    </div>
  )
}
