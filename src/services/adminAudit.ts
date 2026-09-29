import api from '@/services/api'

export type AdminAuditAction =
  | 'restaurant.status_changed'
  | 'subscription.updated'
  | 'invoice.paid'
  | 'impersonation.started'
  | 'impersonation.ended'
  | 'user.role_changed'
  | 'user.status_changed'
  | 'user.promoted_superadmin'
  | 'invite.created'
  | 'invite.revoked'
  | 'invite.resent'

export interface AdminAuditLogItem {
  id: string
  actor_id: string | null
  actor_email: string | null
  action: AdminAuditAction
  entity_type: string
  entity_id: string | null
  restaurant_id: string | null
  restaurant_name: string | null
  target_user_id: string | null
  target_user_email: string | null
  summary: string
  metadata: Record<string, unknown>
  created_at: string
}

export const ADMIN_AUDIT_ACTION_LABELS: Record<AdminAuditAction, string> = {
  'restaurant.status_changed': 'Status da loja',
  'subscription.updated': 'Plano/assinatura',
  'invoice.paid': 'Fatura paga',
  'impersonation.started': 'Impersonate iniciado',
  'impersonation.ended': 'Impersonate encerrado',
  'user.role_changed': 'Papel alterado',
  'user.status_changed': 'Usuário ativado/desativado',
  'user.promoted_superadmin': 'Superadmin adicionado',
  'invite.created': 'Convite criado',
  'invite.revoked': 'Convite revogado',
  'invite.resent': 'Convite reenviado',
}

export async function listAdminAuditLogs(input?: {
  restaurant_id?: string
  action?: AdminAuditAction | 'all'
  search?: string
  limit?: number
}): Promise<AdminAuditLogItem[]> {
  const { data } = await api.get<{ items: AdminAuditLogItem[] }>(
    '/admin/audit',
    {
      params: {
        restaurant_id: input?.restaurant_id,
        action: input?.action && input.action !== 'all' ? input.action : undefined,
        search: input?.search?.trim() || undefined,
        limit: input?.limit,
      },
    }
  )
  return data.items
}
