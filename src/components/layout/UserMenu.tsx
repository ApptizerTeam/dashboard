import { useEffect, useRef } from 'react'
import {
  Store,
  Users,
  CircleDollarSign,
  Save,
  Ticket,
  ArrowUpRight,
  LogOut,
  User as UserIcon,
} from 'lucide-react'

interface UserMenuProps {
  open: boolean
  name: string
  restaurantName: string
  planName: string
  onClose: () => void
  onLogout: () => void
}

const MENU_ITEMS = [
  { icon: Store, label: 'Detalhes da loja' },
  { icon: Users, label: 'Equipe' },
  { icon: CircleDollarSign, label: 'Detalhes do plano' },
  { icon: Save, label: 'Histórico de alterações' },
  { icon: Ticket, label: 'Programa de indicação' },
]

export function UserMenu({
  open,
  name,
  restaurantName,
  planName,
  onClose,
  onLogout,
}: UserMenuProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    function handlePointerDown(event: MouseEvent) {
      if (!ref.current?.contains(event.target as Node)) onClose()
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      ref={ref}
      role="menu"
      className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-lg"
    >
      {/* Perfil */}
      <div className="border-b border-zinc-100 px-4 py-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-200">
          <UserIcon size={24} className="text-zinc-400" />
        </div>
        <p className="mt-2 text-base font-semibold text-zinc-800">{name}</p>
        <button
          type="button"
          className="text-sm text-blue-600 underline transition-colors hover:text-blue-700"
        >
          Editar perfil
        </button>
      </div>

      {/* Restaurante */}
      <div className="border-b border-zinc-100 px-4 py-3">
        <p className="text-base font-semibold text-zinc-800">{restaurantName}</p>
        <p className="text-sm text-zinc-600">
          Plano <span className="font-medium">{planName}</span>
        </p>
      </div>

      {/* Ações */}
      <div className="border-b border-zinc-100 py-1">
        {MENU_ITEMS.map(({ icon: Icon, label }) => (
          <button
            key={label}
            type="button"
            role="menuitem"
            className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-zinc-700 transition-colors hover:bg-zinc-50"
          >
            <Icon size={18} className="shrink-0 text-zinc-500" />
            {label}
          </button>
        ))}

        <div className="px-3 py-2">
          <button
            type="button"
            className="flex w-full items-center justify-center gap-2 rounded-md bg-orange-600 px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-700"
          >
            Indique &amp; Ganhe
            <ArrowUpRight size={16} />
          </button>
        </div>
      </div>

      {/* Rodapé */}
      <div className="py-1">
        <button
          type="button"
          role="menuitem"
          className="w-full px-4 py-2.5 text-left text-sm text-zinc-700 transition-colors hover:bg-zinc-50"
        >
          Suporte
        </button>
        <button
          type="button"
          role="menuitem"
          className="w-full px-4 py-2.5 text-left text-sm text-zinc-700 transition-colors hover:bg-zinc-50"
        >
          Termos de uso e serviço
        </button>
        <button
          type="button"
          role="menuitem"
          onClick={onLogout}
          className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-red-600 transition-colors hover:bg-red-50"
        >
          <LogOut size={18} className="shrink-0" />
          Sair
        </button>
      </div>
    </div>
  )
}
