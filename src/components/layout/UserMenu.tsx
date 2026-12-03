import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Store,
  Users,
  CircleDollarSign,
  Save,
  LogOut,
  User as UserIcon,
} from 'lucide-react'
import { useSalonEditOptional } from '@/contexts/SalonEditContext'

interface UserMenuProps {
  open: boolean
  name: string
  restaurantName: string
  planName: string
  onClose: () => void
  onLogout: () => void
}

const MENU_ITEMS = [
  { icon: Store, label: 'Detalhes da loja', to: '/dashboard/loja/sobre' },
  { icon: Users, label: 'Equipe', to: '/dashboard/loja/equipe' },
  { icon: CircleDollarSign, label: 'Detalhes do plano', to: '/dashboard/loja/planos' },
  { icon: Save, label: 'Histórico de alterações', to: '/dashboard/loja/historico' },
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
  const navigate = useNavigate()
  const salonEdit = useSalonEditOptional()

  function go(to: string) {
    onClose()
    if (salonEdit?.dirty) {
      salonEdit.requestNavigation(to)
      return
    }
    navigate(to)
  }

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
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50">
          <UserIcon size={24} className="text-indigo-500" />
        </div>
        <p className="mt-2 text-base font-semibold text-zinc-800">{name}</p>
        <button
          type="button"
          onClick={() => go('/dashboard/perfil')}
          className="cursor-pointer text-sm text-indigo-600 underline transition-colors hover:text-indigo-700"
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
        {MENU_ITEMS.map(({ icon: Icon, label, to }) => (
          <button
            key={label}
            type="button"
            role="menuitem"
            onClick={() => go(to)}
            className="group flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left text-sm text-zinc-700 transition-colors hover:bg-indigo-50 hover:text-indigo-600"
          >
            <Icon size={18} className="shrink-0 text-zinc-500 group-hover:text-indigo-500" />
            {label}
          </button>
        ))}
      </div>

      {/* Rodapé */}
      <div className="py-1">
        <button
          type="button"
          role="menuitem"
          className="w-full px-4 py-2.5 text-left text-sm text-zinc-700 transition-colors hover:bg-indigo-50 hover:text-indigo-600"
        >
          Suporte
        </button>
        <button
          type="button"
          role="menuitem"
          className="w-full px-4 py-2.5 text-left text-sm text-zinc-700 transition-colors hover:bg-indigo-50 hover:text-indigo-600"
        >
          Termos de uso e serviço
        </button>
        <button
          type="button"
          role="menuitem"
          onClick={onLogout}
          className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-indigo-600 transition-colors hover:bg-indigo-50"
        >
          <LogOut size={18} className="shrink-0" />
          Sair
        </button>
      </div>
    </div>
  )
}
