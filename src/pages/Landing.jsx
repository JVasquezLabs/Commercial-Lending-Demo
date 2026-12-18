import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, BriefcaseBusiness, Search, CheckCheck, MessageCircleQuestion, Fingerprint, Building2, Landmark, ScanText, Gauge, Scale, FlaskConical } from 'lucide-react'
import Logo from '@/components/app/Logo'
import SourceBadge from '@/components/app/SourceBadge'
import { DemoBanner } from '@/components/app/AppShell'
import { SCENARIO_LIST } from '@/scenarios'
import { STEPS } from '@/state/flow'
import { money, tenureLabel, monthsBetween } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useStore } from '@/state/store'
import ResetDemo from '@/components/app/ResetDemo'

const ACCENT = {
  emerald: { dot: 'bg-emerald-500', text: 'text-emerald-700', bg: 'bg-emerald-50' },
  amber: { dot: 'bg-amber-500', text: 'text-amber-700', bg: 'bg-amber-50' },
  rose: { dot: 'bg-rose-500', text: 'text-rose-700', bg: 'bg-rose-50' },
}

const fade = { initial: { opacity: 0, y: 16 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.15 }, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } }

function HeroFile() {
  const rows = [
    ['Legal name', 'Harborline Coffee Roasters LLC', 'verified', 'Secretary of State'],
    ['Owners', 'Maya Chen 60% · Daniel Ortiz 40%', 'verified', 'Ownership registry'],
    ['Avg. monthly revenue', '$201,658', 'verified', 'Bank connection'],
    ['Existing debt', 'None found', 'verified', 'Bank connection'],
    ['2025 gross receipts', '$2,318,400', 'extracted', 'Form 1065, line 1c'],
    ['Amount requested', '$250,000', 'provided', 'Borrower'],
  ]
  return (
    <div className="card-surface relative overflow-hidden p-5 shadow-lift">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-ink">Application file</p>
        <span className="text-xs font-medium text-ink-muted">16 of 20 fields filled for you</span>
      </div>
      <div className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div className="w-[65%] bg-verified" />
        <div className="w-[15%] bg-extracted" />
        <div className="w-[20%] bg-slate-400" />
      </div>
      <dl className="mt-4 divide-y divide-slate-100">
        {rows.map(([k, v, s, via], i) => (
          <motion.div key={k} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.12 }} className="flex items-center justify-between gap-3 py-2.5">
            <div className="min-w-0">
              <dt className="text-[11px] text-ink-muted">{k}</dt>
              <dd className="truncate text-sm font-medium text-ink">{v}</dd>
            </div>
            <SourceBadge source={s} via={via} />
          </motion.div>
        ))}
      </dl>
    </div>
  )
}

export default function Landing() {
  const { state, scenario } = useStore()
  const inProgress = state.screen !== 'overview' || !!state.identity
  const startHref = inProgress ? '/apply' : '/apply?scenario=healthy'
  const startLabel = inProgress ? `Resume ${scenario.applicant.firstName}’s demo` : 'Start the demo'
  return (
    <div className="min-h-screen bg-white">
      <DemoBanner />
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <div className="flex items-center gap-2">
            <Link to="/lender" className="hidden h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-ink transition hover:bg-slate-50 sm:inline-flex">
              <BriefcaseBusiness className="h-4 w-4" /> Lender view
            </Link>
            {inProgress && <ResetDemo />}
            <Link to={startHref} className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-4 text-sm font-semibold text-white transition hover:bg-[#13304d]">
              {inProgress ? 'Resume' : 'Start the demo'} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_70%_20%,#E6EDFF_0%,rgba(255,255,255,0)_70%)]" />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:py-24">
          <motion.div {...fade} className="space-y-6">
            <p className="eyebrow">AI-native commercial lending · working prototype</p>
            <h1 className="text-balance text-4xl font-semibold leading-[1.08] tracking-tight text-ink sm:text-5xl">
              Small business financing that does the paperwork for you.
            </h1>
            <p className="max-w-xl text-pretty text-lg leading-relaxed text-ink-muted">
              Most loan applications ask owners to retype what already exists elsewhere. This one retrieves it, asks the borrower to confirm, and only asks for what’s genuinely missing. Then it explains every decision.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link to={startHref} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-ink px-6 font-semibold text-white transition hover:bg-[#13304d]">
                {startLabel} <ArrowRight className="h-4 w-4" />
              </Link>
              <a href="#scenarios" className="inline-flex h-12 items-center justify-center rounded-xl border border-slate-200 px-6 font-semibold text-ink transition hover:bg-slate-50">
                Choose a scenario
              </a>
            </div>
            <Link to="/lender" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700">
              <BriefcaseBusiness className="h-4 w-4" /> Or see the lender’s side: the underwriter view with a Plaid Asset Report
            </Link>
            <p className="flex items-center gap-2 text-sm text-ink-muted"><FlaskConical className="h-4 w-4 text-amber-500" />Synthetic data and simulated integrations. Nothing leaves your browser.</p>
          </motion.div>
          <motion.div {...fade} transition={{ ...fade.transition, delay: 0.15 }}>
            <HeroFile />
          </motion.div>
        </div>
      </section>

      {/* Principle */}
      <section className="border-y border-slate-100 bg-[#FAFBFE]">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <motion.div {...fade} className="max-w-2xl space-y-3">
            <p className="eyebrow">The principle</p>
            <h2 className="text-3xl font-semibold tracking-tight text-ink">Never ask for what we can find.</h2>
          </motion.div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              { icon: Search, title: 'Retrieve', body: 'Identity, business registration, ownership, 12 months of bank activity and document contents come from the source, not the keyboard.' },
              { icon: CheckCheck, title: 'Confirm', body: 'Borrowers review what we found and correct anything that’s off. Every field shows whether it was verified, extracted or provided.' },
              { icon: MessageCircleQuestion, title: 'Ask only what’s missing', body: 'Questions and document requests adapt to the data. A clean file gets zero follow-ups. A complex one gets exactly the right ones.' },
            ].map(({ icon: Icon, title, body }, i) => (
              <motion.div key={title} {...fade} transition={{ ...fade.transition, delay: i * 0.08 }} className="card-surface p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50"><Icon className="h-5 w-5 text-brand-600" /></span>
                <h3 className="mt-4 text-lg font-semibold text-ink">{title}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-ink-muted">{body}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Journey */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <motion.div {...fade} className="max-w-2xl space-y-3">
          <p className="eyebrow">The borrower journey</p>
          <h2 className="text-3xl font-semibold tracking-tight text-ink">Five steps, about five minutes.</h2>
        </motion.div>
        <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((s, i) => (
            <motion.li key={s.id} {...fade} transition={{ ...fade.transition, delay: i * 0.06 }} className="relative rounded-2xl border border-slate-200 p-5">
              <span className={cn('flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold', i === STEPS.length - 1 ? 'bg-brand-500 text-white' : 'bg-brand-50 text-brand-700')}>{i + 1}</span>
              <h3 className="mt-4 font-semibold text-ink">{s.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">{s.blurb}</p>
            </motion.li>
          ))}
        </ol>
      </section>

      {/* Scenarios */}
      <section id="scenarios" className="scroll-mt-20 border-t border-slate-100 bg-[#FAFBFE]">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <motion.div {...fade} className="max-w-2xl space-y-3">
            <p className="eyebrow">Demo scenarios</p>
            <h2 className="text-3xl font-semibold tracking-tight text-ink">Three borrowers, three different journeys.</h2>
            <p className="text-ink-muted">Same application, different data. Watch the questions, documents and decision change. Switch anytime from the Demo panel.</p>
          </motion.div>
          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {SCENARIO_LIST.map((s, i) => {
              const a = ACCENT[s.accent]
              return (
                <motion.div key={s.id} {...fade} transition={{ ...fade.transition, delay: i * 0.08 }} className="card-surface flex flex-col p-6">
                  <span className={cn('inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold', a.bg, a.text)}>
                    <span className={cn('h-1.5 w-1.5 rounded-full', a.dot)} />{s.order}. {s.label}
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-ink">{s.business.dba}</h3>
                  <p className="text-sm text-ink-muted">{s.applicant.firstName} {s.applicant.lastName} · {s.business.industry} · {tenureLabel(monthsBetween(s.business.established))}</p>
                  <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{s.summary}</p>
                  <ul className="mt-4 flex-1 space-y-1.5 text-sm text-ink-muted">
                    <li className="flex justify-between"><span>Requesting</span><span className="font-semibold text-ink">{money(s.needs.amount)}</span></li>
                    {s.expect.map((e) => <li key={e}>· {e}</li>)}
                  </ul>
                  <Link to={`/apply?scenario=${s.id}`} className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 text-sm font-semibold text-ink transition hover:border-brand-300 hover:bg-brand-50/50">
                    Apply as {s.applicant.firstName} <ArrowRight className="h-4 w-4" />
                  </Link>
                </motion.div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Under the hood */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <motion.div {...fade} className="max-w-2xl space-y-3">
          <p className="eyebrow">Under the hood</p>
          <h2 className="text-3xl font-semibold tracking-tight text-ink">Orchestrated data, simulated for the demo.</h2>
          <p className="text-ink-muted">Each service stands in for a real provider category. Responses are scripted per scenario, with realistic latency.</p>
        </motion.div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: Fingerprint, title: 'Identity verification', body: 'Phone possession plus an identity-network lookup (Proof-style) returns a verified profile. No SSN typed.' },
            { icon: Building2, title: 'Business data', body: 'Secretary of State, EIN match, business bureaus and ownership registries in one search.' },
            { icon: Landmark, title: 'Bank data', body: 'A Plaid-style connection replaces statements: deposits, trends, recurring debt, returned items.' },
            { icon: ScanText, title: 'Document AI', body: 'Classifies uploads, extracts figures with page references, validates against verified data and flags discrepancies.' },
            { icon: Gauge, title: 'Credit', body: 'A soft inquiry with the borrower’s consent. Synthetic profiles only.' },
            { icon: Scale, title: 'Decision engine', body: 'Deterministic, explainable rules: time in business, revenue, stability, DSCR, existing debt, credit.' },
          ].map(({ icon: Icon, title, body }) => (
            <motion.div key={title} {...fade} className="rounded-2xl border border-slate-200 p-5">
              <div className="flex items-center justify-between">
                <Icon className="h-5 w-5 text-brand-600" />
                <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">Simulated</span>
              </div>
              <h3 className="mt-3 font-semibold text-ink">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">{body}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 pb-16 sm:px-6">
        <motion.div {...fade} className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 rounded-3xl bg-ink p-8 text-white sm:p-12 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">See it from the borrower’s side.</h2>
            <p className="text-slate-300">Works on a phone. Use the Demo panel to switch scenarios or jump to any step.</p>
          </div>
          <Link to={startHref} className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-white px-6 font-semibold text-ink transition hover:bg-slate-100">
            {startLabel} <ArrowRight className="h-4 w-4" />
          </Link>
        </motion.div>
      </section>

      <footer className="border-t border-slate-100">
        <div className="mx-auto max-w-6xl space-y-3 px-4 py-8 text-xs leading-relaxed text-ink-muted sm:px-6">
          <Logo />
          <p className="max-w-3xl">
            Commercial Lending Demo is a product demonstration, not a lender, and makes no offers of credit. All people, businesses, banks, lenders and financial data are fictional.
            Third-party services are simulated; references to provider categories (such as Plaid-style bank connections or Proof-style identity verification) describe the concept, not an integration.
            Decision rules are illustrative and are not a validated underwriting policy.
          </p>
        </div>
      </footer>
    </div>
  )
}
