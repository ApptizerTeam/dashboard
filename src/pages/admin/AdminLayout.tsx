import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { AdminSidebar } from '@/components/layout/AdminSidebar'
import { AdminHeader } from '@/components/layout/AdminHeader'

const SIDEBAR_OPEN_W = 240
const HEADER_H = 56

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true)

  return (
    <div className="relative flex h-screen flex-col overflow-hidden bg-background">
      <AdminHeader />

      <div className="flex flex-1 overflow-hidden">
        <AdminSidebar isOpen={sidebarOpen} />
        <main
          className="flex-1 overflow-y-auto p-6"
          style={{ backgroundColor: '#F8F9FA' }}
        >
          <Outlet />
        </main>
      </div>

      <button
        type="button"
        onClick={() => setSidebarOpen((value) => !value)}
        style={{
          position: 'fixed',
          left: SIDEBAR_OPEN_W - 12,
          top: HEADER_H / 2,
          transform: 'translateY(-50%)',
        }}
        className="z-50 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-zinc-200 bg-white shadow-sm hover:bg-[#FFF6EC]"
        aria-label={sidebarOpen ? 'Recolher menu' : 'Expandir menu'}
      >
        {sidebarOpen ? (
          <ChevronLeft size={12} className="text-zinc-500" />
        ) : (
          <ChevronRight size={12} className="text-zinc-500" />
        )}
      </button>
    </div>
  )
}
