import { Link } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, AlertTriangle, XCircle, ScrollText, MessageSquareQuote } from 'lucide-react'
import AssetReportPanel from '@/components/app/AssetReportPanel'
import Logo from '@/components/app/Logo'
import { DemoBanner } from '@/components/app/AppShell'
import AppFile from '@/components/app/AppFile'
import DemoPanel from '@/components/app/DemoPanel'
import ResetDemo from '@/components/app/ResetDemo'
import SourceBadge from '@/components/app/SourceBadge'
import { useStore } from '@/state/store'
import { ANSWER_LABELS } from '@/engine/questions'
import { money, tenureLabel } from '@/lib/format'
import { cn } from '@/lib/utils'

const STATUS = {
  approved: { label: 'Prequalified', cls: 'bg-verified-bg text-verified' },
  conditional: { label: 'Prequalified with conditions', cls: 'bg-amber-50 text-amber-700' },
  declined: { label: 'Declined', cls: 'bg-rose-50 text-rose-700' },
}

const ICON = {
  pass: <CheckCircle2 className="h-4 w-4 text-verified" />,
  caution: <AlertTriangle className="h-4 w-4 text-amber-500" />,
  fail: <XCircle className="h-4 w-4 text-rose-500" />,
}

function Panel({ title, icon: Icon, children, className, aside }) {
  return (
    <section className={cn('card-surface p-5', className)}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
          {Icon && <Icon className="h-4 w-4 text-ink-muted" />}
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  )
}

export default function Lender() {
  const { state, scenario, decision, analysis, questions, acceptedDocs, monthsInBusiness, jump } = useStore()

  return (
    <div className="min-h-screen">
      <DemoBanner />
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Logo compact />
            <span className="text-sm font-semibold text-ink">Underwriter view</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/apply" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600">
              <ArrowLeft className="h-4 w-4" /> Borrower view
            </Link>
            <ResetDemo />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        {!decision ? (
          <div className="card-surface mx-auto max-w-lg space-y-4 p-8 text-center">
            <h1 className="text-xl font-semibold text-ink">No decision yet</h1>
            <p className="text-sm text-ink-muted">
              The underwriter view opens once the application reaches a decision. Finish the borrower journey, or fill it in instantly with {scenario.applicant.firstName}’s scenario data.
            </p>
            <div className="flex flex-col justify-center gap-2 sm:flex-row">
              <button type="button" onClick={() => jump('decision')} className="h-11 rounded-xl bg-ink px-5 text-sm font-semibold text-white">Fill in and decide</button>
              <Link to="/apply" className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 px-5 text-sm font-semibold text-ink">Back to the application</Link>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
              <div className="space-y-1.5">
                <span className={cn('inline-flex rounded-full px-2.5 py-1 text-xs font-semibold', STATUS[decision.status].cls)}>{STATUS[decision.status].label}</span>
                <h1 className="text-2xl font-semibold tracking-tight text-ink">{scenario.business.legalName}</h1>
                <p className="text-sm text-ink-muted">
                  {scenario.business.industry} · {tenureLabel(monthsInBusiness)} · {state.identity.fields.firstName.value} {state.identity.fields.lastName.value} (owner, {scenario.applicant.ownershipPct}%) · Contact consent (TCPA): {state.tcpaConsent ? 'given' : 'not given'}
                </p>
              </div>
              <div className="flex gap-6 text-right">
                <div><p className="text-xs text-ink-muted">Requested</p><p className="text-lg font-semibold tabular text-ink">{money(decision.requested)}</p></div>
                <div><p className="text-xs text-ink-muted">Max offer</p><p className="text-lg font-semibold tabular text-ink">{decision.maxOffer ? money(decision.maxOffer) : '—'}</p></div>
                <div><p className="text-xs text-ink-muted">Pricing tier</p><p className="text-lg font-semibold text-ink">{decision.status === 'declined' ? '—' : decision.tier}</p></div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ['Annual revenue (bank)', money(analysis.annualizedRevenue)],
                ['Operating cash flow', `${money(analysis.cadsMonthly)}/mo`],
                ['Existing debt service', analysis.existingDebtMonthly ? `${money(analysis.existingDebtMonthly)}/mo` : 'None'],
                ['DSCR at request', decision.metrics.cads > 0 ? `${decision.metrics.dscr.toFixed(2)}×` : 'Negative'],
                ['Principal credit score (Experian soft pull)', String(decision.metrics.credit)],
                ['Time in business', tenureLabel(monthsInBusiness)],
                ['Returned items (90d)', String(analysis.nsf.count90d)],
                ['Current balance', money(analysis.currentBalance)],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-white p-3.5 ring-1 ring-slate-200">
                  <p className="text-[11px] font-medium text-ink-muted">{k}</p>
                  <p className="mt-0.5 text-base font-semibold tabular text-ink">{v}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div className="space-y-6">
                <Panel title="Decision factors" icon={ScrollText} aside={<span className="text-[11px] text-ink-muted">Illustrative rules</span>}>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wide text-ink-muted">
                          <th className="py-2 pr-3 font-semibold">Factor</th>
                          <th className="py-2 pr-3 font-semibold">Value</th>
                          <th className="py-2 pr-3 font-semibold">Guideline</th>
                          <th className="py-2 font-semibold">Result</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {decision.factors.map((f) => (
                          <tr key={f.id} className="align-top">
                            <td className="py-2.5 pr-3">
                              <p className="font-medium text-ink">{f.label}</p>
                              <p className="text-xs text-ink-muted">{f.explain}</p>
                            </td>
                            <td className="whitespace-nowrap py-2.5 pr-3 font-semibold tabular text-ink">{f.value}</td>
                            <td className="py-2.5 pr-3 text-xs text-ink-muted">{f.threshold}</td>
                            <td className="py-2.5">{ICON[f.status]}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Panel>

                {(decision.conditions.length > 0 || decision.improvements.length > 0) && (
                  <Panel title={decision.status === 'declined' ? 'Path to approval (shared with borrower)' : 'Conditions before funding'}>
                    <ul className="space-y-2 text-sm text-ink">
                      {decision.status === 'declined'
                        ? decision.improvements.map((m) => <li key={m.title}>• {m.title}. <span className="text-ink-muted">{m.detail}</span></li>)
                        : decision.conditions.map((c) => <li key={c}>• {c}</li>)}
                    </ul>
                  </Panel>
                )}

                <Panel title="Borrower explanations" icon={MessageSquareQuote}>
                  {questions.length === 0 && Object.keys(state.resolutions).length === 0 ? (
                    <p className="text-sm text-ink-muted">None needed. The data raised no questions.</p>
                  ) : (
                    <ul className="space-y-3 text-sm">
                      {questions.map((q) => (
                        <li key={q.id}>
                          <p className="font-medium text-ink">{q.title}</p>
                          <p className="text-ink-muted">Evidence: {q.evidence.join(' · ')}</p>
                          <p className="mt-0.5"><SourceBadge source="provided" /> <span className="ml-1 text-ink">{ANSWER_LABELS[state.answers[q.id]] || 'Not answered'}</span></p>
                        </li>
                      ))}
                      {acceptedDocs.flatMap((d) => d.discrepancies).map((x) => (
                        <li key={x.id}>
                          <p className="font-medium text-ink">{x.title}</p>
                          <p className="text-ink-muted">{x.compare.map((c) => `${c.label}: ${money(c.value)}`).join(' vs. ')}</p>
                          <p className="mt-0.5"><SourceBadge source="provided" /> <span className="ml-1 text-ink">{x.options.find((o) => o.value === state.resolutions[x.id])?.label || 'Not resolved'}</span></p>
                        </li>
                      ))}
                    </ul>
                  )}
                </Panel>

                <AssetReportPanel />
              </div>

              <aside className="card-surface h-fit p-5 lg:sticky lg:top-20">
                <AppFile showLink={false} />
              </aside>
            </div>
          </>
        )}
      </main>
      <DemoPanel />
    </div>
  )
}
