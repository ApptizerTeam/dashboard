import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Sidebar } from '@/components/layout/Sidebar'
import { Header } from '@/components/layout/Header'
import { ImpersonationBanner } from '@/components/layout/ImpersonationBanner'
import { BillingPaymentBanner } from '@/components/layout/BillingPaymentBanner'
import { SalonEditProvider } from '@/contexts/SalonEditContext'

const SIDEBAR_OPEN_W = 240   // w-60 em px
const HEADER_H = 56          // h-14 em px

export default function Dashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(true)

  return (
    <SalonEditProvider>
      <div className="relative flex h-screen flex-col overflow-hidden bg-background">
        <ImpersonationBanner />
        <BillingPaymentBanner />
        <Header />

        <div className="flex flex-1 overflow-hidden">
          <Sidebar isOpen={sidebarOpen} />
          <main className="bg-page flex-1 overflow-y-auto p-6">
            <Outlet />
          </main>
        </div>

        <button
          onClick={() => setSidebarOpen((v) => !v)}
          style={{
            position: 'fixed',
            left: SIDEBAR_OPEN_W - 12,
            top: HEADER_H / 2,
            transform: 'translateY(-50%)',
          }}
          className="z-50 flex h-6 w-6 items-center justify-center rounded-full border border-zinc-200 bg-white shadow-sm hover:bg-zinc-50"
        >
          {sidebarOpen
            ? <ChevronLeft size={12} className="text-zinc-500" />
            : <ChevronRight size={12} className="text-zinc-500" />
          }
        </button>
      </div>
    </SalonEditProvider>
  )
}
