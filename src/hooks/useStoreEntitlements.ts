import { useEffect, useState } from 'react'
import {
  getStoreBilling,
  type PaymentWarning,
  type RestaurantEntitlements,
} from '@/services/billing'

const DEFAULT_ENTITLEMENTS: RestaurantEntitlements = {
  plan: null,
  plan_slug: 'completo',
  plan_name: 'Completo',
  subscription_status: null,
  features: {
    analytics: true,
    surveys: true,
    operation: true,
  },
  limits: {
    team_members: null,
    products: null,
    surveys: null,
    menus: null,
  },
  usage: {
    team_members: 0,
    products: 0,
    surveys: 0,
    menus: 0,
  },
  writable: true,
}

export function useStoreEntitlements() {
  const [entitlements, setEntitlements] =
    useState<RestaurantEntitlements>(DEFAULT_ENTITLEMENTS)
  const [paymentWarning, setPaymentWarning] = useState<PaymentWarning | null>(
    null
  )
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      try {
        const data = await getStoreBilling()
        if (!cancelled) {
          setEntitlements(data.entitlements)
          setPaymentWarning(data.payment_warning ?? null)
        }
      } catch {
        if (!cancelled) {
          setEntitlements(DEFAULT_ENTITLEMENTS)
          setPaymentWarning(null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [])

  return { entitlements, paymentWarning, loading }
}
