import { useEffect, useId, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ResponsiveContainer, AreaChart, Area, YAxis, Tooltip } from 'recharts'
import { FileStack, UserRoundCheck, FileDown, Loader2, ShieldCheck, Clock, ArrowDownLeft, ArrowUpRight, Info, AlertTriangle, RefreshCw } from 'lucide-react'
import { useStore } from '@/state/store'
import { openAssetReportPdf } from '@/services/plaid'
import { money, compactMoney, formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'

function Sparkline({ data, positive = true }) {
  const id = `spark-${useId().replace(/:/g, '')}`
  if (!data || data.length < 2) return null
  return (
    <div className="h-14 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={positive ? '#3B5FE6' : '#E11D48'} stopOpacity={0.25} />
              <stop offset="100%" stopColor={positive ? '#3B5FE6' : '#E11D48'} stopOpacity={0} />
            </linearGradient>
          </defs>
          <YAxis hide domain={['dataMin', 'dataMax']} />
          <Tooltip
            cursor={{ stroke: '#CBD5E1' }}
            contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 11, padding: '4px 8px' }}
            labelFormatter={(_, p) => (p?.[0] ? formatDate(p[0].payload.date) : '')}
            formatter={(v) => [money(v), 'Balance']}
          />
          <Area type="monotone" dataKey="balance" stroke={positive ? '#3B5FE6' : '#E11D48'} strokeWidth={2} fill={`url(#${id})`} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Opens the Plaid-generated PDF. Shared by the Assets and Documents tabs. */
export function AssetReportPdfButton({ report, className }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (report?.source !== 'plaid' || report.status !== 'ready') return null
  return (
    <span className={cn('inline-flex flex-col gap-1', className)}>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setError('')
          setBusy(true)
          try {
            await openAssetReportPdf(report.token)
          } catch (err) {
            setError(err.message)
          } finally {
            setBusy(false)
          }
        }}
        className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-4 text-sm font-semibold text-white transition hover:bg-[#13304d] disabled:opacity-60"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Open Plaid PDF
      </button>
      {error && <span className="text-xs text-rose-700">{error}</span>}
    </span>
  )
}

function Elapsed({ since }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  return <span className="tabular">{Math.max(0, Math.round((now - since) / 1000))}s</span>
}

export default function AssetReportPanel() {
  const { state, scenario, patch } = useStore()
  const report = state.assetReport
  const isPlaid = report?.source === 'plaid'

  const totals = useMemo(() => {
    if (report?.status !== 'ready') return null
    const accounts = report.institutions.flatMap((i) => i.accounts)
    return {
      accounts,
      balance: accounts.reduce((s, a) => s + (a.balance || 0), 0),
      transactions: accounts.reduce((s, a) => s + (a.transactions || 0), 0),
      inflows: accounts.reduce((s, a) => s + (a.inflows || 0), 0),
      outflows: accounts.reduce((s, a) => s + (a.outflows || 0), 0),
      days: Math.min(...accounts.map((a) => a.daysAvailable || 0)),
    }
  }, [report])

  return (
    <section className="card-surface overflow-hidden">
      <div className="flex items-start gap-3.5 border-b border-slate-100 bg-gradient-to-br from-brand-50 via-white to-white px-5 py-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ink text-white shadow-sm">
          <FileStack className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-ink">Asset Report</h2>
            {report && (
              <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', isPlaid ? 'bg-brand-100 text-brand-700' : 'bg-amber-50 text-amber-700')}>
                {isPlaid ? 'Plaid Sandbox' : 'Simulated'}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[13px] leading-relaxed text-ink-muted">
            Generated automatically when the borrower connected their bank. Balances, ownership and account history, with no statements uploaded.
          </p>
        </div>
      </div>

      <div className="p-5">
        {!report && (
          <p className="flex items-center gap-2 text-sm text-ink-muted"><Loader2 className="h-4 w-4 animate-spin" />Starting…</p>
        )}

        {report?.status === 'generating' && (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
            <div className="flex items-center gap-3">
              <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
              <div>
                <p className="text-sm font-semibold text-ink">Plaid is building the report</p>
                <p className="text-xs text-ink-muted">Plaid generates Asset Reports asynchronously. This usually takes 10–30 seconds.</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-xs text-ink-muted"><Clock className="h-3 w-3" /><Elapsed since={report.startedAt} /></span>
          </div>
        )}

        {report?.status === 'error' && (
          <div className="flex flex-col gap-3 rounded-xl bg-rose-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-2 text-sm text-rose-900"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />Plaid couldn’t generate the report: {report.error}</p>
            <button type="button" onClick={() => patch({ assetReport: null })} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 text-sm font-semibold text-rose-800">
              <RefreshCw className="h-3.5 w-3.5" /> Try again
            </button>
          </div>
        )}

        {report?.status === 'ready' && totals && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-verified"><ShieldCheck className="h-4 w-4" />Report ready</p>
              <p className="text-xs text-ink-muted">Generated {formatDate(report.created)} · {report.daysRequested}-day window</p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[
                ['Total balance', money(totals.balance)],
                ['Accounts', String(totals.accounts.length)],
                ['History available', `${totals.days} days`],
                ['Transactions', totals.transactions.toLocaleString()],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[11px] font-medium text-ink-muted">{k}</p>
                  <p className="mt-0.5 text-base font-semibold tabular text-ink">{v}</p>
                </div>
              ))}
            </div>

            {(totals.inflows > 0 || totals.outflows > 0) && (
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="inline-flex items-center gap-1 font-medium text-verified"><ArrowDownLeft className="h-3.5 w-3.5" />In {compactMoney(totals.inflows)}</span>
                  <span className="text-ink-muted">Last {report.daysRequested} days</span>
                  <span className="inline-flex items-center gap-1 font-medium text-ink-soft">Out {compactMoney(totals.outflows)}<ArrowUpRight className="h-3.5 w-3.5" /></span>
                </div>
                <div className="flex h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="bg-verified" style={{ width: `${(totals.inflows / (totals.inflows + totals.outflows)) * 100}%` }} />
                  <div className="flex-1 bg-slate-300" />
                </div>
              </div>
            )}

            {report.institutions.map((inst) => (
              <div key={inst.name} className="space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">{inst.name}</p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {inst.accounts.map((a) => {
                    const trendUp = a.history?.length > 1 ? a.history.at(-1).balance >= a.history[0].balance : true
                    return (
                      <div key={`${a.name}-${a.mask}`} className="rounded-xl border border-slate-200 p-3.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-ink">{a.name}</p>
                            <p className="text-xs capitalize text-ink-muted">{a.subtype} · •••• {a.mask}</p>
                          </div>
                          <p className="shrink-0 text-base font-semibold tabular text-ink">{a.balance == null ? '—' : money(a.balance)}</p>
                        </div>
                        <Sparkline data={a.history} positive={trendUp} />
                        <div className="mt-2 space-y-1">
                          <div className="flex justify-between text-[11px] text-ink-muted">
                            <span>{a.daysAvailable} of {report.daysRequested} days</span>
                            <span>{a.transactions} transactions</span>
                          </div>
                          <div className="h-1 overflow-hidden rounded-full bg-slate-100">
                            <div className="h-full bg-brand-500" style={{ width: `${Math.min(100, (a.daysAvailable / report.daysRequested) * 100)}%` }} />
                          </div>
                        </div>
                        {a.owners?.length > 0 && (
                          <p className="mt-2.5 inline-flex items-center gap-1 text-[11px] text-ink-muted"><UserRoundCheck className="h-3 w-3" />{a.owners.join(', ')}</p>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}

            <div className="flex gap-2.5 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-ink-soft">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-500" />
              {isPlaid
                ? `Live from Plaid Sandbox, using a test user loaded with ${scenario.business.dba}’s synthetic accounts, owners and six months of transactions. The PDF is also filed under Documents.`
                : `Simulated from ${scenario.business.dba}’s synthetic bank data. On the Netlify deployment with Plaid keys, this is a real Plaid Sandbox report and its PDF is filed under Documents.`}
            </div>

            <AssetReportPdfButton report={report} />
          </motion.div>
        )}
      </div>
    </section>
  )
}
