import { useEffect, useId, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ResponsiveContainer, AreaChart, Area, YAxis, Tooltip } from 'recharts'
import { FileStack, UserRoundCheck, LineChart, ListOrdered, ArrowDownUp, FileDown, RefreshCw, Loader2, Check, ShieldCheck, Clock, ArrowDownLeft, ArrowUpRight, Info } from 'lucide-react'
import { useStore, useDelay } from '@/state/store'
import { checkPlaidAvailable, generateAssetReport, openAssetReportPdf } from '@/services/plaid'
import { money, compactMoney, formatDate, DEMO_TODAY } from '@/lib/format'
import { cn } from '@/lib/utils'

const STEPS = ['Connecting to the bank data provider', 'Building the Asset Report', 'Summarizing for underwriting']

const INSIDE = [
  { icon: UserRoundCheck, title: 'Account ownership', body: 'Names on each account, matched to the applicant' },
  { icon: LineChart, title: 'Balance history', body: 'Current and daily historical balances' },
  { icon: ListOrdered, title: 'Transaction history', body: 'Up to six months, categorized and timestamped' },
  { icon: ArrowDownUp, title: 'Inflows & outflows', body: 'Totals for the reporting period' },
]

/** Builds a report in the same shape as the Plaid one, from the scenario's synthetic data. */
function simulatedReport(scenario, analysis) {
  const recent = analysis.months.slice(-3)
  const checking = scenario.banking.accounts.find((a) => a.type === 'checking') || scenario.banking.accounts[0]
  return {
    source: 'simulated',
    created: DEMO_TODAY.toISOString().slice(0, 10),
    daysRequested: 90,
    institutions: [
      {
        name: scenario.banking.institution.name,
        accounts: scenario.banking.accounts.map((a) => {
          const isChecking = a.id === checking.id
          return {
            name: a.name,
            mask: a.mask,
            subtype: a.type,
            balance: a.balance,
            daysAvailable: 90,
            transactions: isChecking ? Math.round((analysis.transactionCount * 90) / (analysis.monthsOfData * 30)) : 3,
            inflows: isChecking ? Math.round(recent.reduce((s, m) => s + m.deposits, 0)) : 0,
            outflows: isChecking ? Math.round(recent.reduce((s, m) => s + m.withdrawals, 0)) : 0,
            history: isChecking
              ? [...analysis.months.slice(-4).map((m) => ({ date: `${m.month}-28`, balance: m.endBalance })), { date: DEMO_TODAY.toISOString().slice(0, 10), balance: a.balance }]
              : [{ date: '2026-09-18', balance: a.balance }, { date: DEMO_TODAY.toISOString().slice(0, 10), balance: a.balance }],
            owners: [scenario.business.legalName],
          }
        }),
      },
    ],
  }
}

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

export default function AssetReportPanel() {
  const { scenario, analysis } = useStore()
  const delay = useDelay()
  const [plaid, setPlaid] = useState(null) // null = checking
  const [step, setStep] = useState(-1)
  const [elapsed, setElapsed] = useState(0)
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')
  const [pdfBusy, setPdfBusy] = useState(false)
  const busy = step >= 0

  useEffect(() => {
    checkPlaidAvailable().then(setPlaid)
  }, [])

  useEffect(() => {
    if (!busy) return undefined
    const t = setInterval(() => setElapsed((e) => e + 1), 1000)
    return () => clearInterval(t)
  }, [busy])

  const generate = async () => {
    setError('')
    setReport(null)
    setElapsed(0)
    setStep(0)
    try {
      if (plaid) {
        const r = await generateAssetReport({ scenarioId: scenario.id, onStep: setStep })
        setReport({ source: 'plaid', ...r })
      } else {
        await delay(1200)
        setStep(1)
        await delay(2200)
        setStep(2)
        await delay(900)
        setReport(simulatedReport(scenario, analysis))
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setStep(-1)
    }
  }

  const openPdf = async () => {
    setPdfBusy(true)
    try {
      await openAssetReportPdf(report.token)
    } catch (err) {
      setError(err.message)
    } finally {
      setPdfBusy(false)
    }
  }

  const totals = useMemo(() => {
    if (!report) return null
    const accounts = report.institutions.flatMap((i) => i.accounts)
    return {
      accounts,
      balance: accounts.reduce((s, a) => s + (a.balance || 0), 0),
      transactions: accounts.reduce((s, a) => s + (a.transactions || 0), 0),
      inflows: accounts.reduce((s, a) => s + (a.inflows || 0), 0),
      outflows: accounts.reduce((s, a) => s + (a.outflows || 0), 0),
      days: Math.min(...accounts.map((a) => a.daysAvailable || 0)),
      owners: [...new Set(accounts.flatMap((a) => a.owners || []))],
    }
  }, [report])

  const sourceLabel = plaid ? 'Plaid Sandbox' : 'Simulated'

  return (
    <section className="card-surface overflow-hidden">
      {/* Header */}
      <div className="flex items-start gap-3.5 border-b border-slate-100 bg-gradient-to-br from-brand-50 via-white to-white px-5 py-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ink text-white shadow-sm">
          <FileStack className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-ink">Asset Report</h2>
            <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', plaid ? 'bg-brand-100 text-brand-700' : 'bg-amber-50 text-amber-700')}>
              {plaid === null ? '…' : sourceLabel}
            </span>
          </div>
          <p className="mt-0.5 text-[13px] leading-relaxed text-ink-muted">
            The lender-grade record of balances, ownership and account history. Pulled from the bank connection, so the borrower never uploads a statement.
          </p>
        </div>
      </div>

      <div className="p-5">
        <AnimatePresence mode="wait">
          {/* Idle */}
          {!report && !busy && (
            <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-5">
              <div>
                <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">What’s inside</p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {INSIDE.map(({ icon: Icon, title, body }) => (
                    <div key={title} className="flex gap-3 rounded-xl bg-slate-50 p-3">
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                      <div>
                        <p className="text-sm font-semibold text-ink">{title}</p>
                        <p className="text-xs text-ink-muted">{body}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <button type="button" onClick={generate} disabled={plaid === null} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-ink px-5 text-sm font-semibold text-white transition hover:bg-[#13304d] disabled:opacity-50">
                  <FileStack className="h-4 w-4" /> Generate Asset Report
                </button>
                <p className="text-xs leading-relaxed text-ink-muted">
                  {plaid
                    ? `Live call to Plaid Sandbox with ${scenario.business.dba}’s test user. Usually 10–30 seconds.`
                    : `Simulated from ${scenario.business.dba}’s synthetic bank data.`}
                </p>
              </div>
            </motion.div>
          )}

          {/* Generating */}
          {busy && (
            <motion.div key="busy" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-ink">Generating report</p>
                <span className="inline-flex items-center gap-1 text-xs tabular text-ink-muted"><Clock className="h-3 w-3" />{elapsed}s</span>
              </div>
              <ol className="space-y-3">
                {STEPS.map((label, i) => {
                  const st = i < step ? 'done' : i === step ? 'active' : 'idle'
                  return (
                    <li key={label} className="flex items-center gap-3">
                      <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-full', st === 'done' && 'bg-verified text-white', st === 'active' && 'bg-brand-50 text-brand-600', st === 'idle' && 'bg-slate-100 text-slate-300')}>
                        {st === 'done' ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : st === 'active' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
                      </span>
                      <span className={cn('text-sm', st === 'idle' ? 'text-slate-400' : 'font-medium text-ink')}>{label}</span>
                    </li>
                  )
                })}
              </ol>
              {plaid && step === 1 && elapsed > 8 && <p className="text-xs text-ink-muted">Plaid builds Asset Reports asynchronously. Still working…</p>}
            </motion.div>
          )}

          {/* Ready */}
          {report && totals && (
            <motion.div key="ready" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-verified"><ShieldCheck className="h-4 w-4" />Report ready</p>
                <p className="text-xs text-ink-muted">Generated {formatDate(report.created)} · {report.daysRequested}-day window · {sourceLabel}</p>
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
                {report.source === 'plaid'
                  ? `Live from Plaid Sandbox, using a test user loaded with ${scenario.business.dba}’s synthetic accounts, owners and six months of transactions.`
                  : `Simulated from ${scenario.business.dba}’s synthetic bank data. On the Netlify deployment with Plaid keys, this calls Plaid Sandbox and includes Plaid’s PDF.`}
              </div>

              <div className="flex flex-wrap gap-2">
                {report.source === 'plaid' && (
                  <button type="button" onClick={openPdf} disabled={pdfBusy} className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-4 text-sm font-semibold text-white transition hover:bg-[#13304d] disabled:opacity-60">
                    {pdfBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Open Plaid PDF
                  </button>
                )}
                <button type="button" onClick={generate} className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-ink transition hover:bg-slate-50">
                  <RefreshCw className="h-4 w-4" /> Regenerate
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {error && <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}
      </div>
    </section>
  )
}
