import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from '@/contexts/AuthContext'
import { PrivateRoute } from '@/routes/PrivateRoute'
import { AdminRoute } from '@/routes/AdminRoute'
import { Toaster } from '@/components/ui/toaster'

import Login from '@/pages/Login'
import Onboarding from '@/pages/Onboarding'
import Dashboard from '@/pages/Dashboard'
import Home from '@/pages/dashboard/Home'
import Loja from '@/pages/dashboard/Loja'
import Cardapio from '@/pages/dashboard/Cardapio'
import ChamarGarcom from '@/pages/dashboard/ChamarGarcom'
import DashboardAdmin from '@/pages/dashboard/Admin'
import NotFound from '@/pages/NotFound'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Rota raiz */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          {/* Rotas públicas */}
          <Route path="/login" element={<Login />} />
          <Route path="/convite/:token" element={<Onboarding />} />

          {/* Dashboard — qualquer usuário autenticado */}
          <Route element={<PrivateRoute />}>
            <Route path="/dashboard" element={<Dashboard />}>
              <Route index element={<Home />} />
              <Route path="loja" element={<Navigate to="/dashboard/loja/sobre" replace />} />
              <Route path="loja/:section" element={<Loja />} />
              <Route
                path="cardapio"
                element={<Navigate to="/dashboard/cardapio/produtos" replace />}
              />
              <Route path="cardapio/:section" element={<Cardapio />} />
              <Route
                path="operacao"
                element={<Navigate to="/dashboard/operacao/chamar-garcom" replace />}
              />
              <Route path="operacao/chamar-garcom" element={<ChamarGarcom />} />

              {/* Sub-rota exclusiva para superadmin */}
              <Route element={<AdminRoute />}>
                <Route path="admin" element={<DashboardAdmin />} />
              </Route>
            </Route>
          </Route>

          {/* 404 */}
          <Route path="*" element={<NotFound />} />
        </Routes>
        <Toaster />
      </AuthProvider>
    </BrowserRouter>
  )
}
