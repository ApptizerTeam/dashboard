import { NavLink } from 'react-router-dom'
import {
  Building2,
  CreditCard,
  LayoutDashboard,
  LineChart,
  LogOut,
  Mail,
  Receipt,
  Users,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'

interface AdminSidebarProps {
  isOpen: boolean
}

export function AdminSidebar({ isOpen }: AdminSidebarProps) {
  const { logout } = useAuth()

  return (
    <aside
      className={cn(
        'relative flex h-full flex-col bg-white transition-all duration-200 ease-in-out',
        isOpen ? 'w-60' : 'w-16'
      )}
    >
      <div className="flex flex-1 flex-col overflow-x-hidden border-r">
        <div
          className={cn(
            'flex items-center border-b px-3 py-3',
            isOpen ? 'gap-2' : 'justify-center'
          )}
        >
          <img src="/brand/symbol.png" alt="" className="h-8 w-8 shrink-0 object-contain" />
          {isOpen && (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-zinc-900">
                Apptizer Admin
              </p>
              <p className="truncate text-[11px] text-zinc-500">
                Console da plataforma
              </p>
            </div>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto py-2">
          <NavItem to="/admin" icon={<LayoutDashboard size={16} />} isOpen={isOpen} end>
            Início
          </NavItem>
          <NavItem
            to="/admin/restaurantes"
            icon={<Building2 size={16} />}
            isOpen={isOpen}
          >
            Restaurantes
          </NavItem>
          <NavItem
            to="/admin/financeiro"
            icon={<LineChart size={16} />}
            isOpen={isOpen}
          >
            Financeiro
          </NavItem>
          <NavItem
            to="/admin/faturas"
            icon={<Receipt size={16} />}
            isOpen={isOpen}
          >
            Faturas
          </NavItem>
          <NavItem
            to="/admin/planos"
            icon={<CreditCard size={16} />}
            isOpen={isOpen}
          >
            Planos
          </NavItem>
          <NavItem
            to="/admin/convites"
            icon={<Mail size={16} />}
            isOpen={isOpen}
          >
            Convites
          </NavItem>
          <NavItem
            to="/admin/acessos"
            icon={<Users size={16} />}
            isOpen={isOpen}
          >
            Acessos
          </NavItem>
        </nav>

        <div className="shrink-0 border-t px-2 py-3">
          <button
            type="button"
            onClick={() => void logout()}
            title={!isOpen ? 'Sair' : undefined}
            className={cn(
              'flex w-full cursor-pointer items-center rounded-md px-3 py-2 text-sm text-zinc-500 transition-colors hover:bg-indigo-50 hover:text-indigo-600',
              isOpen ? 'gap-2' : 'justify-center'
            )}
          >
            <LogOut size={15} />
            {isOpen && <span className="whitespace-nowrap">Sair</span>}
          </button>
        </div>
      </div>
    </aside>
  )
}

function NavItem({
  to,
  icon,
  isOpen,
  end,
  children,
}: {
  to: string
  icon: React.ReactNode
  isOpen: boolean
  end?: boolean
  children: React.ReactNode
}) {
  return (
    <NavLink
      to={to}
      end={end}
      title={!isOpen ? String(children) : undefined}
      className={({ isActive }) =>
        cn(
          'mx-2 flex items-center rounded-md px-3 py-2 text-sm transition-colors',
          isOpen ? 'gap-2' : 'justify-center',
          isActive
            ? 'bg-indigo-50 font-medium text-indigo-600'
            : 'text-zinc-600 hover:bg-indigo-50 hover:text-indigo-600'
        )
      }
    >
      {icon}
      {isOpen && <span className="whitespace-nowrap">{children}</span>}
    </NavLink>
  )
}
