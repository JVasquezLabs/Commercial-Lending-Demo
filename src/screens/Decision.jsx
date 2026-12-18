import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CheckCircle2, AlertTriangle, XCircle, ShieldCheck, ChevronDown, Star, ArrowUpRight, PenLine, Landmark, CalendarClock, PartyPopper, ClipboardList, BriefcaseBusiness } from 'lucide-react'
import { Screen, ScreenHeader, Actions, PrimaryButton, Card } from '@/components/app/Screen'
import DemoHint from '@/components/app/DemoHint'
import Processing from '@/components/app/Processing'
import { Slider } from '@/components/ui/slider'
import { useStore } from '@/state/store'
import { offerTerms } from '@/engine/underwriting'
import { useApplicationFile, FileSummary } from '@/components/app/AppFile'
import { money, pct, formatDate, addBusinessDays, DEMO_TODAY } from '@/lib/format'
import ResetDemo from '@/components/app/ResetDemo'
import { cn } from '@/lib/utils'

// ── Review + consent → simulated underwriting ────────────────────────────────
export function Review() {
  const { state, firstName, next, patch } = useStore()
  const [consent, setConsent] = useState(state.creditConsent)
  const [tcpa, setTcpa] = useState(state.tcpaConsent)
  const [running, setRunning] = useState(false)
  const phone = state.identity?.fields.phone.value
  const { counts, total } = useApplicationFile()

  if (running) {
    return (
      <Screen>
        <ScreenHeader eyebrow="Step 5 · Funding" title={`Building your offers, ${firstName}`} />
        <Processing
          provider="Decision engine · simulated"
          title="Evaluating your application"
          subtitle="Illustrative rules, not a real credit decision."
          steps={[
            { label: 'Experian soft pull on principal', detail: 'No impact to your credit score (simulated)', ms: 1200 },
            { label: 'Measuring cash-flow stability', detail: 'Monthly deposits, balances and trends', ms: 1000 },
            { label: 'Calculating debt service coverage', detail: 'Existing payments plus the new one', ms: 1000 },
            { label: 'Applying eligibility rules', detail: 'Time in business, revenue, credit, returned items', ms: 1000 },
            { label: 'Sizing and pricing offers', detail: 'Term loan, working capital, line of credit', ms: 1000 },
          ]}
          onDone={() => next({ creditConsent: true, tcpaConsent: tcpa, decisionReady: true })}
        />
      </Screen>
    )
  }

  return (
    <Screen>
      <ScreenHeader eyebrow="Step 5 · Funding" title={`You’re almost there, ${firstName}`}>
        Here’s what goes into your decision. You typed only a handful of these details.
      </ScreenHeader>
      <Card className="space-y-4">
        <FileSummary counts={counts} total={total} />
        <p className="text-sm leading-relaxed text-ink-muted">
          {counts.verified + counts.extracted} of {total} details came from verified sources or your documents. You provided {counts.provided}.
        </p>
      </Card>
      <Card className="space-y-4">
        <label className="flex cursor-pointer gap-3">
          <input type="checkbox" checked={consent} onChange={(e) => { setConsent(e.target.checked); patch({ creditConsent: e.target.checked }) }} className="mt-1 h-4 w-4 shrink-0 accent-[#3B5FE6]" />
          <span className="text-sm leading-relaxed text-ink">
            I authorize a <span className="font-semibold">soft credit inquiry</span> on myself and the business. This won’t affect my credit score.
          </span>
        </label>
        <DemoHint>No credit check happens. A synthetic credit profile is used for this scenario.</DemoHint>
      </Card>
      <Card className="space-y-3">
        <p className="text-sm font-semibold text-ink">Stay in the loop <span className="font-normal text-ink-muted">(optional)</span></p>
        <label className="flex cursor-pointer gap-3">
          <input type="checkbox" checked={tcpa} onChange={(e) => { setTcpa(e.target.checked); patch({ tcpaConsent: e.target.checked }) }} className="mt-1 h-4 w-4 shrink-0 accent-[#3B5FE6]" />
          <span className="text-sm leading-relaxed text-ink">
            Text or call me at <span className="font-semibold tabular">{phone}</span> about my application and offers.
          </span>
        </label>
        <p className="text-xs leading-relaxed text-ink-muted">
          By checking this box, you agree that Commercial Lending Demo and its lending partners may contact you at this number, including by autodialed or prerecorded calls and texts. Consent isn’t required to get financing. Msg & data rates may apply. Reply STOP to opt out anytime. We never sell your data.
        </p>
      </Card>
      <Actions>
        <PrimaryButton disabled={!consent} onClick={() => setRunning(true)}>See my offers</PrimaryButton>
      </Actions>
    </Screen>
  )
}

// ── Decision ──────────────────────────────────────────────────────────────────
const STATUS_ICON = {
  pass: <CheckCircle2 className="h-4 w-4 text-verified" />,
  caution: <AlertTriangle className="h-4 w-4 text-amber-500" />,
  fail: <XCircle className="h-4 w-4 text-rose-500" />,
}

function Factors({ factors, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <Card className="py-3">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between py-1.5 text-left">
        <span>
          <span className="block text-sm font-semibold text-ink">How we decided</span>
          <span className="block text-xs text-ink-muted">
            {factors.filter((f) => f.status === 'pass').length} met · {factors.filter((f) => f.status === 'caution').length} to note · {factors.filter((f) => f.status === 'fail').length} not met
          </span>
        </span>
        <ChevronDown className={cn('h-4 w-4 text-ink-muted transition', open && 'rotate-180')} />
      </button>
      {open && (
        <ul className="mt-2 divide-y divide-slate-100">
          {factors.map((f) => (
            <li key={f.id} className="flex gap-3 py-3">
              <span className="mt-0.5">{STATUS_ICON[f.status]}</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <p className="text-sm font-medium text-ink">{f.label}</p>
                  <p className="text-sm font-semibold tabular text-ink">{f.value}</p>
                </div>
                <p className="text-xs text-ink-muted">{f.explain}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">Guideline: {f.threshold}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {open && <p className="border-t border-slate-100 pt-3 text-[11px] leading-relaxed text-slate-400">Illustrative demo rules. Not a validated underwriting policy or an offer of credit.</p>}
    </Card>
  )
}

function OfferCard({ offer, recommended, selected, amount, onSelect, onAmount, why }) {
  const t = offerTerms(offer, amount)
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => e.key === 'Enter' && onSelect()}
      className={cn('card-surface cursor-pointer p-5 transition', selected ? 'ring-2 ring-brand-500' : 'hover:border-brand-200')}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          {recommended && (
            <span className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
              <Star className="h-3 w-3 fill-current" /> Recommended for you
            </span>
          )}
          <h3 className="font-semibold text-ink">{offer.name}</h3>
          <p className="mt-0.5 text-[13px] leading-relaxed text-ink-muted">{recommended && why ? why : offer.blurb}</p>
        </div>
        <span className={cn('mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2', selected ? 'border-brand-500' : 'border-slate-300')}>
          {selected && <span className="h-2.5 w-2.5 rounded-full bg-brand-500" />}
        </span>
      </div>

      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium text-ink-muted">{offer.revolving ? 'Credit limit' : 'Amount'}</p>
          <p className="text-2xl font-semibold tracking-tight tabular text-ink">{money(amount)}</p>
        </div>
        <p className="text-right text-xs text-ink-muted">Up to {money(offer.max)}</p>
      </div>

      {selected && !offer.revolving && offer.max > offer.min && (
        <div className="mt-4" onClick={(e) => e.stopPropagation()}>
          <Slider min={offer.min} max={offer.max} step={5000} value={[amount]} onValueChange={([v]) => onAmount(v)} aria-label="Loan amount" />
        </div>
      )}

      <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4 text-center">
        <div>
          <dt className="text-[11px] text-ink-muted">{offer.revolving ? 'If fully drawn' : 'Monthly'}</dt>
          <dd className="text-sm font-semibold tabular text-ink">{money(t.payment)}</dd>
        </div>
        <div>
          <dt className="text-[11px] text-ink-muted">{offer.revolving ? 'Variable APR' : 'Est. APR'}</dt>
          <dd className="text-sm font-semibold tabular text-ink">{pct(offer.apr, 1)}</dd>
        </div>
        <div>
          <dt className="text-[11px] text-ink-muted">Term</dt>
          <dd className="text-sm font-semibold tabular text-ink">{offer.revolving ? 'Revolving' : `${offer.months} mo`}</dd>
        </div>
      </dl>
      {selected && (
        <p className="mt-3 text-[11px] leading-relaxed text-ink-muted">
          {offer.revolving
            ? `Pay interest only on what you draw (about ${money(t.interestOnly)}/mo at the full limit). Estimated payment shown assumes a 24-month payoff. ${pct(offer.fee)} origination fee.`
            : `Total interest ${money(t.totalInterest)} · ${pct(offer.fee)} origination fee (${money(t.fee)})`}
        </p>
      )}
    </div>
  )
}

const RECOMMEND_WHY = {
  loc: 'Your revenue is seasonal. A line lets you draw in slow months and repay in busy ones, paying interest only on what you use.',
  term: 'Fixed payments matched to a long-term investment, at your lowest rate.',
  working_capital: 'A shorter term matched to inventory that turns quickly, so you pay less interest overall.',
}

export function Decision() {
  const { state, decision, firstName, scenario, next, patch, reset } = useStore()
  const [selected, setSelected] = useState(state.offer?.productId || decision.recommended)
  const [amounts, setAmounts] = useState(() => Object.fromEntries(decision.offers.map((o) => [o.id, state.offer?.productId === o.id ? state.offer.amount : o.amount])))

  if (decision.status === 'declined') {
    return (
      <Screen>
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50"><ClipboardList className="h-6 w-6 text-rose-500" /></div>
        <ScreenHeader eyebrow="Step 5 · Funding" title={`We can’t offer financing yet, ${firstName}`}>
          This isn’t a no forever. Here’s exactly why, and what would change the answer.
        </ScreenHeader>
        <Card className="space-y-3">
          <p className="text-sm font-semibold text-ink">What held it back</p>
          <ul className="space-y-3">
            {decision.reasons.map((r) => (
              <li key={r.id} className="flex gap-3">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                <div>
                  <p className="text-sm font-medium text-ink">{r.label}: {r.value}</p>
                  <p className="text-xs text-ink-muted">{r.explain} Guideline: {r.threshold}.</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="space-y-3">
          <p className="text-sm font-semibold text-ink">What would help</p>
          <ol className="space-y-3">
            {decision.improvements.map((m, i) => (
              <li key={m.title} className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700">{i + 1}</span>
                <div>
                  <p className="text-sm font-medium text-ink">{m.title}</p>
                  <p className="text-xs text-ink-muted">{m.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
        <Card className="flex gap-3 bg-brand-50/50">
          <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
          <div className="text-sm">
            <p className="font-semibold text-ink">We’ll check back on {formatDate(decision.revisitDate)}</p>
            <p className="mt-0.5 text-ink-muted">Your verified details are saved. Reapplying takes one tap, with no new paperwork and only a fresh soft check.</p>
          </div>
        </Card>
        <Factors factors={decision.factors} />
        <Link to="/lender" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600">See this application as the underwriter <ArrowUpRight className="h-4 w-4" /></Link>
        <DemoHint action="Try scenario 1" onAction={() => reset('healthy')}>This is scenario 3. Use the Demo panel to switch borrowers.</DemoHint>
        <Actions back={false}>
          <ResetDemo variant="block" />
        </Actions>
      </Screen>
    )
  }

  const conditional = decision.status === 'conditional'
  const offer = decision.offers.find((o) => o.id === selected)
  return (
    <Screen>
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className={cn('flex h-12 w-12 items-center justify-center rounded-2xl', conditional ? 'bg-amber-50' : 'bg-verified-bg')}>
        {conditional ? <ClipboardList className="h-6 w-6 text-amber-500" /> : <CheckCircle2 className="h-6 w-6 text-verified" />}
      </motion.div>
      <ScreenHeader
        eyebrow={conditional ? 'Prequalified with conditions' : 'Prequalified'}
        title={`${firstName}, you’re prequalified for up to ${money(decision.maxOffer)}`}
      >
        {conditional
          ? `You asked for ${money(decision.requested)}. These offers are ready once the conditions below are met.`
          : `You asked for ${money(decision.requested)}. Here are three ways to get it. Choose one and adjust the amount.`}
      </ScreenHeader>

      {decision.conditions.length > 0 && (
        <Card className="space-y-3 border-amber-200 bg-amber-50/40">
          <p className="text-sm font-semibold text-ink">Before funding</p>
          <ul className="space-y-2">
            {decision.conditions.map((c) => (
              <li key={c} className="flex gap-2.5 text-sm text-ink"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />{c}</li>
            ))}
          </ul>
        </Card>
      )}

      <div className="space-y-3">
        {decision.offers.map((o) => (
          <OfferCard
            key={o.id}
            offer={o}
            recommended={o.id === decision.recommended}
            why={RECOMMEND_WHY[o.id]}
            selected={selected === o.id}
            amount={amounts[o.id]}
            onSelect={() => setSelected(o.id)}
            onAmount={(v) => setAmounts({ ...amounts, [o.id]: v })}
          />
        ))}
      </div>

      <Factors factors={decision.factors} />
      <Link to="/lender" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600">See this application as the underwriter <ArrowUpRight className="h-4 w-4" /></Link>
      <p className="text-[11px] leading-relaxed text-slate-400">
        Estimates for demonstration only, from a synthetic credit profile ({scenario.credit.score}) and illustrative pricing (tier {decision.tier}). Not an offer of credit.
      </p>

      <Actions>
        <PrimaryButton onClick={() => { patch({ offer: { productId: selected, amount: amounts[selected] } }); next({ offer: { productId: selected, amount: amounts[selected] } }) }}>
          Continue with {offer?.revolving ? 'line of credit' : money(amounts[selected])}
        </PrimaryButton>
      </Actions>
    </Screen>
  )
}

// ── Funding ───────────────────────────────────────────────────────────────────
export function Funding() {
  const { state, decision, firstName, patch } = useStore()
  const offer = decision.offers.find((o) => o.id === state.offer.productId)
  const amount = state.offer.amount
  const t = offerTerms(offer, amount)
  const fullName = `${state.identity.fields.firstName.value} ${state.identity.fields.lastName.value}`
  const [agree, setAgree] = useState(false)
  const [signature, setSignature] = useState('')
  const [signing, setSigning] = useState(false)
  const arrival = addBusinessDays(DEMO_TODAY, 1)
  const conditional = decision.status === 'conditional'

  if (signing) {
    return (
      <Screen>
        <ScreenHeader eyebrow="Step 5 · Funding" title="Finalizing your agreement" />
        <Processing
          provider="Closing · simulated"
          title="Getting your funds on the way"
          steps={[
            { label: 'Signature recorded', detail: `Signed by ${signature}`, ms: 800 },
            { label: 'Deposit account confirmed', detail: `${state.bank.institution} •••• ${state.bank.accountMask}`, ms: 900 },
            { label: conditional ? 'Conditions sent to your checklist' : 'Final verification', detail: conditional ? `${decision.conditions.length} item${decision.conditions.length === 1 ? '' : 's'}` : 'All checks passed', ms: 900 },
            { label: offer.revolving ? 'Line of credit opened' : 'ACH transfer scheduled', detail: offer.revolving ? `Limit ${money(amount)}` : `Arriving ${formatDate(arrival.toISOString().slice(0, 10), { weekday: 'long', month: 'short', day: 'numeric' })}`, ms: 1000 },
          ]}
          onDone={() => { setSigning(false); patch({ funded: { signedAt: new Date().toISOString(), signer: signature } }) }}
        />
      </Screen>
    )
  }

  if (state.funded) {
    return (
      <Screen>
        <motion.div initial={{ scale: 0.6, rotate: -10, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }} className="flex h-14 w-14 items-center justify-center rounded-2xl bg-verified-bg">
          <PartyPopper className="h-7 w-7 text-verified" />
        </motion.div>
        <ScreenHeader eyebrow={conditional ? 'Signed · conditions pending' : 'Funded'} title={conditional ? `Signed, ${firstName}. Funds release once conditions clear.` : `You’re funded, ${firstName}`}>
          {offer.revolving
            ? `Your ${money(amount)} line of credit is open. Draw from it anytime into ${state.bank.institution} •••• ${state.bank.accountMask}.`
            : `${money(amount)} is on its way to ${state.bank.institution} •••• ${state.bank.accountMask}.`}
        </ScreenHeader>
        <Card>
          <ol className="relative space-y-5 border-l border-slate-200 pl-5">
            {[
              { done: true, title: 'Application completed', detail: 'In about 5 minutes, with most details filled in for you' },
              { done: true, title: 'Agreement signed', detail: `${state.funded.signer} · ${formatDate(DEMO_TODAY.toISOString().slice(0, 10))}` },
              ...(conditional ? [{ done: false, title: 'Clear conditions', detail: decision.conditions.join(' · ') }] : []),
              { done: !conditional, title: offer.revolving ? 'Line available' : 'Funds sent by ACH', detail: offer.revolving ? 'Draw anytime' : `Expected ${formatDate(arrival.toISOString().slice(0, 10), { weekday: 'long', month: 'short', day: 'numeric' })}` },
            ].map((s) => (
              <li key={s.title} className="relative">
                <span className={cn('absolute -left-[27px] top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full ring-4 ring-white', s.done ? 'bg-verified' : 'bg-slate-300')} />
                <p className="text-sm font-semibold text-ink">{s.title}</p>
                <p className="text-xs text-ink-muted">{s.detail}</p>
              </li>
            ))}
          </ol>
        </Card>
        <Card className="grid grid-cols-3 gap-2 text-center">
          <div><p className="text-[11px] text-ink-muted">{offer.revolving ? 'Limit' : 'Amount'}</p><p className="text-sm font-semibold tabular">{money(amount)}</p></div>
          <div><p className="text-[11px] text-ink-muted">{offer.revolving ? 'If fully drawn' : 'Monthly payment'}</p><p className="text-sm font-semibold tabular">{money(t.payment)}</p></div>
          <div><p className="text-[11px] text-ink-muted">APR</p><p className="text-sm font-semibold tabular">{pct(offer.apr, 1)}</p></div>
        </Card>
        <DemoHint>No money moves and no agreement exists. That’s the borrower’s side done. Next, see the same application from the lender’s side.</DemoHint>
        <Actions back={false}>
          <ResetDemo variant="block" />
          <Link to="/lender" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-ink px-5 text-[15px] font-semibold text-white"><BriefcaseBusiness className="h-4 w-4" />See the lender view</Link>
        </Actions>
      </Screen>
    )
  }

  return (
    <Screen>
      <ScreenHeader eyebrow="Step 5 · Funding" title="Review and sign">
        One last look, {firstName}. Funds go to the account you already connected.
      </ScreenHeader>
      <Card className="space-y-3">
        <p className="text-sm font-semibold text-ink">{offer.name}</p>
        <dl className="space-y-2 text-sm">
          {[
            [offer.revolving ? 'Credit limit' : 'Loan amount', money(amount)],
            [offer.revolving ? 'Est. payment if fully drawn' : 'Monthly payment', money(t.payment)],
            [offer.revolving ? 'Variable APR' : 'Estimated APR', pct(offer.apr, 1)],
            ['Term', offer.revolving ? 'Revolving, reviewed annually' : `${offer.months} months`],
            ['Origination fee', `${money(t.fee)} (${pct(offer.fee)})`],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3"><dt className="text-ink-muted">{k}</dt><dd className="font-semibold tabular text-ink">{v}</dd></div>
          ))}
        </dl>
      </Card>
      <Card className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100"><Landmark className="h-5 w-5 text-ink-soft" /></span>
        <div className="flex-1 text-sm">
          <p className="font-semibold text-ink">Deposit to {state.bank.institution}</p>
          <p className="text-ink-muted">{state.bank.accountName} •••• {state.bank.accountMask}</p>
        </div>
        <ShieldCheck className="h-5 w-5 text-verified" />
      </Card>
      <Card className="space-y-4">
        <label className="flex cursor-pointer gap-3">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-[#3B5FE6]" />
          <span className="text-sm leading-relaxed text-ink">I’ve reviewed the terms and agree to sign electronically.</span>
        </label>
        <label className="block space-y-2">
          <span className="flex items-center gap-1.5 text-sm font-medium text-ink"><PenLine className="h-4 w-4" />Type your full name to sign</span>
          <input value={signature} onChange={(e) => setSignature(e.target.value)} className="field-input font-serif text-lg italic" placeholder={fullName} />
        </label>
        <DemoHint action="Sign as applicant" onAction={() => { setSignature(fullName); setAgree(true) }}>Simulated e-signature. Type “{fullName}”.</DemoHint>
      </Card>
      <Actions>
        <PrimaryButton disabled={!agree || signature.trim().toLowerCase() !== fullName.toLowerCase()} onClick={() => setSigning(true)}>Sign and {offer.revolving ? 'open line' : 'get funded'}</PrimaryButton>
      </Actions>
    </Screen>
  )
}
