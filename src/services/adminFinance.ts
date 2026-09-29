import api from '@/services/api'

export interface AgingBucket {
  label: string
  min_days: number
  max_days: number | null
  count: number
  amount_cents: number
}

export interface FinancialReport {
  generated_at: string
  month: string
  mrr_cents: number
  mrr_label: string
  delinquency: {
    pct: number
    overdue_amount_cents: number
    open_amount_cents: number
    total_at_risk_cents: number
    overdue_invoices: number
    subscriptions_past_due: number
    subscriptions_active: number
  }
  aging: AgingBucket[]
  month_forecast: {
    month: string
    invoice_count: number
    amount_cents: number
    invoices: Array<{
      id: string
      invoice_number: string | null
      restaurant_name: string | null
      amount_cents: number
      due_date: string
      status: string
    }>
  }
  totals: {
    paid_this_month_cents: number
    paid_this_month_count: number
    all_open_cents: number
    all_open_count: number
  }
}

export async function getFinancialReport(month?: string): Promise<FinancialReport> {
  const { data } = await api.get<FinancialReport>('/admin/finance/report', {
    params: month ? { month } : undefined,
  })
  return data
}

export async function fetchInvoicesExportRows(): Promise<string[][]> {
  const { data } = await api.get<{ rows: string[][] }>(
    '/admin/finance/export/invoices'
  )
  return data.rows
}

export async function fetchSubscriptionsExportRows(): Promise<string[][]> {
  const { data } = await api.get<{ rows: string[][] }>(
    '/admin/finance/export/subscriptions'
  )
  return data.rows
}
