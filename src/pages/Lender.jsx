import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Loader2, ArrowLeft, CheckCircle2, AlertTriangle, XCircle, UserRound, Building2, Landmark, LineChart as LineChartIcon,
  Scale, FileText, Eye, Clock, CircleSlash, ScanText, MessageSquareQuote, Gauge, Fingerprint,
} from 'lucide-react'
import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import AssetReportPanel, { AssetReportPdfButton } from '@/components/app/AssetReportPanel'
import { useAutoAssetReport } from '@/services/assetReport'
import Logo from '@/components/app/Logo'
import { DemoBanner } from '@/components/app/AppShell'
import { useApplicationFile, FileSummary } from '@/components/app/AppFile'
import DemoPanel from '@/components/app/DemoPanel'
import ResetDemo from '@/components/app/ResetDemo'
import SourceBadge from '@/components/app/SourceBadge'
import { useStore } from '@/state/store'
import { STEPS, stepOf } from '@/state/flow'
import { IDENTITY_LABELS, BUSINESS_LABELS, PURPOSES, TIMELINES, STRUCTURES, labelOf } from '@/state/fields'
import { ANSWER_LABELS } from '@/engine/questions'
import { cadenceLabel } from '@/engine/banking'
import { PRODUCTS, offerTerms } from '@/engine/underwriting'
import { money, compactMoney, pct, signedPct, tenureLabel, monthLabel, formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'

const STATUS = {
  approved: { label: 'Prequalified', cls: 'bg-emerald-400/15 text-emerald-300 ring-emerald-400/30' },
  conditional: { label: 'Prequalified with conditions', cls: 'bg-amber-400/15 text-amber-300 ring-amber-400/30' },
  declined: { label: 'Declined', cls: 'bg-rose-400/15 text-rose-300 ring-rose-400/30' },
}

const ICON = {
  pass: <CheckCircle2 className="h-4 w-4 text-verified" />,
  caution: <AlertTriangle className="h-4 w-4 text-amber-500" />,
  fail: <XCircle className="h-4 w-4 text-rose-500" />,
}

const SECTIONS = [
  { id: 'principal', label: 'Principal', icon: UserRound },
  { id: 'business', label: 'Business', icon: Building2 },
  { id: 'assets', label: 'Assets', icon: Landmark },
  { id: 'pnl', label: 'P&L', icon: LineChartIcon },
  { id: 'underwriting', label: 'Underwriting', icon: Scale },
  { id: 'documents', label: 'Documents', icon: FileText },
]

const r = (label, value, source, via) => ({ label, value, source, via })
const tooltipStyle = { borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 12 }
const axisTick = { fontSize: 11, fill: '#64748B' }

// ── Building blocks ───────────────────────────────────────────────────────────

/** A lender-side section: dark header band in a bordered card, the same language as the borrower-side UW panel. */
function Section({ id, title, subtitle, icon: Icon, badge, children, empty }) {
  return (
    <section id={id} className="scroll-mt-20 overflow-hidden rounded-2xl border-2 border-ink bg-white shadow-card">
      <header className="flex flex-wrap items-center justify-between gap-3 bg-ink px-5 py-3.5 text-white">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10"><Icon className="h-4 w-4 text-brand-300" /></span>
          <div>
            <h2 className="text-[15px] font-semibold leading-tight">{title}</h2>
            {subtitle && <p className="text-xs text-slate-300">{subtitle}</p>}
          </div>
        </div>
        {badge}
      </header>
      <div className="p-5">
        {empty ? (
          <p className="flex items-center gap-2 rounded-xl border border-dashed border-slate-200 p-4 text-sm text-ink-muted">
            <Clock className="h-4 w-4 shrink-0" />{empty}
          </p>
        ) : children}
      </div>
    </section>
  )
}

function SubHead({ children }) {
  return <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">{children}</p>
}

/** Label / value rows, each tagged with its source. */
function DataRows({ rows, cols = 2 }) {
  return (
    <dl className={cn('grid gap-x-8', cols === 2 && 'md:grid-cols-2')}>
      {rows.map((x) => (
        <div key={x.label} className="flex items-start justify-between gap-3 border-b border-slate-100 py-2.5 text-sm">
          <dt className="shrink-0 text-ink-muted">{x.label}</dt>
          <dd className="flex min-w-0 items-center justify-end gap-2 text-right">
            <span className="break-words font-medium text-ink">{x.value}</span>
            {x.source && <SourceBadge source={x.source} via={x.via} lender iconOnly />}
          </dd>
        </div>
      ))}
    </dl>
  )
}

function Metric({ label, value, sub, tone }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3.5">
      <p className="text-[11px] font-medium text-ink-muted">{label}</p>
      <p className={cn('mt-0.5 text-lg font-semibold tracking-tight tabular', tone === 'bad' ? 'text-rose-600' : tone === 'warn' ? 'text-amber-600' : 'text-ink')}>{value}</p>
      {sub && <p className="text-[11px] text-ink-muted">{sub}</p>}
    </div>
  )
}

/** Header pill summarizing where a section's data came from. */
function SourcePills({ verified = 0, extracted = 0, provided = 0, text }) {
  return (
    <span className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
      {text && <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-emerald-300">{text}</span>}
      {verified > 0 && <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-emerald-300">{verified} verified</span>}
      {extracted > 0 && <span className="rounded-full bg-violet-400/15 px-2 py-0.5 text-violet-300">{extracted} extracted</span>}
      {provided > 0 && <span className="rounded-full bg-white/10 px-2 py-0.5 text-slate-300">{provided} from borrower</span>}
    </span>
  )
}

const countBy = (rows, source) => rows.filter((x) => x.source === source).length
const pillsFor = (rows) => <SourcePills verified={countBy(rows, 'verified')} extracted={countBy(rows, 'extracted')} provided={countBy(rows, 'provided')} />

// ── Page ──────────────────────────────────────────────────────────────────────

export default function Lender() {
  const store = useStore()
  const { state, scenario, decision, analysis, requirements, monthsInBusiness, jump } = store
  const [tab, setTab] = useState('principal')
  useAutoAssetReport()
  const ready = {
    principal: !!state.identity,
    business: !!state.business?.confirmed,
    assets: !!analysis,
    pnl: !!analysis,
    underwriting: !!decision,
    documents: !!requirements && !!state.bank,
  }
  const { counts, total } = useApplicationFile()
  const step = stepOf(state.screen)
  const live = state.funded
    ? 'Application complete'
    : step < 0
      ? 'Borrower hasn’t started'
      : `Live · borrower is on step ${step + 1} of ${STEPS.length} (${STEPS[step].label})`

  return (
    <div className="min-h-screen">
      <DemoBanner />
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Logo compact />
            <span className="text-sm font-semibold text-ink">Underwriter workspace</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/apply" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600">
              <ArrowLeft className="h-4 w-4" /> Borrower view
            </Link>
            <ResetDemo />
          </div>
        </div>
      </header>

      {/* Application summary */}
      <div className="bg-ink text-white">
        <div className="mx-auto max-w-6xl space-y-5 px-4 py-7 sm:px-6">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div className="space-y-2">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-brand-300"><Eye className="h-3.5 w-3.5" />Lender side · application file</p>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{scenario.business.legalName}</h1>
              <p className="text-sm text-slate-300">
                {scenario.business.industry} · {tenureLabel(monthsInBusiness)} in business · Principal: {scenario.applicant.firstName} {scenario.applicant.lastName}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {decision && <span className={cn('rounded-full px-2.5 py-1 text-xs font-semibold ring-1', STATUS[decision.status].cls)}>{STATUS[decision.status].label}</span>}
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-slate-200">
                  <span className={cn('h-2 w-2 rounded-full', step >= 0 ? 'bg-emerald-400' : 'bg-slate-500')} />{live}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-left sm:grid-cols-4 lg:text-right">
              <div><p className="text-xs text-slate-400">Annual revenue</p><p className="text-xl font-semibold tabular">{analysis ? money(analysis.annualizedRevenue) : '—'}</p></div>
              <div><p className="text-xs text-slate-400">Requested</p><p className="text-xl font-semibold tabular">{state.needs ? money(state.needs.amount) : '—'}</p></div>
              <div><p className="text-xs text-slate-400">Max offer</p><p className="text-xl font-semibold tabular">{decision?.maxOffer ? money(decision.maxOffer) : '—'}</p></div>
              <div><p className="text-xs text-slate-400">Pricing tier</p><p className="text-xl font-semibold">{decision && decision.status !== 'declined' ? decision.tier : '—'}</p></div>
            </div>
          </div>
          {total > 0 && (
            <div className="rounded-xl bg-white p-4 text-ink">
              <FileSummary counts={counts} total={total} audience="lender" />
              <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-slate-100 pt-3 text-xs text-ink-muted">
                <span className="flex items-center gap-1.5"><SourceBadge source="verified" lender iconOnly />Verified at the source</span>
                <span className="flex items-center gap-1.5"><SourceBadge source="extracted" lender iconOnly />AI-extracted from a document</span>
                <span className="flex items-center gap-1.5"><SourceBadge source="provided" lender iconOnly />Entered by the borrower</span>
                <span className="text-slate-400">Hover an icon for its source.</span>
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Section tabs */}
      <nav className="sticky top-8 z-30 border-b border-slate-200 bg-white/95 backdrop-blur" aria-label="Sections">
        <div role="tablist" className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 sm:px-6">
          {SECTIONS.map(({ id, label, icon: Icon }) => {
            const active = tab === id
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(id)}
                className={cn(
                  'relative inline-flex shrink-0 items-center gap-1.5 px-3.5 py-3.5 text-sm font-semibold transition',
                  active ? 'text-ink' : ready[id] ? 'text-ink-soft hover:text-ink' : 'text-slate-400 hover:text-ink-soft',
                )}
              >
                <Icon className={cn('h-4 w-4', active ? 'text-brand-600' : 'text-current')} />
                {label}
                {!ready[id] && <span className="h-1.5 w-1.5 rounded-full bg-slate-300" title="Not available yet" />}
                {active && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-brand-500" />}
              </button>
            )
          })}
        </div>
      </nav>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6" role="tabpanel">
        {tab === 'principal' && <PrincipalSection {...store} />}
        {tab === 'business' && <BusinessSection {...store} />}
        {tab === 'assets' && <AssetsSection {...store} />}
        {tab === 'pnl' && <PnlSection {...store} />}
        {tab === 'underwriting' && <UnderwritingSection {...store} onDecide={() => jump('decision')} />}
        {tab === 'documents' && <DocumentsSection {...store} />}
      </main>
      <DemoPanel />
    </div>
  )
}

// ── Principal ─────────────────────────────────────────────────────────────────
function PrincipalSection({ state, scenario, decision }) {
  if (!state.identity) {
    return <Section id="principal" title="Principal" icon={UserRound} empty="Available once the borrower verifies their phone (step 1)." />
  }
  const f = state.identity.fields
  const rows = [
    r('Name', `${f.firstName.value} ${f.lastName.value}`, f.firstName.source, f.firstName.via),
    ...['dob', 'phone', 'email', 'address'].map((k) => r(IDENTITY_LABELS[k], f[k].value, f[k].source, f[k].via)),
    r('Ownership', `Owner · ${scenario.applicant.ownershipPct}%`, 'verified', 'Ownership registry'),
    r('Title', scenario.applicant.title, 'verified', 'Business data provider'),
    ...(state.decisionReady ? [r('Contact consent (TCPA)', state.tcpaConsent ? 'Given' : 'Not given', 'provided', 'Borrower')] : []),
  ]
  const c = scenario.credit
  const band = c.score >= 720
    ? { label: 'Strong', tone: 'text-verified' }
    : c.score >= 660
      ? { label: 'Good', tone: 'text-brand-600' }
      : c.score >= 620
        ? { label: 'Fair', tone: 'text-amber-600' }
        : { label: 'Below minimum', tone: 'text-rose-600' }

  return (
    <Section id="principal" title="Principal" subtitle="Identity, ownership and personal credit" icon={UserRound} badge={pillsFor(rows)}>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div>
          <SubHead>Identity</SubHead>
          <DataRows rows={rows} cols={1} />
        </div>
        <div className="space-y-5">
          <div>
            <SubHead>Identity verification · Prove</SubHead>
            <ul className="space-y-2 text-sm">
              {['Phone possession (one-time code)', 'Carrier & line tenure', 'Identity record match', 'Watchlist & fraud screening'].map((x) => (
                <li key={x} className="flex items-center gap-2">
                  <Fingerprint className="h-4 w-4 text-verified" /><span className="text-ink">{x}</span>
                  <span className="ml-auto text-xs font-semibold text-verified">Pass</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-slate-200 p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-muted"><Gauge className="h-3.5 w-3.5" />Principal credit score (Experian soft pull)</p>
            {decision ? (
              <>
                <p className="mt-1 flex items-baseline gap-2"><span className="text-3xl font-semibold tabular text-ink">{c.score}</span><span className={cn('text-sm font-semibold', band.tone)}>{band.label}</span></p>
                <dl className="mt-3 space-y-1.5 text-sm">
                  <div className="flex justify-between"><dt className="text-ink-muted">Revolving utilization</dt><dd className="font-medium tabular">{pct(c.utilization)}</dd></div>
                  <div className="flex justify-between"><dt className="text-ink-muted">Derogatory marks</dt><dd className="font-medium tabular">{c.derogatories}</dd></div>
                  <div className="flex justify-between"><dt className="text-ink-muted">Inquiries (6 mo)</dt><dd className="font-medium tabular">{c.inquiries6mo}</dd></div>
                </dl>
                <SourceBadge source="verified" via="Experian soft pull (simulated)" lender className="mt-3" />
              </>
            ) : (
              <p className="mt-2 text-sm text-ink-muted">Pulled at submission, with the borrower’s consent.</p>
            )}
          </div>
        </div>
      </div>
    </Section>
  )
}

// ── Business ──────────────────────────────────────────────────────────────────
function BusinessSection({ state }) {
  if (!state.business?.confirmed) {
    return <Section id="business" title="Business" icon={Building2} empty="Available once the borrower confirms their business (step 2)." />
  }
  const f = state.business.fields
  const rows = ['legalName', 'dba', 'ein', 'entityType', 'stateOfFormation', 'established', 'status', 'address', 'industry', 'naics', 'employees', 'owners']
    .map((k) => r(BUSINESS_LABELS[k], f[k].value, f[k].source, f[k].via))
  const req = state.needs
    ? [
        r('Amount requested', money(state.needs.amount), 'provided', 'Borrower'),
        r('Purpose', labelOf(PURPOSES, state.needs.purpose), 'provided', 'Borrower'),
        r('Timeline', labelOf(TIMELINES, state.needs.timeline), 'provided', 'Borrower'),
        r('Preferred structure', labelOf(STRUCTURES, state.needs.structure), 'provided', 'Borrower'),
      ]
    : []
  return (
    <Section id="business" title="Business" subtitle="Registration, ownership and the financing request" icon={Building2} badge={pillsFor([...rows, ...req])}>
      <SubHead>Registration & profile</SubHead>
      <DataRows rows={rows} />
      {req.length > 0 && (
        <div className="mt-6">
          <SubHead>Financing request</SubHead>
          <DataRows rows={req} />
        </div>
      )}
    </Section>
  )
}

// ── Assets ────────────────────────────────────────────────────────────────────
function AssetsSection({ state, scenario, analysis: a }) {
  if (!a) return <Section id="assets" title="Assets" icon={Landmark} empty="Available once the borrower connects their bank (step 3)." />
  const accounts = scenario.banking.accounts
  const via = `Bank connection · ${state.bank.institution}`
  const balData = a.months.map((m) => ({ month: monthLabel(m.month), Balance: m.endBalance }))
  return (
    <Section
      id="assets"
      title="Assets"
      subtitle={`${state.bank.institution} · ${a.transactionCount.toLocaleString()} transactions over ${a.monthsOfData} months`}
      icon={Landmark}
      badge={<SourcePills text="Verified · bank connection" />}
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Metric label="Total deposit balances" value={money(accounts.reduce((s, x) => s + x.balance, 0))} sub={`${accounts.length} account${accounts.length > 1 ? 's' : ''}`} />
        <Metric label="Avg. month-end balance" value={money(a.avgBalance)} />
        <Metric label="Lowest month-end balance" value={money(a.lowBalance)} tone={a.lowBalance < 5000 ? 'warn' : undefined} />
        <Metric label="Returned items (90 days)" value={String(a.nsf.count90d)} sub={a.nsf.fees ? `${money(a.nsf.fees)} in fees` : 'None'} tone={a.nsf.count90d >= 4 ? 'bad' : a.nsf.count90d ? 'warn' : undefined} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div>
          <SubHead>Accounts</SubHead>
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {accounts.map((x) => (
              <li key={x.id} className="flex items-center justify-between gap-3 px-3.5 py-3 text-sm">
                <span>
                  <span className="block font-medium text-ink">{x.name} •••• {x.mask}</span>
                  <span className="block text-xs capitalize text-ink-muted">{x.type} · {scenario.business.legalName}</span>
                </span>
                <span className="font-semibold tabular text-ink">{money(x.balance)}</span>
              </li>
            ))}
          </ul>
          <SourceBadge source="verified" via={via} lender className="mt-2" />
        </div>
        <div>
          <SubHead>Month-end balance, operating account</SubHead>
          <div className="-ml-3 h-40">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={balData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} stroke="#EEF2F7" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tick={axisTick} interval={0} />
                <YAxis tickLine={false} axisLine={false} tick={axisTick} tickFormatter={(v) => compactMoney(v)} width={52} />
                <Tooltip formatter={(v) => money(v)} contentStyle={tooltipStyle} />
                <Line dataKey="Balance" stroke="#3B5FE6" strokeWidth={2} dot={false} type="monotone" />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="mt-6">
        <SubHead>Recurring obligations</SubHead>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-[11px] uppercase tracking-wide text-ink-muted">
              <tr>
                <th className="px-3.5 py-2 font-semibold">Payee</th><th className="px-3.5 py-2 font-semibold">Type</th><th className="px-3.5 py-2 font-semibold">Cadence</th>
                <th className="px-3.5 py-2 text-right font-semibold">Amount</th><th className="px-3.5 py-2 text-right font-semibold">Monthly</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {a.recurring.map((x) => (
                <tr key={x.id}>
                  <td className="px-3.5 py-2.5 font-medium text-ink">{x.displayName || x.merchant}</td>
                  <td className="px-3.5 py-2.5 capitalize text-ink-muted">
                    {x.category === 'lender' ? (
                      <span className="rounded bg-amber-50 px-1.5 py-0.5 text-xs font-semibold normal-case text-amber-700">
                        {x.ambiguous ? (ANSWER_LABELS[state.answers[`lender-${x.id}`]] || 'Financing (unconfirmed)') : 'Equipment financing'}
                      </span>
                    ) : x.category}
                  </td>
                  <td className="px-3.5 py-2.5 text-ink-muted">{cadenceLabel(x.cadence)}</td>
                  <td className="px-3.5 py-2.5 text-right tabular">{money(x.amount)}</td>
                  <td className="px-3.5 py-2.5 text-right font-semibold tabular">{money(x.monthly)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-6">
        <AssetReportPanel />
      </div>
    </Section>
  )
}

// ── P&L ───────────────────────────────────────────────────────────────────────
function PnlSection({ state, analysis: a, acceptedDocs, decision }) {
  if (!a) return <Section id="pnl" title="P&L" icon={LineChartIcon} empty="Available once the borrower connects their bank (step 3)." />
  const chartData = a.months.map((m) => ({ month: monthLabel(m.month), Deposits: m.deposits, Expenses: Math.round(m.operatingExpenses) }))
  const financialDocs = acceptedDocs.filter((d) => ['pnl', 'tax_return_business', 'balance_sheet', 'debt_schedule'].includes(d.type))
  const docRows = financialDocs.flatMap((d) => d.fills.map((x) => r(x.label, `${x.format === 'money' ? money(x.value) : x.value}${x.suffix || ''}`, 'extracted', d.title)))
  const discrepancies = acceptedDocs.flatMap((d) => d.discrepancies)

  return (
    <Section
      id="pnl"
      title="P&L"
      subtitle="Cash flow from bank data, reconciled to financial statements"
      icon={LineChartIcon}
      badge={<SourcePills text="Verified · bank connection" extracted={docRows.length} />}
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <Metric label="Annual revenue (bank)" value={compactMoney(a.annualizedRevenue)} sub={`${a.monthsOfData} mo annualized`} />
        <Metric label="Avg. monthly deposits" value={compactMoney(a.avgMonthlyDeposits)} />
        <Metric label="Operating cash flow" value={`${compactMoney(a.cadsMonthly)}/mo`} tone={a.cadsMonthly <= 0 ? 'bad' : undefined} />
        <Metric label="Existing debt service" value={a.existingDebtMonthly ? `${compactMoney(a.existingDebtMonthly)}/mo` : 'None'} />
        <Metric label="DSCR at request" value={decision ? (decision.metrics.cads > 0 ? `${decision.metrics.dscr.toFixed(2)}×` : 'Negative') : '—'} tone={decision && decision.metrics.dscr < 1.1 ? 'bad' : undefined} />
        <Metric label="Revenue pattern" value={a.seasonal ? 'Seasonal' : signedPct(a.quarterTrend)} sub={a.seasonal ? `Peak ${a.peakLabel}` : 'vs. prior quarter'} />
      </div>

      <div className="mt-6">
        <div className="flex items-center justify-between">
          <SubHead>Monthly deposits vs. operating expenses</SubHead>
          <SourceBadge source="verified" via={`Bank connection · ${state.bank.institution}`} lender className="mb-2.5" />
        </div>
        <div className="-ml-3 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke="#EEF2F7" />
              <XAxis dataKey="month" tickLine={false} axisLine={false} tick={axisTick} interval={0} />
              <YAxis tickLine={false} axisLine={false} tick={axisTick} tickFormatter={(v) => compactMoney(v)} width={52} />
              <Tooltip formatter={(v) => money(v)} contentStyle={tooltipStyle} />
              <Bar dataKey="Deposits" fill="#3B5FE6" radius={[4, 4, 0, 0]} maxBarSize={26} />
              <Line dataKey="Expenses" stroke="#0B1F33" strokeWidth={2} dot={false} type="monotone" />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="mt-6">
        <SubHead>From financial statements</SubHead>
        {docRows.length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-4 text-sm text-ink-muted">No financial statements were needed. Revenue and cash flow are verified directly from bank data.</p>
        ) : (
          <DataRows rows={docRows} />
        )}
      </div>

      {discrepancies.length > 0 && (
        <div className="mt-6">
          <SubHead>Reconciliation</SubHead>
          {discrepancies.map((x) => (
            <div key={x.id} className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-ink"><AlertTriangle className="h-4 w-4 text-amber-500" />{x.title}</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {x.compare.map((c) => (
                  <div key={c.label} className="rounded-lg bg-white p-3 ring-1 ring-slate-200">
                    <p className="text-[11px] text-ink-muted">{c.label}</p>
                    <p className="text-base font-semibold tabular text-ink">{money(c.value)}</p>
                    <SourceBadge source={c.source} via={c.via} lender className="mt-1" />
                  </div>
                ))}
                <div className="rounded-lg bg-white p-3 ring-1 ring-slate-200">
                  <p className="text-[11px] text-ink-muted">Borrower explanation</p>
                  <p className="text-sm font-medium text-ink">{x.options.find((o) => o.value === state.resolutions[x.id])?.label || 'Not resolved'}</p>
                  <SourceBadge source="provided" via="Borrower" lender className="mt-1" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Section>
  )
}

// ── Underwriting ──────────────────────────────────────────────────────────────
function UnderwritingSection({ state, decision, questions, onDecide }) {
  if (!decision) {
    return (
      <Section id="underwriting" title="Underwriting" icon={Scale}>
        <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-sm text-ink-muted"><Clock className="h-4 w-4" />The decision runs when the borrower submits (step 5).</p>
          <button type="button" onClick={onDecide} className="h-10 shrink-0 rounded-xl bg-ink px-4 text-sm font-semibold text-white">Fill in and decide</button>
        </div>
      </Section>
    )
  }
  const selected = state.offer && decision.offers.find((o) => o.id === state.offer.productId)
  const met = decision.factors.filter((f) => f.status === 'pass').length
  return (
    <Section
      id="underwriting"
      title="Underwriting"
      subtitle={`${met} of ${decision.factors.length} guidelines met · illustrative rules, not credit policy`}
      icon={Scale}
      badge={<span className={cn('rounded-full px-2.5 py-1 text-xs font-semibold ring-1', STATUS[decision.status].cls)}>{STATUS[decision.status].label}</span>}
    >
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-[11px] uppercase tracking-wide text-ink-muted">
            <tr><th className="px-3.5 py-2 font-semibold">Factor</th><th className="px-3.5 py-2 font-semibold">Value</th><th className="px-3.5 py-2 font-semibold">Guideline</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {decision.factors.map((f) => (
              <tr key={f.id} className="align-top">
                <td className="px-3.5 py-2.5">
                  <p className="flex items-start gap-2 font-medium text-ink"><span className="mt-0.5 shrink-0">{ICON[f.status]}</span>{f.label}</p>
                  <p className="pl-6 text-xs text-ink-muted">{f.explain.replace('from your connected account', 'from the connected account')}</p>
                </td>
                <td className="whitespace-nowrap px-3.5 py-2.5 font-semibold tabular text-ink">{f.value}</td>
                <td className="px-3.5 py-2.5 text-xs text-ink-muted">{f.threshold}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div>
          <SubHead>{decision.status === 'declined' ? 'Path to approval (shared with borrower)' : 'Conditions before funding'}</SubHead>
          {decision.status === 'declined' ? (
            <ol className="space-y-2 text-sm">
              {decision.improvements.map((m, i) => <li key={m.title}><span className="font-semibold text-ink">{i + 1}. {m.title}.</span> <span className="text-ink-muted">{m.detail}</span></li>)}
            </ol>
          ) : decision.conditions.length ? (
            <ul className="space-y-2 text-sm">
              {decision.conditions.map((c) => <li key={c} className="flex gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />{c}</li>)}
            </ul>
          ) : (
            <p className="text-sm text-ink-muted">Standard closing items only.</p>
          )}
        </div>
        <div>
          <SubHead>Offers</SubHead>
          {decision.offers.length === 0 ? (
            <p className="text-sm text-ink-muted">No offers. Application declined.</p>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {decision.offers.map((o) => {
                const isSel = selected?.id === o.id
                const amt = isSel ? state.offer.amount : o.amount
                const t = offerTerms(o, amt)
                return (
                  <li key={o.id} className={cn('flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm', isSel && 'bg-brand-50/60')}>
                    <span>
                      <span className="block font-medium text-ink">
                        {PRODUCTS[o.id].name}
                        {o.id === decision.recommended && <span className="ml-1.5 text-[11px] font-semibold text-brand-600">Recommended</span>}
                      </span>
                      <span className="block text-xs text-ink-muted">{pct(o.apr, 1)} · {o.revolving ? 'revolving' : `${o.months} mo`} · up to {money(o.max)}</span>
                    </span>
                    <span className="text-right">
                      <span className="block font-semibold tabular text-ink">{money(amt)}</span>
                      <span className="block text-xs tabular text-ink-muted">{money(t.payment)}/mo{isSel ? ' · selected' : ''}</span>
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>

      <div className="mt-6">
        <SubHead>Borrower explanations</SubHead>
        {questions.length === 0 ? (
          <p className="text-sm text-ink-muted">None needed. The data raised no questions.</p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {questions.map((q) => (
              <li key={q.id} className="rounded-xl border border-slate-200 p-3.5 text-sm">
                <p className="flex items-center gap-1.5 font-medium text-ink"><MessageSquareQuote className="h-4 w-4 text-ink-muted" />{q.title}</p>
                <p className="mt-1 text-xs text-ink-muted">Evidence: {q.evidence.join(' · ')}</p>
                <p className="mt-2 flex items-center gap-2"><SourceBadge source="provided" lender /><span className="font-medium text-ink">{ANSWER_LABELS[state.answers[q.id]] || 'Not answered'}</span></p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Section>
  )
}

// ── Documents ─────────────────────────────────────────────────────────────────
function DocumentsSection({ state, scenario, requirements, patch }) {
  if (!requirements || !state.bank) {
    return <Section id="documents" title="Documents" icon={FileText} empty="Requirements are set after the bank connection (step 4)." />
  }
  const { required, waived, shortCircuit } = requirements
  const received = required.filter((q) => state.docs[q.id]?.status === 'accepted').length
  const ar = state.assetReport
  return (
    <Section
      id="documents"
      title="Documents"
      subtitle={`${required.length} requested · ${waived.length} waived because the data came from a verified source`}
      icon={FileText}
      badge={required.length ? <SourcePills text={`${received} of ${required.length} received`} /> : null}
    >
      {shortCircuit && (
        <p className="mb-4 rounded-xl bg-slate-50 p-3.5 text-sm text-ink-muted">
          No documents requested: knockout factors were identified from retrieved data, so the borrower wasn’t asked for paperwork that couldn’t change the outcome.
        </p>
      )}
      {required.length > 0 && (
        <div className="space-y-3">
          {required.map((req) => {
            const d = state.docs[req.id]
            const doc = d?.status === 'accepted' ? scenario.documents.find((x) => x.id === d.sampleId) : null
            return (
              <div key={req.id} className="rounded-xl border border-slate-200">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 p-3.5">
                  <div>
                    <p className="font-semibold text-ink">{req.title}</p>
                    <p className="text-xs text-ink-muted">Why requested: {req.why}</p>
                  </div>
                  {doc ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-verified-bg px-2 py-0.5 text-[11px] font-semibold text-verified"><CheckCircle2 className="h-3 w-3" />Received</span>
                  ) : (
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">Pending</span>
                  )}
                </div>
                {doc && (
                  <div className="grid gap-4 p-3.5 lg:grid-cols-2">
                    <div>
                      <p className="flex flex-wrap items-center gap-2 text-sm">
                        <ScanText className="h-4 w-4 text-extracted" /><span className="font-medium text-ink">{doc.classification.label}</span>
                        <span className="rounded-full bg-extracted-bg px-2 py-0.5 text-[11px] font-semibold text-extracted">{pct(doc.classification.confidence)} confidence</span>
                      </p>
                      <p className="mt-0.5 text-xs text-ink-muted">{doc.fileName} · {doc.pages} page{doc.pages > 1 ? 's' : ''} · {doc.classification.detail}</p>
                      <dl className="mt-3 divide-y divide-slate-100 text-sm">
                        {doc.fields.map((x) => (
                          <div key={x.key} className="flex items-start justify-between gap-3 py-1.5">
                            <dt><span className="text-ink-soft">{x.label}</span><span className="block text-[11px] text-ink-muted">{x.ref}</span></dt>
                            <dd className="font-semibold tabular text-ink">{x.format === 'money' ? money(x.value) : x.value}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                    <div>
                      <SubHead>Validation</SubHead>
                      <ul className="space-y-2 text-sm">
                        {doc.validations.map((v) => (
                          <li key={v.label} className="flex gap-2">
                            {v.status === 'pass' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-verified" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />}
                            <span><span className="text-ink">{v.label}</span>{v.detail && <span className="block text-xs text-ink-muted">{v.detail}</span>}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
      <div className={cn((required.length > 0 || shortCircuit) && 'mt-6')}>
        <SubHead>Generated automatically</SubHead>
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ink text-white"><FileText className="h-5 w-5" /></span>
            <div>
              <p className="font-semibold text-ink">Asset Report · {scenario.business.legalName}</p>
              <p className="text-xs text-ink-muted">
                {ar?.source === 'plaid' ? 'Plaid Sandbox' : 'Simulated'} · from the bank connection · no borrower upload
                {ar?.status === 'ready' && ar.created ? ` · generated ${formatDate(ar.created)}` : ''}
              </p>
            </div>
          </div>
          {ar?.status === 'ready' && ar.source === 'plaid' ? (
            <span className="flex items-center gap-3">
              <button type="button" onClick={() => patch({ assetReport: null })} className="text-xs font-semibold text-ink-muted hover:text-ink">Regenerate</button>
              <AssetReportPdfButton report={ar} />
            </span>
          ) : ar?.status === 'ready' ? (
            <span className="text-xs text-ink-muted">PDF available on the Netlify deployment (Plaid Sandbox)</span>
          ) : ar?.status === 'generating' ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted"><Loader2 className="h-3.5 w-3.5 animate-spin" />Generating…</span>
          ) : (
            <span className="flex flex-col items-start gap-1 sm:items-end">
              <button type="button" onClick={() => patch({ assetReport: null })} className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-4 text-sm font-semibold text-white transition hover:bg-[#13304d]">
                <FileText className="h-4 w-4" /> Generate Asset Report
              </button>
              {ar?.status === 'error' && <span className="text-xs text-rose-700">Last attempt failed: {ar.error}</span>}
            </span>
          )}
        </div>
      </div>

      <div className="mt-6">
        <SubHead>Not requested</SubHead>
        <ul className="grid gap-2 md:grid-cols-3">
          {waived.map((w) => (
            <li key={w.title} className="rounded-xl bg-slate-50 p-3 text-sm">
              <p className="flex items-center gap-1.5 font-medium text-ink"><CircleSlash className="h-3.5 w-3.5 text-verified" />{w.title}</p>
              <p className="mt-0.5 text-xs text-ink-muted">{w.why.replace(/^Your /, 'The borrower’s ').replace(/ your /g, ' the borrower’s ')}</p>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  )
}
