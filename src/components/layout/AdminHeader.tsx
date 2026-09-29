import { useAuth } from '@/hooks/useAuth'
import { getDisplayName } from '@/lib/user'

export function AdminHeader() {
  const { user } = useAuth()
  const firstName = getDisplayName(user)

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-zinc-200 bg-white px-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">
          Plataforma
        </p>
        <p className="text-sm font-semibold text-zinc-900">Console administrativo</p>
      </div>

      <div className="flex items-center gap-3">
        <div className="text-right">
          <p className="text-sm font-medium text-zinc-800">{firstName}</p>
          <p className="text-xs text-zinc-500">{user?.email ?? 'Superadmin'}</p>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E94B3C] text-sm font-semibold text-white">
          {firstName.charAt(0).toUpperCase()}
        </div>
      </div>
    </header>
  )
}
