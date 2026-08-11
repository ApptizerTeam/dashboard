import { useEffect, useState } from 'react'
import { Bell, Landmark, User, ChevronDown } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import {
  NotificationsPanel,
  type Notification,
} from '@/components/layout/NotificationsPanel'
import { UserMenu } from '@/components/layout/UserMenu'
import { getDisplayName } from '@/lib/user'
import { isStoreOpen } from '@/lib/store-status'
import { getMyRestaurantHours } from '@/services/restaurant'
import { cn } from '@/lib/utils'

const MOCK_NOTIFICATIONS: Notification[] = [
  {
    id: '1',
    title: 'O garçom foi chamado',
    body: 'O garçom Crunchy American Diner foi chamado na mesa 12',
    createdAt: '27/07 22:26',
    read: false,
  },
  {
    id: '2',
    title: 'O garçom foi chamado',
    body: 'O garçom Crunchy American Diner foi chamado na mesa 7',
    createdAt: '27/07 22:20',
    read: false,
  },
  {
    id: '3',
    title: 'O garçom foi chamado',
    body: 'O garçom Crunchy American Diner foi chamado na mesa 3',
    createdAt: '27/07 21:58',
    read: false,
  },
  {
    id: '4',
    title: 'O garçom foi chamado',
    body: 'O garçom Crunchy American Diner foi chamado na mesa 15',
    createdAt: '27/07 21:41',
    read: true,
  },
  {
    id: '5',
    title: 'O garçom foi chamado',
    body: 'O garçom Crunchy American Diner foi chamado na mesa 9',
    createdAt: '27/07 21:12',
    read: true,
  },
]

// Mockado até a API devolver os dados do restaurante do usuário.
const MOCK_RESTAURANT = {
  name: 'Crunchy American Diner',
  plan: 'Integrar',
}

export function Header() {
  const { user, logout } = useAuth()
  const firstName = getDisplayName(user)

  const [panelOpen, setPanelOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [notifications, setNotifications] = useState(MOCK_NOTIFICATIONS)
  const [storeOpen, setStoreOpen] = useState(false)

  const hasUnread = notifications.some((n) => !n.read)

  useEffect(() => {
    if (!user?.restaurant_id) {
      setStoreOpen(false)
      return
    }

    let cancelled = false
    let openTime = '12:30'
    let closeTime = '23:00'

    async function loadHours() {
      try {
        const hours = await getMyRestaurantHours()
        if (cancelled) return
        openTime = hours.open_time
        closeTime = hours.close_time
        setStoreOpen(isStoreOpen(openTime, closeTime))
      } catch {
        if (!cancelled) setStoreOpen(false)
      }
    }

    void loadHours()

    function onHoursUpdated() {
      void loadHours()
    }
    window.addEventListener('store-hours-updated', onHoursUpdated)

    const interval = window.setInterval(() => {
      setStoreOpen(isStoreOpen(openTime, closeTime))
    }, 60_000)

    return () => {
      cancelled = true
      window.clearInterval(interval)
      window.removeEventListener('store-hours-updated', onHoursUpdated)
    }
  }, [user?.restaurant_id])

  function markAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }

  function markRead(id: string) {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    )
  }

  return (
    <>
      <header className="flex h-14 w-full items-center justify-between border-b bg-white px-6 shrink-0">
        {/* Logo */}
        <span className="text-2xl font-bold tracking-tight">Apptizer</span>

        {/* Ações à direita */}
        <div className="flex items-center gap-3">

          {/* Status da loja */}
          <button
            type="button"
            title={storeOpen ? 'Loja aberta' : 'Loja fechada'}
            className={cn(
              'flex items-center gap-2 rounded-lg border bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 shadow-sm transition-colors',
              storeOpen
                ? 'border-green-500 hover:bg-green-50'
                : 'border-red-500 hover:bg-red-50'
            )}
          >
            <div className="relative">
              <Landmark size={20} className="text-zinc-600" />
              <span
                className={cn(
                  'absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full ring-1 ring-white',
                  storeOpen ? 'bg-green-500' : 'bg-red-500'
                )}
              />
            </div>
            {storeOpen ? 'Loja' : 'Fechada'}
          </button>

          {/* Sino */}
          <button
            type="button"
            onClick={() => setPanelOpen(true)}
            className="relative flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100"
            aria-label="Abrir notificações"
          >
            <Bell size={18} />
            {hasUnread && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-orange-400 ring-1 ring-white" />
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
              restaurantName={MOCK_RESTAURANT.name}
              planName={MOCK_RESTAURANT.plan}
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
        onMarkAllRead={markAllRead}
        onMarkRead={markRead}
      />
    </>
  )
}
