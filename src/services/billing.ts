import api from '@/services/api'
import type {
  Invoice,
  Plan,
  PlanFeatures,
  PlanLimits,
  Subscription,
  SubscriptionStatus,
} from '@/services/adminBilling'

export interface PlanUsage {
  team_members: number
  products: number
  surveys: number
  menus: number
}

export interface RestaurantEntitlements {
  plan: {
    id: string
    name: string
    slug: string
    features: PlanFeatures
    limits: PlanLimits
  } | null
  plan_slug: string
  plan_name: string
  subscription_status: SubscriptionStatus | null
  features: PlanFeatures
  limits: PlanLimits
  usage: PlanUsage
  writable: boolean
}

export type BillingCycle = 'monthly' | 'yearly'

export interface InstallmentPlanInfo {
  total_installments: number
  paid_installments: number
  remaining_installments: number
  current_monthly_cents: number
}

export interface BillingPricing {
  billing_cycle: BillingCycle
  base_cents: number
  tablet_unit_cents: number
  monthly: { base_cents: number; tablet_unit_cents: number }
  yearly: { base_cents: number; tablet_unit_cents: number }
  tablet_quantity: number
  devices_in_use: number
  monthly_total_cents: number
  has_stripe_subscription: boolean
  stripe_configured: boolean
  status: string | null
  installment_plan?: InstallmentPlanInfo | null
}

export interface BillingAccount {
  cnpj: string | null
  email: string | null
  payment_method: string | null
  started_at: string | null
  cancel_at_period_end: boolean
  cancels_at: string | null
}

export interface PaymentWarning {
  status: 'past_due' | 'suspended'
  due_date: string
  access_until: string
  days_remaining: number
}

export interface StoreBillingOverview {
  subscription: Subscription | null
  plan: Plan | null
  invoices: Invoice[]
  entitlements: RestaurantEntitlements
  pricing: BillingPricing
  billing_account?: BillingAccount
  payment_warning?: PaymentWarning | null
}

export async function getStoreBilling(): Promise<StoreBillingOverview> {
  const { data } = await api.get<StoreBillingOverview>('/restaurants/me/billing')
  return data
}

export async function startBillingCheckout(
  tabletQuantity: number,
  billingCycle: BillingCycle,
  installments = 1
): Promise<{
  url: string | null
  client_secret: string | null
  publishable_key: string | null
  updated: boolean
}> {
  const { data } = await api.post<{
    url: string | null
    client_secret: string | null
    publishable_key: string | null
    updated: boolean
  }>('/restaurants/me/billing/checkout', {
    tablet_quantity: tabletQuantity,
    billing_cycle: billingCycle,
    installments,
    return_origin: window.location.origin,
  })
  return data
}

export async function updateBillingProfile(input: {
  cnpj: string
  email: string
}): Promise<BillingAccount> {
  const { data } = await api.patch<{ billing_account: BillingAccount }>(
    '/restaurants/me/billing/profile',
    input
  )
  return data.billing_account
}

export async function openBillingPortal(): Promise<string> {
  const { data } = await api.post<{ url: string }>('/restaurants/me/billing/portal')
  return data.url
}

export async function cancelBillingSubscription(): Promise<{
  cancels_at: string | null
}> {
  const { data } = await api.post<{ cancels_at: string | null }>(
    '/restaurants/me/billing/cancel'
  )
  return data
}

export type { PlanFeatures, PlanLimits }
