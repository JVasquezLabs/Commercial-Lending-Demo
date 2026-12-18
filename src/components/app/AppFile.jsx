import { Eye, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { STEPS, stepOf } from '@/state/flow'
import { motion, AnimatePresence } from 'framer-motion'
import SourceBadge, { sourceKey } from './SourceBadge'
import { useStore } from '@/state/store'
import { IDENTITY_LABELS, BUSINESS_LABELS, PURPOSES, TIMELINES, STRUCTURES, labelOf } from '@/state/fields'
import { ANSWER_LABELS } from '@/engine/questions'
import { money, signedPct } from '@/lib/format'

const row = (label, value, source, via) => ({ label, value, source, via })

/** Assemble the live application file: every field and where it came from. */
export function useApplicationFile() {
  const { state, analysis, questions, acceptedDocs, decision, scenario } = useStore()
  const sections = []

  if (state.identity) {
    const f = state.identity.fields
    sections.push({
      title: 'Applicant',
      rows: [
        row('Name', `${f.firstName.value} ${f.lastName.value}`, f.lastName.source === 'provided' || f.firstName.source === 'provided' ? 'provided' : 'verified', f.firstName.via),
        ...['dob', 'phone', 'email', 'address'].map((k) => row(IDENTITY_LABELS[k], f[k].value, f[k].source, f[k].via)),
        row('Role', `Owner (${scenario.applicant.ownershipPct}%)`, 'verified', 'Ownership registry'),
        ...(state.decisionReady ? [row('Contact consent (TCPA)', state.tcpaConsent ? 'Given' : 'Not given', 'provided', 'You')] : []),
      ],
    })
  }

  if (state.business?.confirmed) {
    const f = state.business.fields
    sections.push({
      title: 'Business',
      rows: ['legalName', 'dba', 'ein', 'entityType', 'established', 'industry', 'address', 'owners'].map((k) => row(BUSINESS_LABELS[k], f[k].value, f[k].source, f[k].via)),
    })
  }

  if (state.needs && ['bank', 'bank-summary', 'questions', 'documents', 'review', 'decision', 'funding'].includes(state.screen)) {
    sections.push({
      title: 'Request',
      rows: [
        row('Amount', money(state.needs.amount), 'provided', 'You'),
        row('Purpose', labelOf(PURPOSES, state.needs.purpose), 'provided', 'You'),
        row('Timeline', labelOf(TIMELINES, state.needs.timeline), 'provided', 'You'),
        row('Structure', labelOf(STRUCTURES, state.needs.structure), 'provided', 'You'),
      ],
    })
  }

  if (analysis) {
    const via = `Bank connection · ${state.bank.institution}`
    sections.push({
      title: 'Banking',
      rows: [
        row('Avg. monthly revenue', money(analysis.avgMonthlyDeposits), 'verified', via),
        row(`Revenue (${analysis.monthsOfData} mo, annualized)`, money(analysis.annualizedRevenue), 'verified', via),
        row('Current balance', money(analysis.currentBalance), 'verified', via),
        row('Existing debt payments', analysis.existingDebtMonthly ? `${money(analysis.existingDebtMonthly)}/mo` : 'None', 'verified', via),
        row('Returned items (90 days)', String(analysis.nsf.count90d), 'verified', via),
        row('Revenue trend', analysis.seasonal ? 'Seasonal' : signedPct(analysis.quarterTrend), 'verified', via),
      ],
    })
  }

  const answered = questions.filter((q) => state.answers[q.id])
  if (answered.length) {
    sections.push({
      title: 'Your answers',
      rows: answered.map((q) => row(q.title.replace(/\?$/, ''), ANSWER_LABELS[state.answers[q.id]], 'provided', 'You')),
    })
  }

  if (acceptedDocs.length) {
    sections.push({
      title: 'From documents',
      rows: acceptedDocs.flatMap((d) =>
        d.fills.map((x) => row(x.label, `${x.format === 'money' ? money(x.value) : x.value}${x.suffix || ''}`, 'extracted', d.title)),
      ),
    })
  }

  if (decision) {
    sections.push({
      title: 'Credit',
      rows: [row('Principal credit score', String(scenario.credit.score), 'verified', 'Experian soft pull (simulated)')],
    })
  }

  const all = sections.flatMap((s) => s.rows)
  const counts = { verified: 0, extracted: 0, provided: 0 }
  all.forEach((r) => {
    counts[r.source] = (counts[r.source] || 0) + 1
  })
  return { sections, counts, total: all.length }
}

export function FileSummary({ counts, total, audience = 'borrower' }) {
  if (!total) return null
  const auto = counts.verified + counts.extracted
  const lender = audience === 'lender'
  return (
    <div className="space-y-2.5">
      <div className="flex items-baseline justify-between">
        <p className="text-sm font-semibold text-ink">{total} {lender ? 'data points' : 'fields'}</p>
        <p className="text-xs text-ink-muted">{Math.round((auto / total) * 100)}% {lender ? 'gathered automatically' : 'filled for you'}</p>
      </div>
      <div className="flex h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="bg-verified transition-all duration-500" style={{ width: `${(counts.verified / total) * 100}%` }} />
        <div className="bg-extracted transition-all duration-500" style={{ width: `${(counts.extracted / total) * 100}%` }} />
        <div className="bg-slate-400 transition-all duration-500" style={{ width: `${(counts.provided / total) * 100}%` }} />
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-medium text-ink-muted">
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-verified" />{counts.verified} verified</span>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-extracted" />{counts.extracted} {lender ? 'AI-extracted' : 'extracted'}</span>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-slate-400" />{counts.provided} {lender ? 'borrower-entered' : 'from you'}</span>
      </div>
    </div>
  )
}

/**
 * Lender-side panel: what underwriting can already see, live, at the
 * borrower's current step. Borrowers don't see this in a real deployment.
 */
export default function AppFile({ showLink = true }) {
  const { sections, counts, total } = useApplicationFile()
  const { state } = useStore()
  const step = stepOf(state.screen)
  const liveLabel = state.funded
    ? 'Application complete'
    : step < 0
      ? 'Waiting for the borrower to start'
      : `Live · borrower is on step ${step + 1} of ${STEPS.length} (${STEPS[step].label})`

  return (
    <div className="overflow-hidden rounded-2xl border-2 border-ink bg-white shadow-card">
      <div className="bg-ink p-4 text-white">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-brand-300">
          <Eye className="h-3.5 w-3.5" /> Lender side
        </p>
        <h2 className="mt-1.5 text-[15px] font-semibold leading-snug">What underwriting sees right now</h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-300">
          Assembled automatically as the borrower moves through the application. The borrower never sees this panel.
        </p>
        <p className="mt-3 flex items-center gap-2 text-[11px] font-medium text-slate-200">
          <span className="relative flex h-2 w-2">
            {!state.funded && step >= 0 && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />}
            <span className={`relative inline-flex h-2 w-2 rounded-full ${step >= 0 ? 'bg-emerald-400' : 'bg-slate-500'}`} />
          </span>
          {liveLabel}
        </p>
      </div>
      <div className="space-y-5 p-4">
      {total === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-200 p-4 text-sm leading-relaxed text-ink-muted">
          Nothing yet. As soon as the borrower verifies their phone, identity, business, bank and document data start landing here, each tagged with its source.
        </p>
      ) : (
        <>
          <FileSummary counts={counts} total={total} audience="lender" />
          <AnimatePresence initial={false}>
            {sections.map((s) => (
              <motion.div key={s.title} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">{s.title}</p>
                <dl className="space-y-1.5">
                  {s.rows.map((r) => (
                    <div key={r.label} className="flex items-start justify-between gap-3 text-[13px]">
                      <dt className="shrink-0 text-ink-muted">{r.label}</dt>
                      <dd className="flex min-w-0 items-center gap-1.5 text-right font-medium text-ink">
                        <span className="truncate" title={r.value}>{r.value}</span>
                        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot(sourceKey(r.source, r.via))}`} title={`${r.source} · ${r.via}`} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </motion.div>
            ))}
          </AnimatePresence>
          <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-4">
            <SourceBadge source="verified" />
            <SourceBadge source="extracted" />
            <SourceBadge source="provided" />
          </div>
        </>
      )}
      {showLink && (
        <Link to="/lender" className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-ink transition hover:border-brand-300 hover:bg-brand-50/40">
          Open full underwriter view <ArrowRight className="h-4 w-4 text-brand-600" />
        </Link>
      )}
      </div>
    </div>
  )
}

const dot = (k) => (k === 'verified' ? 'bg-verified' : k === 'extracted' ? 'bg-extracted' : 'bg-slate-400')
