import api from '@/services/api'

export type BillingCycle = 'monthly' | 'yearly'

export interface PlanFeatures {
  analytics: boolean
  surveys: boolean
  operation: boolean
}

export interface PlanLimits {
  team_members: number | null
  products: number | null
  surveys: number | null
  menus: number | null
}

export type SubscriptionStatus =
  | 'trialing'
  | 'active'
  | 'past_due'
  | 'canceled'
  | 'suspended'
export type InvoiceStatus = 'open' | 'overdue' | 'paid' | 'void'
export type InvoiceListStatus = 'upcoming' | 'overdue' | 'paid' | 'all'

export interface Plan {
  id: string
  name: string
  slug: string
  description: string | null
  price_cents: number
  billing_cycle: BillingCycle
  is_active: boolean
  sort_order: number
  features: PlanFeatures
  limits: PlanLimits
  created_at: string
  updated_at: string
}

export interface Subscription {
  id: string
  restaurant_id: string
  plan_id: string
  plan?: Plan | null
  status: SubscriptionStatus
  billing_cycle: BillingCycle
  current_period_start: string | null
  current_period_end: string | null
  trial_ends_at: string | null
  canceled_at: string | null
  stripe_subscription_id: string | null
  tablet_quantity?: number
  created_at: string
  updated_at: string
}

export interface Invoice {
  id: string
  subscription_id: string | null
  restaurant_id: string
  restaurant_name: string | null
  restaurant_code: string | null
  plan_id: string | null
  plan_name: string | null
  invoice_number: string | null
  description: string | null
  amount_cents: number
  status: InvoiceStatus
  due_date: string
  paid_at: string | null
  hosted_invoice_url: string | null
  created_at: string
  updated_at: string
}

export interface InvoiceCounts {
  upcoming: number
  overdue: number
  paid: number
}

export async function listPlans(): Promise<Plan[]> {
  const { data } = await api.get<{ plans: Plan[] }>('/admin/plans')
  return data.plans
}

export async function createPlan(input: {
  name: string
  slug: string
  description?: string | null
  price_cents: number
  billing_cycle?: BillingCycle
  is_active?: boolean
  sort_order?: number
  features?: PlanFeatures
  limits?: PlanLimits
}): Promise<Plan> {
  const { data } = await api.post<{ plan: Plan }>('/admin/plans', input)
  return data.plan
}

export async function updatePlan(
  id: string,
  input: Partial<{
    name: string
    slug: string
    description: string | null
    price_cents: number
    billing_cycle: BillingCycle
    is_active: boolean
    sort_order: number
  }>
): Promise<Plan> {
  const { data } = await api.patch<{ plan: Plan }>(`/admin/plans/${id}`, input)
  return data.plan
}

export async function deletePlan(id: string): Promise<void> {
  await api.delete(`/admin/plans/${id}`)
}

export async function listInvoices(input?: {
  status?: InvoiceListStatus
  restaurant_id?: string
  search?: string
}): Promise<Invoice[]> {
  const { data } = await api.get<{ invoices: Invoice[] }>('/admin/invoices', {
    params: {
      status: input?.status ?? 'all',
      restaurant_id: input?.restaurant_id,
      search: input?.search?.trim() || undefined,
    },
  })
  return data.invoices
}

export async function getInvoiceCounts(): Promise<InvoiceCounts> {
  const { data } = await api.get<InvoiceCounts>('/admin/invoices/counts')
  return data
}

export async function createInvoice(input: {
  restaurant_id: string
  plan_id?: string
  amount_cents?: number
  description?: string | null
  due_date: string
}): Promise<Invoice> {
  const { data } = await api.post<{ invoice: Invoice }>('/admin/invoices', input)
  return data.invoice
}

export async function markInvoicePaid(
  id: string,
  input?: {
    method?: 'manual' | 'bank_transfer' | 'pix' | 'card' | 'other'
    notes?: string | null
  }
): Promise<Invoice> {
  const { data } = await api.post<{ invoice: Invoice }>(
    `/admin/invoices/${id}/mark-paid`,
    input ?? {}
  )
  return data.invoice
}

export async function getRestaurantSubscription(
  restaurantId: string
): Promise<Subscription | null> {
  const { data } = await api.get<{ subscription: Subscription | null }>(
    `/admin/restaurants/${restaurantId}/subscription`
  )
  return data.subscription
}

export async function upsertRestaurantSubscription(
  restaurantId: string,
  input: {
    plan_id: string
    billing_cycle?: BillingCycle
    status?: SubscriptionStatus
    trial_ends_at?: string | null
  }
): Promise<Subscription> {
  const { data } = await api.put<{ subscription: Subscription }>(
    `/admin/restaurants/${restaurantId}/subscription`,
    input
  )
  return data.subscription
}
