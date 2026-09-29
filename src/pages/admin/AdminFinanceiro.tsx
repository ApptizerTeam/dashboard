import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, TrendingUp } from 'lucide-react'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { downloadCsv } from '@/lib/csv'
import { formatPriceCents } from '@/lib/money'
import {
  fetchInvoicesExportRows,
  fetchSubscriptionsExportRows,
  getFinancialReport,
  type FinancialReport,
} from '@/services/adminFinance'

function formatMonthLabel(monthKey: string) {
  const [year, month] = monthKey.split('-')
  const date = new Date(Number(year), Number(month) - 1, 1)
  return date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
}

function formatDate(iso: string) {
  return new Date(iso + (iso.length === 10 ? 'T12:00:00' : '')).toLocaleDateString(
    'pt-BR'
  )
}

export default function AdminFinanceiro() {
  const [report, setReport] = useState<FinancialReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState<'invoices' | 'subscriptions' | null>(
    null
  )

  const monthKey = report?.month ?? new Date().toISOString().slice(0, 7)

  async function load() {
    setLoading(true)
    try {
      const data = await getFinancialReport()
      setReport(data)
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'Não foi possível carregar o relatório.')
      )
      setReport(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function handleExport(type: 'invoices' | 'subscriptions') {
    setExporting(type)
    try {
      const rows =
        type === 'invoices'
          ? await fetchInvoicesExportRows()
          : await fetchSubscriptionsExportRows()
      const stamp = new Date().toISOString().slice(0, 10)
      downloadCsv(
        rows,
        type === 'invoices'
          ? `faturas-${stamp}.csv`
          : `assinaturas-${stamp}.csv`
      )
      toast.success('CSV exportado.')
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível exportar.'))
    } finally {
      setExporting(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            Relatório financeiro
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            MRR, inadimplência, aging e previsão — fechamento do mês.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            className="gap-2"
            disabled={exporting === 'invoices'}
            onClick={() => void handleExport('invoices')}
          >
            <Download size={16} />
            {exporting === 'invoices' ? 'Exportando...' : 'CSV faturas'}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="gap-2"
            disabled={exporting === 'subscriptions'}
            onClick={() => void handleExport('subscriptions')}
          >
            <Download size={16} />
            {exporting === 'subscriptions' ? 'Exportando...' : 'CSV assinaturas'}
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="rounded-lg border border-zinc-200 bg-white px-6 py-16 text-center text-sm text-zinc-500">
          Carregando relatório...
        </div>
      ) : !report ? (
        <div className="rounded-lg border border-zinc-200 bg-white px-6 py-16 text-center text-sm text-zinc-500">
          Relatório indisponível.
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="MRR"
              value={report.mrr_label}
              hint="Receita recorrente mensal"
            />
            <KpiCard
              label="Inadimplência"
              value={`${report.delinquency.pct.toFixed(1)}%`}
              hint={`${formatPriceCents(report.delinquency.overdue_amount_cents)} vencido`}
              warn={report.delinquency.pct > 0}
            />
            <KpiCard
              label="Recebido no mês"
              value={formatPriceCents(report.totals.paid_this_month_cents)}
              hint={`${report.totals.paid_this_month_count} faturas pagas`}
            />
            <KpiCard
              label="Em aberto (total)"
              value={formatPriceCents(report.totals.all_open_cents)}
              hint={`${report.totals.all_open_count} faturas`}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <TrendingUp size={16} className="text-zinc-500" />
                <div>
                  <h2 className="text-sm font-semibold text-zinc-800">
                    Aging — faturas vencidas
                  </h2>
                  <p className="text-xs text-zinc-500">Faixas 7 / 15 / 30+ dias</p>
                </div>
              </div>
              {report.aging.every((bucket) => bucket.count === 0) ? (
                <p className="text-sm text-zinc-500">Nenhuma fatura vencida.</p>
              ) : (
                <div className="space-y-3">
                  {report.aging.map((bucket) => (
                    <div key={bucket.label}>
                      <div className="mb-1 flex justify-between text-sm">
                        <span className="text-zinc-600">{bucket.label}</span>
                        <span className="font-medium text-zinc-900">
                          {formatPriceCents(bucket.amount_cents)} · {bucket.count}
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-zinc-100">
                        <div
                          className="h-full rounded-full bg-[#E94B3C]"
                          style={{
                            width: `${Math.min(
                              100,
                              report.delinquency.overdue_amount_cents > 0
                                ? (bucket.amount_cents /
                                    report.delinquency.overdue_amount_cents) *
                                    100
                                : 0
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <p className="mt-4 text-xs text-zinc-400">
                Assinaturas inadimplentes: {report.delinquency.subscriptions_past_due}{' '}
                · Ativas: {report.delinquency.subscriptions_active}
              </p>
            </section>

            <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
              <h2 className="text-sm font-semibold text-zinc-800">
                Previsão — {formatMonthLabel(monthKey)}
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                Faturas em aberto com vencimento neste mês
              </p>
              <p className="mt-3 text-2xl font-semibold text-zinc-900">
                {formatPriceCents(report.month_forecast.amount_cents)}
              </p>
              <p className="text-sm text-zinc-500">
                {report.month_forecast.invoice_count} fatura(s) previstas
              </p>
              {report.month_forecast.invoices.length > 0 && (
                <ul className="mt-4 max-h-48 space-y-2 overflow-y-auto">
                  {report.month_forecast.invoices.map((invoice) => (
                    <li
                      key={invoice.id}
                      className="flex justify-between gap-2 text-sm"
                    >
                      <span className="truncate text-zinc-700">
                        {invoice.restaurant_name ?? '—'}{' '}
                        <span className="text-zinc-400">
                          {invoice.invoice_number ?? ''}
                        </span>
                      </span>
                      <span className="shrink-0 font-medium text-zinc-900">
                        {formatPriceCents(invoice.amount_cents)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <Link
                to="/admin/faturas?tab=upcoming"
                className="mt-4 inline-block text-sm text-zinc-600 hover:underline"
              >
                Ver faturas a vencer →
              </Link>
            </section>
          </div>

          <section className="rounded-lg border border-zinc-200 bg-white shadow-sm">
            <div className="border-b border-zinc-100 px-4 py-3">
              <h2 className="text-sm font-semibold text-zinc-800">
                Detalhe da previsão do mês
              </h2>
            </div>
            {report.month_forecast.invoices.length === 0 ? (
              <div className="px-4 py-12 text-center text-sm text-zinc-500">
                Nenhuma fatura em aberto com vencimento em{' '}
                {formatMonthLabel(monthKey)}.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b border-zinc-100 bg-zinc-50 text-left text-zinc-500">
                      <th className="px-4 py-3 font-medium">Fatura</th>
                      <th className="px-4 py-3 font-medium">Loja</th>
                      <th className="px-4 py-3 font-medium">Vencimento</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Valor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.month_forecast.invoices.map((invoice) => (
                      <tr key={invoice.id} className="border-b border-zinc-100">
                        <td className="px-4 py-3 font-mono text-xs">
                          {invoice.invoice_number ?? '—'}
                        </td>
                        <td className="px-4 py-3 text-zinc-800">
                          {invoice.restaurant_name ?? '—'}
                        </td>
                        <td className="px-4 py-3 text-zinc-600">
                          {formatDate(invoice.due_date)}
                        </td>
                        <td className="px-4 py-3 capitalize text-zinc-600">
                          {invoice.status === 'overdue' ? 'Vencida' : 'A vencer'}
                        </td>
                        <td className="px-4 py-3 font-medium">
                          {formatPriceCents(invoice.amount_cents)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <p className="text-xs text-zinc-400">
            Gerado em{' '}
            {new Date(report.generated_at).toLocaleString('pt-BR')} · Exporte CSV
            para conciliar no fechamento.
          </p>
        </>
      )}
    </div>
  )
}

function KpiCard({
  label,
  value,
  hint,
  warn,
}: {
  label: string
  value: string
  hint: string
  warn?: boolean
}) {
  return (
    <div
      className={cn(
        'rounded-lg border px-4 py-3 shadow-sm',
        warn
          ? 'border-[#FFB07A] bg-[#FFE8D4]'
          : 'border-zinc-200 bg-white'
      )}
    >
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
        {label}
      </p>
      <p className="mt-1 text-2xl font-semibold text-zinc-900">{value}</p>
      <p className="mt-0.5 text-xs text-zinc-500">{hint}</p>
    </div>
  )
}
