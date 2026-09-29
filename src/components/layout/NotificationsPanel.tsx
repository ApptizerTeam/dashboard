import { X } from 'lucide-react'

export interface Notification {
  id: string
  title: string
  body: string
  createdAt: string
  read: boolean
}

interface NotificationsPanelProps {
  open: boolean
  notifications: Notification[]
  onClose: () => void
  onMarkAllRead: () => void
  onMarkRead: (id: string) => void
}

export function NotificationsPanel({
  open,
  notifications,
  onClose,
  onMarkAllRead,
  onMarkRead,
}: NotificationsPanelProps) {
  return (
    <>
      {/* Overlay */}
      <div
        className={`fixed inset-0 z-[60] bg-black/20 transition-opacity duration-200 ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
        aria-hidden={!open}
      />

      {/* Painel lateral direito */}
      <aside
        className={`fixed inset-y-0 right-0 z-[70] flex w-full max-w-sm flex-col bg-white shadow-xl transition-transform duration-300 ease-out ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
        aria-hidden={!open}
        role="dialog"
        aria-label="Minhas Mensagens"
      >
        {/* Header */}
        <div className="flex h-12 shrink-0 items-center justify-between bg-[#252525] px-4">
          <h2 className="text-sm font-semibold text-white">Minhas Mensagens</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Fechar"
          >
            <X size={18} />
          </button>
        </div>

        {/* Lista */}
        <div className="flex-1 overflow-y-auto">
          {notifications.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-zinc-400">
              Nenhuma mensagem por enquanto.
            </p>
          ) : (
            <ul>
              {notifications.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => onMarkRead(n.id)}
                    className="flex w-full items-start gap-3 border-b border-zinc-100 px-4 py-3.5 text-left transition-colors hover:bg-[#FFF6EC]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-[#252525]">{n.title}</p>
                        <span className="shrink-0 text-xs text-zinc-400">{n.createdAt}</span>
                      </div>
                      <p className="mt-1 text-sm leading-snug text-zinc-500">{n.body}</p>
                    </div>
                    {!n.read && (
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#E94B3C]" />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 bg-[#252525] px-4 py-3">
          <button
            type="button"
            onClick={onMarkAllRead}
            className="text-sm text-white transition-colors hover:text-white/80"
          >
            Marcar tudo como lido
          </button>
        </div>
      </aside>
    </>
  )
}
