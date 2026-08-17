export const STORE_ROLES = ['admin', 'gerente', 'operador'] as const
export type StoreRole = (typeof STORE_ROLES)[number]
export type UserRole = 'superadmin' | StoreRole

export const STORE_ROLE_LABELS: Record<StoreRole, string> = {
  admin: 'Administrador',
  gerente: 'Gerente',
  operador: 'Operador',
}

export const STORE_ROLE_PROFILES: { role: StoreRole; label: string; description: string }[] = [
  {
    role: 'admin',
    label: 'Administrador',
    description:
      'Acesso total da loja. Configura dados, horários, equipe, planos, cardápio e operação.',
  },
  {
    role: 'gerente',
    label: 'Gerente',
    description:
      'Gestão do dia a dia. Gerencia equipe, cardápio, horários e operação, sem planos e cobrança.',
  },
  {
    role: 'operador',
    label: 'Operador',
    description:
      'Acesso à operação. Atende pedidos e o salão, sem alterar configurações da loja.',
  },
]

export function isStoreManager(role?: string | null): boolean {
  return role === 'admin' || role === 'gerente'
}
