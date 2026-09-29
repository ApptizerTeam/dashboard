import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
import {
  ADMIN_AUDIT_ACTION_LABELS,
  type AdminAuditLogItem,
} from '@/services/adminAudit'

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function actionTone(action: AdminAuditLogItem['action']) {
  if (action.startsWith('impersonation')) {
    return 'bg-[#E94B3C]/10 text-[#A83228] ring-[#E94B3C]/30'
  }
  if (action.startsWith('invite')) {
    return 'bg-[#FFC757]/35 text-[#252525] ring-[#FFC757]'
  }
  if (action.startsWith('user')) {
    return 'bg-[#FFE8D4] text-[#D03F32] ring-[#FFB07A]'
  }
  if (action === 'invoice.paid') {
    return 'bg-[#FFF6EC] text-[#D03F32] ring-[#FFD0B0]'
  }
  if (action === 'subscription.updated') {
    return 'bg-white text-[#F15924] ring-[#FF8A3C]'
  }
  return 'bg-[#FFE8D4] text-[#D03F32] ring-[#FFB07A]'
}

export function AdminAuditTimeline({
  items,
  showRestaurant = false,
  emptyMessage = 'Nenhum registro de auditoria.',
}: {
  items: AdminAuditLogItem[]
  showRestaurant?: boolean
  emptyMessage?: string
}) {
  if (items.length === 0) {
    return (
      <div className="px-2 py-8 text-center text-sm text-zinc-500">
        {emptyMessage}
      </div>
    )
  }

  return (
    <ul className="divide-y divide-zinc-100">
      {items.map((item) => (
        <li key={item.id} className="px-2 py-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    'inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset',
                    actionTone(item.action)
                  )}
                >
                  {ADMIN_AUDIT_ACTION_LABELS[item.action]}
                </span>
                {showRestaurant && item.restaurant_name && item.restaurant_id && (
                  <Link
                    to={`/admin/restaurantes/${item.restaurant_id}`}
                    className="text-xs text-zinc-500 hover:text-zinc-800 hover:underline"
                  >
                    {item.restaurant_name}
                  </Link>
                )}
              </div>
              <p className="mt-1 text-sm text-zinc-800">{item.summary}</p>
              <p className="mt-0.5 text-xs text-zinc-500">
                {item.actor_email ?? 'Sistema'} · {formatDateTime(item.created_at)}
              </p>
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}
