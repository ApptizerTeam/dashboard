import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, Landmark, User, ChevronDown, Moon, Sun } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/contexts/ThemeContext'
import {
  NotificationsPanel,
  type Notification,
} from '@/components/layout/NotificationsPanel'
import { UserMenu } from '@/components/layout/UserMenu'
import { getDisplayName } from '@/lib/user'
import { isStoreOpenToday } from '@/lib/store-status'
import { getMyRestaurant, getMyRestaurantHours } from '@/services/restaurant'
import { useStoreEntitlements } from '@/hooks/useStoreEntitlements'
import { useSalonEditOptional } from '@/contexts/SalonEditContext'
import { cn } from '@/lib/utils'
import {
  listSalonNotifications,
  updateSalonServiceRequestStatus,
  type SalonServiceRequest,
} from '@/services/salonServiceRequests'

function formatNotificationWhen(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

function paymentLabel(method: string | null): string | null {
  if (!method) return null
  const map: Record<string, string> = {
    cashier: 'No caixa',
    cash: 'Dinheiro na mesa',
    credit: 'Crédito na mesa',
    debit: 'Débito na mesa',
    pix: 'PIX na mesa',
  }
  return map[method] ?? method
}

function toNotification(row: SalonServiceRequest): Notification {
  const isClose = row.request_type === 'close_account'
  const pay = paymentLabel(row.payment_method)
  return {
    id: row.id,
    title: isClose ? 'Pedido de fechamento de conta' : 'O garçom foi chamado',
    body: isClose
      ? `Mesa ${row.table_number}${pay ? ` · ${pay}` : ''}`
      : `Garçom chamado na mesa ${row.table_number}${row.notes ? ` — ${row.notes}` : ''}`,
    createdAt: formatNotificationWhen(row.created_at),
    read: false,
  }
}

export function Header() {
  const { user, logout } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const salonEdit = useSalonEditOptional()
  const { entitlements } = useStoreEntitlements()
  const [profileName, setProfileName] = useState<string | null>(null)
  const firstName = profileName
    ? getDisplayName({ name: profileName })
    : getDisplayName(user)

  useEffect(() => {
    function onProfileUpdated(event: Event) {
      const name = (event as CustomEvent<{ name?: string }>).detail?.name
      if (name?.trim()) setProfileName(name.trim())
    }
    window.addEventListener('profile-updated', onProfileUpdated)
    return () => window.removeEventListener('profile-updated', onProfileUpdated)
  }, [])
  const [restaurantName, setRestaurantName] = useState('Loja')

  const [panelOpen, setPanelOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [storeOpen, setStoreOpen] = useState(false)

  const hasUnread = notifications.some((n) => !n.read)

  const loadNotifications = useCallback(async () => {
    if (!user?.restaurant_id) {
      setNotifications([])
      return
    }
    try {
      const rows = await listSalonNotifications()
      setNotifications(rows.map(toNotification))
    } catch {
      // Mantém lista anterior se o poll falhar.
    }
  }, [user?.restaurant_id])

  useEffect(() => {
    void loadNotifications()
    const interval = window.setInterval(() => {
      void loadNotifications()
    }, 12_000)
    function onRefresh() {
      void loadNotifications()
    }
    window.addEventListener('salon-notifications-refresh', onRefresh)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener('salon-notifications-refresh', onRefresh)
    }
  }, [loadNotifications])

  useEffect(() => {
    if (!user?.restaurant_id) {
      setStoreOpen(false)
      return
    }

    let cancelled = false
    let days: Awaited<ReturnType<typeof getMyRestaurantHours>>['days'] = []

    async function loadHours() {
      try {
        const hours = await getMyRestaurantHours()
        if (cancelled) return
        days = hours.days
        setStoreOpen(isStoreOpenToday(days))
      } catch {
        if (!cancelled) setStoreOpen(false)
      }
    }

    async function loadRestaurant() {
      try {
        const restaurant = await getMyRestaurant()
        if (!cancelled) setRestaurantName(restaurant.name)
      } catch {
        if (!cancelled) setRestaurantName('Loja')
      }
    }

    void loadHours()
    void loadRestaurant()

    function onHoursUpdated() {
      void loadHours()
    }
    window.addEventListener('store-hours-updated', onHoursUpdated)

    const interval = window.setInterval(() => {
      if (days.length > 0) setStoreOpen(isStoreOpenToday(days))
    }, 60_000)

    return () => {
      cancelled = true
      window.clearInterval(interval)
      window.removeEventListener('store-hours-updated', onHoursUpdated)
    }
  }, [user?.restaurant_id])

  async function markAllRead() {
    const pending = notifications.filter((n) => !n.read)
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
    await Promise.allSettled(
      pending.map((n) => updateSalonServiceRequestStatus(n.id, 'acknowledged'))
    )
    void loadNotifications()
    window.dispatchEvent(new Event('salon-notifications-refresh'))
  }

  async function markRead(id: string) {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    )
    try {
      await updateSalonServiceRequestStatus(id, 'acknowledged')
      void loadNotifications()
      window.dispatchEvent(new Event('salon-notifications-refresh'))
    } catch {
      // Keep optimistic read state; next poll reconciles.
    }
  }

  return (
    <>
      <header className="flex h-14 w-full shrink-0 items-center justify-between border-b border-zinc-200 bg-white px-6">
        {/* Logo */}
        <button
          type="button"
          onClick={() => {
            if (salonEdit?.dirty) {
              salonEdit.requestNavigation('/dashboard')
              return
            }
            navigate('/dashboard')
          }}
          className="cursor-pointer"
          aria-label="Ir para o início"
        >
          <img
            src="/brand/logo.png?v=2"
            alt="Apptizer"
            className={cn('h-11 w-auto', isDark && 'brightness-0 invert')}
          />
        </button>

        {/* Ações à direita */}
        <div className="flex items-center gap-3">

          {/* Status da loja */}
          <button
            type="button"
            title={storeOpen ? 'Loja aberta' : 'Loja fechada'}
            className={cn(
              'flex items-center gap-2 rounded-lg border bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 shadow-sm transition-colors',
              storeOpen
                ? 'border-green-500 hover:bg-green-50 dark:hover:bg-green-950/40'
                : 'border-red-500 hover:bg-red-50 dark:hover:bg-red-950/40'
            )}
          >
            <div className="relative">
              <Landmark size={20} className="text-zinc-600" />
              <span
                className={cn(
                  'absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full ring-1 ring-white dark:ring-zinc-900',
                  storeOpen ? 'bg-green-500' : 'bg-red-500'
                )}
              />
            </div>
            {storeOpen ? 'Loja' : 'Fechada'}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="relative flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-indigo-50 hover:text-indigo-600"
            aria-label={isDark ? 'Ativar modo claro' : 'Ativar modo escuro'}
            title={isDark ? 'Modo claro' : 'Modo escuro'}
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {/* Sino */}
          <button
            type="button"
            onClick={() => setPanelOpen(true)}
            className="relative flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-indigo-50 hover:text-indigo-600"
            aria-label="Abrir notificações"
          >
            <Bell size={18} />
            {hasUnread && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#E94B3C] ring-1 ring-white" />
            )}
          </button>

          {/* Nome e avatar como ações separadas */}
          <span className="px-2 text-sm font-medium text-zinc-700">{firstName}</span>
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="flex items-center gap-2 rounded-lg px-2 py-1 transition-colors hover:bg-zinc-100"
              aria-label="Abrir menu do usuário"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
            >
              <div className="relative flex h-8 w-8 items-center justify-center rounded-full bg-zinc-200">
                <User size={16} className="text-zinc-500" />
              </div>
              <ChevronDown
                size={12}
                className={`text-zinc-400 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
              />
            </button>

            <UserMenu
              open={menuOpen}
              name={firstName}
              restaurantName={restaurantName}
              planName={entitlements.plan_name || 'Completo'}
              onClose={() => setMenuOpen(false)}
              onLogout={logout}
            />
          </div>

        </div>
      </header>

      <NotificationsPanel
        open={panelOpen}
        notifications={notifications}
        onClose={() => setPanelOpen(false)}
        onMarkAllRead={() => void markAllRead()}
        onMarkRead={(id) => void markRead(id)}
      />
    </>
  )
}
