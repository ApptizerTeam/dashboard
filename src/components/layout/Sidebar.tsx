import { useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  Home,
  BarChart2,
  Store,
  UtensilsCrossed,
  ClipboardList,
  Coffee,
  MessageCircle,
  LogOut,
  ChevronDown,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useStoreEntitlements } from '@/hooks/useStoreEntitlements'
import { useSalonEditOptional } from '@/contexts/SalonEditContext'
import { cn } from '@/lib/utils'

interface SidebarProps {
  isOpen: boolean
}

const LOJA_ITEMS = [
  { label: 'Sobre a Loja', slug: 'sobre' },
  { label: 'Horários', slug: 'horarios' },
  { label: 'Equipe', slug: 'equipe' },
  { label: 'Planos e Cobranças', slug: 'planos' },
  { label: 'Histórico de Alterações', slug: 'historico' },
]

const CARDAPIO_ITEMS = [
  { label: 'Produtos do Cardápio', slug: 'produtos' },
  { label: 'Categorias', slug: 'categorias' },
  { label: 'Menus', slug: 'menus' },
  { label: 'Destaques', slug: 'destaques' },
  { label: 'Ofertas', slug: 'ofertas' },
  { label: 'Traduções', slug: 'traducoes' },
]

const OPERACAO_ITEMS = [{ label: 'Chamar Garçom', slug: 'chamar-garcom' }]

const SALAO_ITEMS = [
  { label: 'Configurações Gerais', slug: 'configuracoes-gerais' },
  { label: 'Operação de Mesas', slug: 'operacao-de-mesas' },
  { label: 'Gestão de Dispositivos', slug: 'gestao-de-dispositivos' },
  { label: 'Customização', slug: 'customizacao' },
  { label: 'Design', slug: 'design' },
]

export function Sidebar({ isOpen }: SidebarProps) {
  const { logout } = useAuth()
  const { entitlements } = useStoreEntitlements()

  return (
    <aside
      className={cn(
        'relative flex h-full flex-col bg-white transition-all duration-200 ease-in-out',
        isOpen ? 'w-60' : 'w-16'
      )}
    >
      <div className="flex flex-1 flex-col border-r overflow-x-hidden">
        <nav className="flex-1 overflow-y-auto py-2">
          <NavItem to="/dashboard" icon={<Home size={16} />} isOpen={isOpen} end>
            Início
          </NavItem>
          {entitlements.features.analytics && (
            <NavItem to="/dashboard/analises" icon={<BarChart2 size={16} />} isOpen={isOpen}>
              Análises
            </NavItem>
          )}
          <CollapsibleItem
            icon={<Store size={16} />}
            isOpen={isOpen}
            items={LOJA_ITEMS}
            basePath="/dashboard/loja"
          >
            Loja
          </CollapsibleItem>

          <Separator />

          <CollapsibleItem
            icon={<UtensilsCrossed size={16} />}
            isOpen={isOpen}
            items={CARDAPIO_ITEMS}
            basePath="/dashboard/cardapio"
          >
            Cardápio
          </CollapsibleItem>
          {entitlements.features.operation && (
            <CollapsibleItem
              icon={<ClipboardList size={16} />}
              isOpen={isOpen}
              items={OPERACAO_ITEMS}
              basePath="/dashboard/operacao"
            >
              Operação
            </CollapsibleItem>
          )}
          <CollapsibleItem
            icon={<Coffee size={16} />}
            isOpen={isOpen}
            items={SALAO_ITEMS}
            basePath="/dashboard/salao"
          >
            Atendimento no Salão
          </CollapsibleItem>
          {entitlements.features.surveys && (
            <NavItem
              to="/dashboard/pesquisa-satisfacao"
              icon={<MessageCircle size={16} />}
              isOpen={isOpen}
            >
              Pesquisa de Satisfação
            </NavItem>
          )}
        </nav>

        <div className="shrink-0 border-t px-2 py-3">
          <button
            onClick={logout}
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

interface NavItemProps {
  to: string
  icon: React.ReactNode
  children: React.ReactNode
  isOpen: boolean
  end?: boolean
}

function NavItem({ to, icon, children, isOpen, end }: NavItemProps) {
  const salonEdit = useSalonEditOptional()

  return (
    <NavLink
      to={to}
      end={end}
      onClick={(event) => {
        if (!salonEdit?.dirty) return
        event.preventDefault()
        salonEdit.requestNavigation(to)
      }}
      className={({ isActive }) =>
        cn(
          'mx-2 flex cursor-pointer items-center rounded-md px-3 py-2 text-sm transition-colors',
          isOpen ? 'gap-2.5' : 'justify-center',
          isActive
            ? 'bg-indigo-50 font-medium text-indigo-600'
            : 'group text-zinc-600 hover:bg-indigo-50 hover:text-indigo-600'
        )
      }
      title={!isOpen ? String(children) : undefined}
    >
      {({ isActive }) => (
        <>
          <span
            className={
              isActive ? 'text-indigo-500' : 'text-zinc-400 group-hover:text-indigo-500'
            }
          >
            {icon}
          </span>
          {isOpen && <span className="whitespace-nowrap">{children}</span>}
        </>
      )}
    </NavLink>
  )
}

interface CollapsibleItemProps {
  icon: React.ReactNode
  children: React.ReactNode
  isOpen: boolean
  items: { label: string; slug: string }[]
  basePath: string
}

function CollapsibleItem({
  icon,
  children,
  isOpen,
  items,
  basePath,
}: CollapsibleItemProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const salonEdit = useSalonEditOptional()
  const isInSection = location.pathname.startsWith(basePath)
  const [expanded, setExpanded] = useState(isInSection)

  function handleParentClick() {
    if (!isOpen) return
    setExpanded((v) => !v)
  }

  function goTo(to: string) {
    if (salonEdit?.dirty) {
      salonEdit.requestNavigation(to)
      return
    }
    navigate(to)
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleParentClick}
        title={!isOpen ? String(children) : undefined}
        className={cn(
          'group mx-2 flex w-[calc(100%-1rem)] cursor-pointer items-center rounded-md px-3 py-2 text-sm transition-colors',
          isOpen ? 'gap-2.5' : 'justify-center',
          expanded
            ? 'font-medium text-indigo-600'
            : 'text-zinc-600 hover:bg-indigo-50 hover:text-indigo-600'
        )}
      >
        <span
          className={
            expanded
              ? 'text-indigo-500'
              : 'text-zinc-400 group-hover:text-indigo-500'
          }
        >
          {icon}
        </span>
        {isOpen && (
          <>
            <span className="flex-1 whitespace-nowrap text-left">{children}</span>
            <ChevronDown
              size={14}
              className={cn(
                'transition-transform',
                expanded
                  ? 'rotate-180 text-indigo-500'
                  : 'text-zinc-400 group-hover:text-indigo-500'
              )}
            />
          </>
        )}
      </button>

      {isOpen && expanded && (
        <div className="ml-4 mt-0.5 space-y-0.5 pb-1">
          {items.map((item) => {
            const to = `${basePath}/${item.slug}`
            const active = location.pathname === to
            return (
              <button
                key={item.slug}
                type="button"
                onClick={() => goTo(to)}
                className={cn(
                  'w-full cursor-pointer rounded-md px-3 py-1.5 text-left text-sm text-zinc-500 transition-colors hover:bg-indigo-50 hover:text-indigo-600',
                  active && 'bg-indigo-50 font-medium text-indigo-600'
                )}
              >
                {item.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function Separator() {
  return <div className="mx-3 my-2 border-t border-zinc-100" />
}
