import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from '@/contexts/AuthContext'
import { ThemeProvider } from '@/contexts/ThemeContext'
import { PrivateRoute } from '@/routes/PrivateRoute'
import { AdminRoute } from '@/routes/AdminRoute'
import { StoreRoute } from '@/routes/StoreRoute'
import { RootRedirect } from '@/routes/RootRedirect'
import { Toaster } from '@/components/ui/toaster'

import Login from '@/pages/Login'
import Onboarding from '@/pages/Onboarding'
import Dashboard from '@/pages/Dashboard'
import Home from '@/pages/dashboard/Home'
import Loja from '@/pages/dashboard/Loja'
import Cardapio from '@/pages/dashboard/Cardapio'
import ChamarGarcom from '@/pages/dashboard/ChamarGarcom'
import AtendimentoSalao from '@/pages/dashboard/AtendimentoSalao'
import PesquisaSatisfacao from '@/pages/dashboard/PesquisaSatisfacao'
import Analises from '@/pages/dashboard/Analises'
import Perfil from '@/pages/dashboard/Perfil'
import AdminLayout from '@/pages/admin/AdminLayout'
import AdminHome from '@/pages/admin/AdminHome'
import AdminRestaurantes from '@/pages/admin/AdminRestaurantes'
import AdminRestauranteDetail from '@/pages/admin/AdminRestauranteDetail'
import AdminConvites from '@/pages/admin/AdminConvites'
import AdminAcessos from '@/pages/admin/AdminAcessos'
import AdminPlanos from '@/pages/admin/AdminPlanos'
import AdminFaturas from '@/pages/admin/AdminFaturas'
import AdminFinanceiro from '@/pages/admin/AdminFinanceiro'
import AdminAuditoria from '@/pages/admin/AdminAuditoria'
import NotFound from '@/pages/NotFound'

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<RootRedirect />} />

          <Route path="/login" element={<Login />} />
          <Route path="/convite/:token" element={<Onboarding />} />

          {/* Console da plataforma — só superadmin */}
          <Route element={<PrivateRoute />}>
            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminHome />} />
                <Route path="restaurantes" element={<AdminRestaurantes />} />
                <Route
                  path="restaurantes/:id"
                  element={<AdminRestauranteDetail />}
                />
                <Route path="convites" element={<AdminConvites />} />
                <Route path="acessos" element={<AdminAcessos />} />
                <Route path="planos" element={<AdminPlanos />} />
                <Route path="faturas" element={<AdminFaturas />} />
                <Route path="financeiro" element={<AdminFinanceiro />} />
                <Route path="auditoria" element={<AdminAuditoria />} />
              </Route>
            </Route>
          </Route>

          {/* Dashboard da loja — usuários com restaurant_id */}
          <Route element={<PrivateRoute />}>
            <Route element={<StoreRoute />}>
              <Route path="/dashboard" element={<Dashboard />}>
                <Route index element={<Home />} />
                <Route
                  path="loja"
                  element={<Navigate to="/dashboard/loja/sobre" replace />}
                />
                <Route path="loja/:section" element={<Loja />} />
                <Route
                  path="cardapio"
                  element={<Navigate to="/dashboard/cardapio/produtos" replace />}
                />
                <Route path="cardapio/:section" element={<Cardapio />} />
                <Route
                  path="operacao"
                  element={
                    <Navigate to="/dashboard/operacao/chamar-garcom" replace />
                  }
                />
                <Route
                  path="operacao/chamar-garcom"
                  element={<ChamarGarcom />}
                />
                <Route
                  path="salao"
                  element={
                    <Navigate
                      to="/dashboard/salao/configuracoes-gerais"
                      replace
                    />
                  }
                />
                <Route path="salao/:section" element={<AtendimentoSalao />} />
                <Route
                  path="pesquisa-satisfacao"
                  element={<PesquisaSatisfacao />}
                />
                <Route path="analises" element={<Analises />} />
                <Route path="perfil" element={<Perfil />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
        <Toaster />
      </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}
