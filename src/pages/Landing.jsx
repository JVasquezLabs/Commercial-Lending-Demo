import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Eye, BriefcaseBusiness, Search, Timer, FileX2, Keyboard, ScrollText, Filter, BadgeCheck, Radio, CheckCheck, MessageCircleQuestion, Fingerprint, Building2, Landmark, ScanText, Gauge, Scale, FlaskConical } from 'lucide-react'
import Logo from '@/components/app/Logo'
import SourceBadge from '@/components/app/SourceBadge'
import { DemoBanner } from '@/components/app/AppShell'
import DemoPanel from '@/components/app/DemoPanel'
import { VISIBLE_SCENARIOS } from '@/scenarios'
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
    <figure className="space-y-3">
      <div className="overflow-hidden rounded-2xl border-2 border-ink bg-white shadow-lift">
        <div className="bg-ink px-5 py-4 text-white">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-brand-300">
            <Eye className="h-3.5 w-3.5" /> Lender side · underwriter’s view
          </p>
          <p className="mt-1 text-[15px] font-semibold">What underwriting sees while Maya applies</p>
          <p className="mt-2 flex items-center gap-2 text-[11px] font-medium text-slate-300">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            Live · borrower on step 4 of 5
          </p>
        </div>
        <div className="p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-ink">20 data points</p>
            <span className="text-xs font-medium text-ink-muted">16 gathered automatically</span>
          </div>
          <div className="mt-2.5 flex h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div className="w-[65%] bg-verified" />
            <div className="w-[15%] bg-extracted" />
            <div className="w-[20%] bg-slate-400" />
          </div>
          <dl className="mt-3 divide-y divide-slate-100">
            {rows.map(([k, v, src, via], i) => (
              <motion.div key={k} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.12 }} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <dt className="text-[11px] text-ink-muted">{k}</dt>
                  <dd className="truncate text-sm font-medium text-ink">{v}</dd>
                </div>
                <SourceBadge source={src} via={via} lender />
              </motion.div>
            ))}
          </dl>
        </div>
      </div>
      <figcaption className="px-1 text-xs leading-relaxed text-ink-muted">
        Preview of the underwriter’s backend. The borrower never sees this. As they apply, each detail lands here tagged with where it came from.
      </figcaption>
    </figure>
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
      <header className="sticky top-8 z-30 border-b border-slate-100 bg-white/90 backdrop-blur">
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
            </div>
            {VISIBLE_SCENARIOS.length > 1 && <a href="#scenarios" className="inline-flex items-center gap-1 text-sm font-semibold text-ink-soft hover:text-ink">Or choose one of three borrower scenarios <ArrowRight className="h-3.5 w-3.5" /></a>}
            <p className="flex items-start gap-2 text-sm text-ink-muted"><FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" /><span>Synthetic data and simulated integrations that run entirely in your browser. <span className="font-medium text-ink-soft">One exception:</span> the optional live Plaid Sandbox connection.</span></p>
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
      <section id="scenarios" className="scroll-mt-28 border-t border-slate-100 bg-[#FAFBFE]">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <motion.div {...fade} className="max-w-2xl space-y-3">
            {VISIBLE_SCENARIOS.length > 1 ? (
              <>
                <p className="eyebrow">Demo scenarios</p>
                <h2 className="text-3xl font-semibold tracking-tight text-ink">Three borrowers, three different journeys.</h2>
                <p className="text-ink-muted">Same application, different data. Watch the questions, documents and decision change. Switch anytime from the Demo panel.</p>
              </>
            ) : (
              <>
                <p className="eyebrow">The demo borrower</p>
                <h2 className="text-3xl font-semibold tracking-tight text-ink">Meet {VISIBLE_SCENARIOS[0].applicant.firstName}.</h2>
                <p className="text-ink-muted">Walk through the application as {VISIBLE_SCENARIOS[0].applicant.firstName}, then see the same file from the underwriter’s side.</p>
              </>
            )}
          </motion.div>
          <div className={cn('mt-10 grid gap-5', VISIBLE_SCENARIOS.length > 1 ? 'lg:grid-cols-3' : 'max-w-md')}>
            {VISIBLE_SCENARIOS.map((s, i) => {
              const a = ACCENT[s.accent]
              return (
                <motion.div key={s.id} {...fade} transition={{ ...fade.transition, delay: i * 0.08 }} className="card-surface flex flex-col p-6">
                  <span className={cn('inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold', a.bg, a.text)}>
                    <span className={cn('h-1.5 w-1.5 rounded-full', a.dot)} />{VISIBLE_SCENARIOS.length > 1 ? `${s.order}. ` : ''}{s.label}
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

      {/* Lender benefits */}
      <section className="border-t border-slate-100 bg-ink text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <motion.div {...fade} className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-brand-300">For the lender</p>
              <h2 className="text-3xl font-semibold tracking-tight">Less re-keying, fewer follow-ups, faster and defensible decisions.</h2>
              <p className="text-slate-300">The same orchestration that shortens the borrower’s application removes manual work from operations and underwriting.</p>
            </div>
            <Link to="/lender" className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-white px-6 font-semibold text-ink transition hover:bg-slate-100">
              <BriefcaseBusiness className="h-4 w-4" /> Explore underwriter experience
            </Link>
          </motion.div>

          <div className="mt-10 grid gap-3 sm:grid-cols-3">
            {[
              ['~75%', 'of application fields arrive verified or extracted, with their source attached'],
              ['0–2', 'documents requested per application in the demo scenarios'],
              ['0', 'bank statements spread by hand. Cash flow comes from the bank connection.'],
            ].map(([n, label]) => (
              <motion.div key={label} {...fade} className="rounded-2xl bg-white/5 p-5 ring-1 ring-white/10">
                <p className="text-4xl font-semibold tracking-tight text-white">{n}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{label}</p>
              </motion.div>
            ))}
          </div>

          <div className="mt-6 overflow-hidden rounded-2xl ring-1 ring-white/10">
            <div className="hidden grid-cols-[1.1fr_1fr_1.2fr] gap-4 bg-white/5 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400 md:grid">
              <span>Work</span><span>Typical manual process</span><span>With this approach (estimated)</span>
            </div>
            {[
              { icon: Timer, work: 'Bank statement analysis', before: 'Analyst spreads 3–12 months of PDFs: roughly 30–60 min per file', after: 'Deposits, trends, recurring debt and returned items computed on connect: minutes, not hours' },
              { icon: FileX2, work: 'Stipulation collection', before: 'Fixed checklist sent upfront; several rounds of borrower follow-up', after: 'Only documents the data calls for, each with a reason. Zero for a clean file.' },
              { icon: Keyboard, work: 'Data entry and re-keying', before: 'Borrower types it, ops re-keys it into LOS/CRM, errors found later', after: 'Fields arrive verified or AI-extracted, tagged by source, confirmed by the borrower' },
              { icon: Filter, work: 'Early screening', before: 'Ineligible files often discovered after full document collection', after: 'Knockouts flagged from retrieved data before any documents are requested' },
              { icon: BadgeCheck, work: 'Identity and ownership checks', before: 'Manual ID document review; ownership confirmed by email or call', after: 'Identity verified via phone and identity network; owners matched to registry' },
              { icon: ScrollText, work: 'Decision documentation', before: 'Reason codes and memos reconstructed after the fact', after: 'Every factor, value and guideline recorded at decision time, plus an Asset Report' },
            ].map(({ icon: Icon, work, before, after }) => (
              <motion.div key={work} {...fade} className="grid gap-2 border-t border-white/10 px-5 py-4 text-sm md:grid-cols-[1.1fr_1fr_1.2fr] md:gap-4">
                <span className="flex items-center gap-2.5 font-semibold text-white"><Icon className="h-4 w-4 shrink-0 text-brand-300" />{work}</span>
                <span className="text-slate-400"><span className="font-medium text-slate-500 md:hidden">Today: </span>{before}</span>
                <span className="text-slate-200"><span className="font-medium text-brand-300 md:hidden">Here: </span>{after}</span>
              </motion.div>
            ))}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-slate-500">
            Directional estimates for illustration, based on common manual workflows and the demo scenarios. Not measured results; validate against your own operating baseline.
          </p>
        </div>
      </section>

      {/* Under the hood */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <motion.div {...fade} className="max-w-2xl space-y-3">
          <p className="eyebrow">Under the hood</p>
          <h2 className="text-3xl font-semibold tracking-tight text-ink">Orchestrated data, simulated for the demo.</h2>
          <p className="text-ink-muted">Each service stands in for a real provider category. Responses are scripted per scenario, with realistic latency, and run entirely in the browser.</p>
        </motion.div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: Fingerprint, title: 'Identity verification', body: 'Phone possession plus an identity-network lookup (Proof-style) returns a verified profile. No SSN typed.' },
            { icon: Building2, title: 'Business data', body: 'Secretary of State, EIN match, business bureaus and ownership registries in one search.' },
            { icon: Landmark, title: 'Bank data', body: 'A Plaid-style connection replaces statements: deposits, trends, recurring debt, returned items.', live: true },
            { icon: ScanText, title: 'Document AI', body: 'Classifies uploads, extracts figures with page references, validates against verified data and flags discrepancies.' },
            { icon: Gauge, title: 'Credit', body: 'A soft inquiry with the borrower’s consent. Synthetic profiles only.' },
            { icon: Scale, title: 'Decision engine', body: 'Deterministic, explainable rules: $750K+ revenue, 6+ months in business, at most one daily-debit loan, no open bankruptcies, then cash flow, DSCR and credit for pricing.' },
          ].map(({ icon: Icon, title, body, live }) => (
            <motion.div key={title} {...fade} className="rounded-2xl border border-slate-200 p-5">
              <div className="flex items-center justify-between gap-2">
                <Icon className="h-5 w-5 text-brand-600" />
                <span className="flex gap-1.5">
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">Simulated</span>
                  {live && <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">Optional live</span>}
                </span>
              </div>
              <h3 className="mt-3 font-semibold text-ink">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">{body}</p>
            </motion.div>
          ))}
        </div>
        <motion.div {...fade} className="mt-6 flex gap-3 rounded-2xl border border-brand-200 bg-brand-50/50 p-5">
          <Radio className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
          <div className="text-sm leading-relaxed">
            <p className="font-semibold text-ink">The one exception to browser-only: live Plaid Sandbox</p>
            <p className="mt-1 text-ink-muted">
              Everything above is simulated in your browser by default. If a presenter turns on <span className="font-medium text-ink-soft">Live Plaid Sandbox</span> in the Demo panel, or generates an Asset Report in the underwriter view, the app calls Plaid’s Sandbox test environment through a small server function that holds the API keys. Sandbox contains only Plaid’s test data: no real bank accounts, and nothing from the demo application is sent.
            </p>
          </div>
        </motion.div>
      </section>

      {/* CTA */}
      <section className="px-4 pb-16 sm:px-6">
        <motion.div {...fade} className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 rounded-3xl bg-ink p-8 text-white sm:p-12 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">See both sides of the same application.</h2>
            <p className="text-slate-300">Works on a phone. Use the Demo panel to switch scenarios or jump to any step.</p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link to={startHref} className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-6 font-semibold text-ink transition hover:bg-slate-100">
              {startLabel} <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/lender" className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl border border-white/30 px-6 font-semibold text-white transition hover:bg-white/10">
              <BriefcaseBusiness className="h-4 w-4" /> Explore underwriter experience
            </Link>
          </div>
        </motion.div>
      </section>

      <footer className="border-t border-slate-100">
        <div className="mx-auto max-w-6xl space-y-3 px-4 py-8 text-xs leading-relaxed text-ink-muted sm:px-6">
          <Logo />
          <p className="max-w-3xl">
            Commercial Lending Demo is a product demonstration, not a lender, and makes no offers of credit. All people, businesses, banks, lenders and financial data are fictional.
            Third-party services are simulated in the browser; references to provider categories (such as Plaid-style bank connections or Proof-style identity verification) describe the concept. The only exception is the optional live Plaid Sandbox connection, which calls Plaid’s test environment through a server function and uses only Plaid test data.
            Decision rules are illustrative and are not a validated underwriting policy.
          </p>
        </div>
      </footer>
      <DemoPanel />
    </div>
  )
}
