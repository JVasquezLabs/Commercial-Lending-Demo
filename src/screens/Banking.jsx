import { useState } from 'react'
import { motion } from 'framer-motion'
import { Landmark, Lock, Eye, Zap, CheckCircle2, AlertTriangle, Info, HelpCircle, XCircle, ChevronDown, Loader2 } from 'lucide-react'
import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import { Screen, ScreenHeader, Actions, PrimaryButton, Card } from '@/components/app/Screen'
import DemoHint from '@/components/app/DemoHint'
import Processing from '@/components/app/Processing'
import SourceBadge from '@/components/app/SourceBadge'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { useStore, useDelay } from '@/state/store'
import { bankingInsights, cadenceLabel } from '@/engine/banking'
import { money, money2, compactMoney, signedPct, monthLabel, formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { connectWithPlaid } from '@/services/plaid'
import { bankingFromPlaid } from '@/engine/plaidBanking'

// ── Bank connect ──────────────────────────────────────────────────────────────
export function Bank() {
  const { state, scenario, firstName, next, patch } = useStore()
  const [open, setOpen] = useState(false)
  const [retrieving, setRetrieving] = useState(false)
  const [plaidBusy, setPlaidBusy] = useState(false)
  const [plaidError, setPlaidError] = useState('')
  const b = scenario.banking
  const live = state.bankMode === 'plaid'

  const connect = async () => {
    if (!live) return setOpen(true)
    setPlaidError('')
    setPlaidBusy(true)
    try {
      const analyze = !!state.plaidAnalysis
      const res = await connectWithPlaid({ scenarioId: scenario.id, withTransactions: analyze })
      const acct = res.accounts.find((a) => a.subtype === 'checking') || res.accounts[0]
      // Optional: build the bank analysis from Plaid's transactions. Null means not
      // enough data came back, and the app keeps using the scenario's numbers.
      const plaidBanking = analyze && res.scenarioLoaded ? bankingFromPlaid(res, scenario) : null
      patch({
        bank: {
          institution: res.institutionName,
          accountMask: acct?.mask || '0000',
          accountName: acct?.name || 'Checking',
          plaidBanking,
          live: {
            accounts: res.accounts,
            owners: res.owners || [],
            scenarioLoaded: !!res.scenarioLoaded,
            analysisRequested: analyze,
            transactionsReturned: res.transactions?.length || 0,
          },
        },
      })
      setRetrieving(true)
    } catch (err) {
      if (!err.cancelled) setPlaidError(`${err.message} Using the simulated connection instead.`)
      if (!err.cancelled) setOpen(true)
    } finally {
      setPlaidBusy(false)
    }
  }

  if (retrieving) {
    return (
      <Screen>
        <ScreenHeader eyebrow="Step 3 · Banking" title={`Analyzing ${state.bank.institution}`} />
        <Processing
          provider="Bank data · simulated (Plaid-style)"
          title="Reading 12 months of activity"
          subtitle="This replaces the bank statements most lenders ask for."
          steps={[
            { label: 'Retrieving transactions', detail: `${b.transactionCount.toLocaleString()} transactions across ${b.months.length} months`, ms: 1200 },
            { label: 'Categorizing deposits and expenses', detail: 'Card sales, customer payments, payroll, rent, suppliers', ms: 1100 },
            { label: 'Detecting recurring payments', detail: 'Including payments to other lenders', ms: 1000 },
            { label: 'Calculating cash flow and trends', detail: 'Monthly revenue, balances and volatility', ms: 900 },
          ]}
          onDone={() => next()}
        />
      </Screen>
    )
  }

  return (
    <Screen>
      <ScreenHeader eyebrow="Step 3 · Banking" title={`Skip the bank statements, ${firstName}`}>
        Connect your business account and we’ll read 12 months of activity directly. Most lenders would ask you to download and upload statements instead.
      </ScreenHeader>
      <Card className="space-y-4">
        {[
          { icon: Zap, title: 'Seconds, not hours', body: 'No PDFs to find, download or upload.' },
          { icon: Eye, title: 'Read-only', body: 'We can see transactions. We can’t move money.' },
          { icon: Lock, title: 'We never see your login', body: 'You sign in with your bank, not with us.' },
        ].map(({ icon: Icon, title, body }) => (
          <div key={title} className="flex gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50"><Icon className="h-4 w-4 text-brand-600" /></span>
            <div>
              <p className="text-sm font-semibold text-ink">{title}</p>
              <p className="text-sm text-ink-muted">{body}</p>
            </div>
          </div>
        ))}
      </Card>
      {live ? (
        <DemoHint>
          Live mode: real Plaid Link opens in <span className="font-semibold">Sandbox</span>. Pick a non-OAuth test bank (e.g. First Platypus Bank) and sign in with <span className="font-mono font-semibold">user_good</span> / <span className="font-mono font-semibold">pass_good</span>. If Plaid asks for a code, use <span className="font-mono font-semibold">1234</span>. We then load {scenario.business.dba}’s business accounts from its Plaid test user.
        </DemoHint>
      ) : (
        <DemoHint>This opens a simulated Plaid-style connection. You’ll pick a fictional bank and use demo credentials shown on screen.</DemoHint>
      )}
      {plaidError && <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">{plaidError}</p>}
      <Actions>
        <PrimaryButton loading={plaidBusy} onClick={connect}>Connect my bank</PrimaryButton>
      </Actions>
      <BankLinkModal
        open={open}
        onOpenChange={setOpen}
        onConnected={(bank) => {
          setOpen(false)
          patch({ bank })
          setRetrieving(true)
        }}
      />
    </Screen>
  )
}

const BANKS = [
  { id: 'first-harbor', name: 'First Harbor Bank', color: '#0E7490' },
  { id: 'summit-national', name: 'Summit National Bank', color: '#4338CA' },
  { id: 'lone-star', name: 'Lone Star Community Bank', color: '#B45309' },
  { id: 'pinecrest', name: 'Pinecrest Credit Union', color: '#15803D' },
  { id: 'meridian', name: 'Meridian Trust', color: '#9F1239' },
  { id: 'atlas', name: 'Atlas Federal', color: '#334155' },
]

function BankLinkModal({ open, onOpenChange, onConnected }) {
  const { scenario } = useStore()
  const delay = useDelay()
  const [stage, setStage] = useState('consent') // consent | pick | login | connecting | account
  const [bank, setBank] = useState(null)
  const [creds, setCreds] = useState({ user: '', pass: '' })
  const [account, setAccount] = useState(scenario.banking.accounts[0].id)
  const [error, setError] = useState('')
  const suggested = scenario.banking.institution.id
  const accounts = scenario.banking.accounts

  const reset = () => {
    setStage('consent')
    setBank(null)
    setCreds({ user: '', pass: '' })
    setError('')
  }

  const login = async () => {
    if (creds.user !== 'user_good' || creds.pass !== 'pass_good') {
      setError('Those credentials didn’t work. Use the demo credentials below.')
      return
    }
    setError('')
    setStage('connecting')
    await delay(1600)
    setStage('account')
  }

  const finish = () => {
    const acct = accounts.find((a) => a.id === account)
    onConnected({ institution: bank.name, accountMask: acct.mask, accountName: acct.name })
    reset()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) reset() }}>
      <DialogContent className="max-w-[400px] gap-0 overflow-hidden rounded-2xl p-0">
        <div className="flex items-center justify-center gap-2 border-b border-slate-100 py-3 text-xs font-semibold text-ink-muted">
          <Lock className="h-3 w-3" /> Simulated Plaid Link · Demo
        </div>
        <div className="p-6">
          {stage === 'consent' && (
            <div className="space-y-5">
              <div className="flex items-center justify-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-ink text-white"><Landmark className="h-6 w-6" /></span>
              </div>
              <DialogTitle className="text-center text-xl font-semibold">Commercial Lending Demo uses Plaid to connect your account</DialogTitle>
              <DialogDescription className="sr-only">Consent to a simulated bank connection.</DialogDescription>
              <ul className="space-y-3 text-sm text-ink-soft">
                <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-verified" />Connect in seconds with read-only access</li>
                <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-verified" />Your credentials are never shared with the lender</li>
              </ul>
              <button type="button" onClick={() => setStage('pick')} className="h-12 w-full rounded-xl bg-ink font-semibold text-white">Continue</button>
            </div>
          )}

          {stage === 'pick' && (
            <div className="space-y-4">
              <DialogTitle className="text-lg font-semibold">Select your bank</DialogTitle>
              <DialogDescription className="sr-only">Choose a fictional bank.</DialogDescription>
              <div className="grid grid-cols-2 gap-2.5">
                {BANKS.map((bk) => (
                  <button
                    key={bk.id}
                    type="button"
                    onClick={() => { setBank(bk); setStage('login') }}
                    className={cn('relative flex flex-col items-start gap-2 rounded-xl border p-3 text-left text-sm font-semibold text-ink transition hover:border-brand-300', bk.id === suggested ? 'border-brand-400 ring-1 ring-brand-400' : 'border-slate-200')}
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg text-white" style={{ background: bk.color }}><Landmark className="h-4 w-4" /></span>
                    {bk.name}
                    {bk.id === suggested && <span className="absolute right-2 top-2 rounded bg-brand-50 px-1.5 text-[10px] font-semibold text-brand-700">Suggested</span>}
                  </button>
                ))}
              </div>
              <DemoHint>All banks are fictional. “Suggested” is the one in this scenario’s story.</DemoHint>
            </div>
          )}

          {stage === 'login' && bank && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg text-white" style={{ background: bank.color }}><Landmark className="h-5 w-5" /></span>
                <DialogTitle className="text-lg font-semibold">Log in to {bank.name}</DialogTitle>
              </div>
              <DialogDescription className="text-sm text-ink-muted">Enter your online banking credentials.</DialogDescription>
              <input className="field-input" placeholder="Username" autoComplete="off" value={creds.user} onChange={(e) => setCreds({ ...creds, user: e.target.value })} />
              <input className="field-input" placeholder="Password" type="password" autoComplete="off" value={creds.pass} onChange={(e) => setCreds({ ...creds, pass: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && login()} />
              {error && <p className="text-sm font-medium text-destructive">{error}</p>}
              <DemoHint action="Autofill" onAction={() => setCreds({ user: 'user_good', pass: 'pass_good' })}>
                Use <span className="font-mono font-semibold">user_good</span> / <span className="font-mono font-semibold">pass_good</span>. Never enter real credentials.
              </DemoHint>
              <button type="button" onClick={login} className="h-12 w-full rounded-xl bg-ink font-semibold text-white">Submit</button>
            </div>
          )}

          {stage === 'connecting' && (
            <div className="flex flex-col items-center gap-4 py-10 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
              <DialogTitle className="text-base font-semibold">Connecting to {bank?.name}…</DialogTitle>
              <DialogDescription className="text-sm text-ink-muted">Securely verifying your credentials.</DialogDescription>
            </div>
          )}

          {stage === 'account' && (
            <div className="space-y-4">
              <DialogTitle className="text-lg font-semibold">Which account do you use for the business?</DialogTitle>
              <DialogDescription className="text-sm text-ink-muted">Choose your main operating account.</DialogDescription>
              <div className="space-y-2">
                {accounts.map((a) => (
                  <button key={a.id} type="button" data-selected={account === a.id} onClick={() => setAccount(a.id)} className="choice justify-between">
                    <span>
                      <span className="block text-sm font-semibold text-ink">{a.name}</span>
                      <span className="block text-xs text-ink-muted">•••• {a.mask}</span>
                    </span>
                    <span className="text-sm font-semibold tabular text-ink">{money(a.balance)}</span>
                  </button>
                ))}
              </div>
              <button type="button" onClick={finish} className="h-12 w-full rounded-xl bg-ink font-semibold text-white">Connect account</button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ── Banking summary ───────────────────────────────────────────────────────────
const TONE = {
  good: { icon: CheckCircle2, cls: 'text-verified' },
  info: { icon: Info, cls: 'text-brand-500' },
  ask: { icon: HelpCircle, cls: 'text-amber-500' },
  warn: { icon: AlertTriangle, cls: 'text-amber-500' },
  bad: { icon: XCircle, cls: 'text-rose-500' },
}

export function BankSummary() {
  const { state, analysis: a, firstName, questions, next } = useStore()
  const [showTx, setShowTx] = useState(false)
  const insights = bankingInsights(a)
  const { scenario } = useStore()
  const via = `Bank connection · ${state.bank.institution}`
  const chartData = a.months.map((m) => ({ month: monthLabel(m.month), Deposits: m.deposits, Expenses: Math.round(m.operatingExpenses), Balance: m.endBalance }))

  const kpis = [
    { label: 'Avg. monthly revenue', value: money(a.avgMonthlyDeposits) },
    { label: `Revenue, last ${a.monthsOfData} mo`, value: compactMoney(a.totalDeposits) },
    { label: 'Current balance', value: money(a.currentBalance) },
    { label: a.seasonal ? 'Revenue pattern' : 'Last quarter', value: a.seasonal ? 'Seasonal' : signedPct(a.quarterTrend) },
    { label: 'Existing debt', value: a.existingDebtMonthly ? `${money(a.existingDebtMonthly)}/mo` : 'None' },
    { label: 'Returned items (90d)', value: String(a.nsf.count90d) },
  ]

  return (
    <Screen>
      <ScreenHeader eyebrow="Step 3 · Banking" title={`Here’s what your bank data shows, ${firstName}`}>
        From {a.transactionCount.toLocaleString()} transactions in your {state.bank.accountName} (•••• {state.bank.accountMask}). Nothing to type in.
      </ScreenHeader>

      {state.bank.live && <LivePlaidCard live={state.bank.live} institution={state.bank.institution} scenario={scenario} fromPlaid={a.source === 'plaid'} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-xl bg-white p-3.5 ring-1 ring-slate-200">
            <p className="text-[11px] font-medium text-ink-muted">{k.label}</p>
            <p className="mt-1 text-lg font-semibold tracking-tight text-ink tabular">{k.value}</p>
          </div>
        ))}
      </div>

      <Card className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-ink">Monthly deposits vs. operating expenses</p>
            <p className="text-xs text-ink-muted">{monthLabel(a.months[0].month, true)} – {monthLabel(a.months.at(-1).month, true)}</p>
          </div>
          <SourceBadge source="verified" via={via} />
        </div>
        <div className="h-56 -ml-3">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke="#EEF2F7" />
              <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#64748B' }} interval={0} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#64748B' }} tickFormatter={(v) => compactMoney(v)} width={52} />
              <Tooltip formatter={(v) => money(v)} contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 12 }} />
              <Bar dataKey="Deposits" fill="#3B5FE6" radius={[4, 4, 0, 0]} maxBarSize={22} />
              <Line dataKey="Expenses" stroke="#0B1F33" strokeWidth={2} dot={false} type="monotone" />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <div className="flex gap-4 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-brand-500" />Deposits</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-3 bg-ink" />Operating expenses</span>
        </div>
      </Card>

      <Card className="space-y-4">
        <p className="text-sm font-semibold text-ink">What stands out</p>
        <ul className="space-y-3.5">
          {insights.map((i) => {
            const T = TONE[i.tone]
            return (
              <motion.li key={i.title} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="flex gap-3">
                <T.icon className={cn('mt-0.5 h-4 w-4 shrink-0', T.cls)} />
                <div>
                  <p className="text-sm font-medium text-ink">{i.title}</p>
                  <p className="text-[13px] text-ink-muted">{i.detail}</p>
                </div>
              </motion.li>
            )
          })}
        </ul>
      </Card>

      <Card className="space-y-3">
        <p className="text-sm font-semibold text-ink">Recurring payments</p>
        <ul className="divide-y divide-slate-100">
          {a.recurring.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">{r.displayName || titleCase(r.merchant)}</p>
                <p className="text-xs capitalize text-ink-muted">{r.category === 'lender' ? (r.ambiguous ? 'Possible financing' : 'Equipment financing') : r.category} · {cadenceLabel(r.cadence)}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold tabular text-ink">{money(r.amount)}</p>
                {r.category === 'lender' && r.ambiguous && <p className="text-[11px] font-semibold text-amber-600">We’ll ask you</p>}
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="py-3">
        <button type="button" onClick={() => setShowTx((s) => !s)} className="flex w-full items-center justify-between py-1 text-sm font-semibold text-ink">
          Recent transactions
          <ChevronDown className={cn('h-4 w-4 transition', showTx && 'rotate-180')} />
        </button>
        {showTx && (
          <ul className="mt-2 divide-y divide-slate-100">
            {(state.bank.plaidBanking || scenario.banking).transactions.map((t, i) => (
              <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className={cn('truncate font-medium', t.flag === 'lender' ? 'text-amber-700' : t.flag === 'nsf' ? 'text-rose-600' : 'text-ink')}>{t.desc}</p>
                  <p className="text-xs text-ink-muted">{formatDate(t.date, { month: 'short', day: 'numeric' })} · {t.category}</p>
                </div>
                <span className={cn('shrink-0 font-semibold tabular', t.amount > 0 ? 'text-verified' : 'text-ink')}>{t.amount > 0 ? '+' : ''}{money2(t.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Actions note={questions.length ? `${questions.length} quick question${questions.length > 1 ? 's' : ''} next, about what we found.` : undefined}>
        <PrimaryButton onClick={() => next()}>Continue</PrimaryButton>
      </Actions>
    </Screen>
  )
}

function LivePlaidCard({ live, institution, scenario, fromPlaid }) {
  const custom = live.scenarioLoaded
  return (
    <Card className="space-y-4 border-brand-200">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-ink">Connected through Plaid Sandbox</p>
          <p className="text-xs text-ink-muted">{institution} · live response from Plaid’s test environment</p>
        </div>
        <SourceBadge source="verified" via="Plaid Sandbox" />
      </div>
      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
        {live.accounts.slice(0, 4).map((a) => (
          <li key={`${a.name}-${a.mask}`} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
            <span className="min-w-0">
              <span className="block truncate font-medium text-ink">{a.name}</span>
              <span className="block text-xs capitalize text-ink-muted">{a.subtype || a.type} · •••• {a.mask}</span>
            </span>
            <span className="shrink-0 font-semibold tabular text-ink">{a.balance == null ? '—' : money(a.balance)}</span>
          </li>
        ))}
      </ul>
      {live.owners?.length > 0 && (
        <p className="text-xs text-ink-muted"><span className="font-semibold text-ink-soft">Account holders (from Plaid):</span> {live.owners.join(' · ')}</p>
      )}
      <div className="flex gap-3 rounded-xl bg-slate-50 p-3.5 text-[13px] leading-relaxed text-ink-soft">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
        {custom ? (
          <p>
            <span className="font-semibold text-ink">How this works: </span>
            You signed in through real Plaid Link with Plaid’s generic Sandbox login. We then loaded {scenario.business.dba}’s accounts and owners from a Plaid test user built from this scenario’s synthetic data, so what you see came back from Plaid’s API.{' '}
            {fromPlaid
              ? `The analysis below is calculated from the ${live.transactionsReturned} transactions Plaid returned.`
              : live.analysisRequested
                ? 'Plaid didn’t return enough transaction history in time, so the analysis below uses the scenario’s numbers.'
                : 'The cash-flow analysis below uses the same synthetic history.'}
          </p>
        ) : (
          <p>
            <span className="font-semibold text-ink">Why these look like personal accounts: </span>
            We couldn’t load {scenario.business.dba}’s Plaid test user, so these are the generic consumer-style accounts from your Plaid Link login. The analysis below still uses this scenario’s synthetic business history.
          </p>
        )}
      </div>
    </Card>
  )
}

const titleCase = (s) => s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\bLlc\b/, 'LLC')

// ── Adaptive questions ────────────────────────────────────────────────────────
export function Questions() {
  const { state, questions, firstName, next } = useStore()
  const [answers, setAnswers] = useState(() => Object.fromEntries(questions.map((q) => [q.id, state.answers[q.id]])))
  const complete = questions.every((q) => answers[q.id])

  return (
    <Screen>
      <ScreenHeader eyebrow="Step 3 · Banking" title={`${questions.length === 1 ? 'One quick question' : `${questions.length} quick questions`}, ${firstName}`}>
        Your bank data raised {questions.length === 1 ? 'something' : 'a few things'} we can’t answer on our own. Your answers decide what we ask for next.
      </ScreenHeader>
      {questions.map((q, idx) => (
        <Card key={q.id} className="space-y-4">
          <div>
            <p className="text-xs font-semibold text-ink-muted">Question {idx + 1} of {questions.length}</p>
            <h2 className="mt-1 text-lg font-semibold text-ink">{q.title}</h2>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Why we’re asking <SourceBadge source="verified" via="Bank connection" />
            </p>
            <ul className="space-y-1 text-sm text-ink">
              {q.evidence.map((e) => <li key={e} className="tabular">• {e}</li>)}
            </ul>
            <p className="mt-2 text-[13px] leading-relaxed text-ink-muted">{q.why}</p>
          </div>
          <div className="space-y-2" role="radiogroup" aria-label={q.title}>
            {q.options.map((o) => (
              <button key={o.value} type="button" role="radio" aria-checked={answers[q.id] === o.value} data-selected={answers[q.id] === o.value} onClick={() => setAnswers({ ...answers, [q.id]: o.value })} className="choice py-3 text-sm font-medium text-ink">
                <span className={cn('flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2', answers[q.id] === o.value ? 'border-brand-500' : 'border-slate-300')}>
                  {answers[q.id] === o.value && <span className="h-2 w-2 rounded-full bg-brand-500" />}
                </span>
                {o.label}
              </button>
            ))}
          </div>
        </Card>
      ))}
      <Actions>
        <PrimaryButton disabled={!complete} onClick={() => next({ answers: { ...state.answers, ...answers } })}>Continue</PrimaryButton>
      </Actions>
    </Screen>
  )
}
