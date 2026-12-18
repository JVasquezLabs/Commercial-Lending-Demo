import { useState } from 'react'
import { Building2, Search, MapPin, CalendarDays, CheckCircle2 } from 'lucide-react'
import { Screen, ScreenHeader, Actions, PrimaryButton, Card } from '@/components/app/Screen'
import DemoHint from '@/components/app/DemoHint'
import Processing from '@/components/app/Processing'
import FieldList from '@/components/app/FieldList'
import { useStore } from '@/state/store'
import { businessFields, BUSINESS_LABELS, PURPOSES, TIMELINES, STRUCTURES } from '@/state/fields'
import { money, parseAmount, tenureLabel } from '@/lib/format'
import { cn } from '@/lib/utils'

// ── Business search ───────────────────────────────────────────────────────────
export function BusinessSearch() {
  const { scenario, firstName, patch, next } = useStore()
  const [query, setQuery] = useState('')
  const [stage, setStage] = useState('search') // search | loading | results
  const [picked, setPicked] = useState(null)
  const b = scenario.business

  if (stage === 'loading') {
    return (
      <Screen>
        <ScreenHeader eyebrow="Step 2 · Business" title={`Looking up “${query}”`} />
        <Processing
          provider="Business data · simulated"
          title="Searching public and commercial records"
          steps={[
            { label: 'Secretary of State filings', detail: `Searching active registrations in all 50 states`, ms: 1100 },
            { label: 'IRS EIN match', detail: 'Matching name to employer identification number', ms: 900 },
            { label: 'Business credit bureaus', detail: 'Industry, size and tradelines', ms: 1000 },
            { label: 'Ownership records', detail: 'Beneficial owners and percentages', ms: 900 },
          ]}
          onDone={() => setStage('results')}
        />
      </Screen>
    )
  }

  if (stage === 'results') {
    const results = [
      { id: 'match', name: b.legalName, dba: b.dba, location: b.address.split(',').slice(-2).join(',').trim(), established: b.established.slice(0, 4), status: 'Active', owner: `${firstName} listed as owner`, match: true },
      { id: 'other', name: b.lookalike.name, location: b.lookalike.location, established: b.lookalike.established, status: 'Active', match: false },
    ]
    return (
      <Screen>
        <ScreenHeader eyebrow="Step 2 · Business" title="Which one is yours?">
          We found {results.length} businesses. The first is linked to your verified identity.
        </ScreenHeader>
        <div className="space-y-3" role="radiogroup">
          {results.map((r) => (
            <button key={r.id} type="button" role="radio" aria-checked={picked === r.id} data-selected={picked === r.id} onClick={() => setPicked(r.id)} className="choice items-start">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100"><Building2 className="h-5 w-5 text-ink-soft" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-ink">{r.name}</span>
                {r.dba && <span className="block text-sm text-ink-muted">DBA {r.dba}</span>}
                <span className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-muted">
                  <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{r.location}</span>
                  <span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" />Since {r.established}</span>
                </span>
                {r.match && (
                  <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-verified-bg px-2 py-0.5 text-[11px] font-semibold text-verified">
                    <CheckCircle2 className="h-3 w-3" /> {r.owner}
                  </span>
                )}
              </span>
            </button>
          ))}
          <button type="button" onClick={() => { setStage('search'); setPicked(null) }} className="w-full py-2 text-sm font-semibold text-brand-600">
            Not listed? Search again
          </button>
        </div>
        {picked === 'other' && (
          <DemoHint>In this scenario, the business tied to {firstName}’s identity is the first result.</DemoHint>
        )}
        <Actions>
          <PrimaryButton
            disabled={picked !== 'match'}
            onClick={() => {
              patch({ business: { fields: businessFields(scenario), confirmed: false } })
              next({ business: { fields: businessFields(scenario), confirmed: false } })
            }}
          >
            This is my business
          </PrimaryButton>
        </Actions>
      </Screen>
    )
  }

  return (
    <Screen>
      <ScreenHeader eyebrow="Step 2 · Business" title={`Thanks, ${firstName}. Now let’s find your business.`}>
        Enter its name or EIN. We’ll pull registration, ownership and industry details from public and commercial records.
      </ScreenHeader>
      <Card className="space-y-4">
        <label className="block space-y-2">
          <span className="text-sm font-medium text-ink">Business name or EIN</span>
          <span className="relative block">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && query.trim() && setStage('loading')}
              className="field-input pl-11"
              placeholder={`e.g. ${b.dba} or ${b.ein.slice(0, 3)}…`}
              autoFocus
            />
          </span>
        </label>
        <DemoHint action="Use demo business" onAction={() => setQuery(b.dba)}>
          Type anything. Results come from the selected scenario. Try “{b.dba}”.
        </DemoHint>
      </Card>
      <Actions>
        <PrimaryButton disabled={!query.trim()} onClick={() => setStage('loading')}>Search</PrimaryButton>
      </Actions>
    </Screen>
  )
}

// ── Business confirm ──────────────────────────────────────────────────────────
export function BusinessConfirm() {
  const { state, firstName, monthsInBusiness, next } = useStore()
  const f = state.business.fields
  return (
    <Screen>
      <ScreenHeader eyebrow="Step 2 · Business" title={`Here’s what we found on ${f.dba.value}`}>
        Every detail below came from a record we verified. Edit anything that’s changed, {firstName}.
      </ScreenHeader>
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'In business', value: tenureLabel(monthsInBusiness) },
          { label: 'Status', value: 'Active' },
          { label: 'Employees', value: f.employees.value },
        ].map((x) => (
          <div key={x.label} className="rounded-xl bg-white p-3 text-center ring-1 ring-slate-200">
            <p className="text-[11px] font-medium text-ink-muted">{x.label}</p>
            <p className="mt-0.5 text-sm font-semibold text-ink">{x.value}</p>
          </div>
        ))}
      </div>
      <Card className="py-2">
        <FieldList fields={f} labels={BUSINESS_LABELS} section="business" keys={['legalName', 'dba', 'ein', 'entityType', 'stateOfFormation', 'established', 'status', 'address', 'industry', 'naics', 'owners']} />
      </Card>
      <Actions>
        <PrimaryButton onClick={() => next({ business: { ...state.business, confirmed: true } })}>Looks right</PrimaryButton>
      </Actions>
    </Screen>
  )
}

// ── Financing needs ───────────────────────────────────────────────────────────
const AMOUNT_PRESETS = [50000, 100000, 250000, 500000]

const PURPOSE_HINTS = {
  equipment: 'Equipment purchases usually fit a term loan matched to the equipment’s useful life.',
  expansion: 'Expansion projects usually fit a term loan with predictable payments.',
  working_capital: 'For ongoing needs, a line of credit lets you draw only what you use.',
  inventory: 'Inventory often turns quickly, so a shorter loan or a line of credit keeps costs down.',
  hiring: 'Payroll for new hires often fits a working capital loan or line of credit.',
  refinance: 'We’ll compare your current terms against what you qualify for.',
}

export function Needs() {
  const { state, scenario, firstName, next } = useStore()
  const init = state.needs || scenario.needs
  const [amount, setAmount] = useState(init.amount)
  const [purpose, setPurpose] = useState(init.purpose)
  const [timeline, setTimeline] = useState(init.timeline)
  const [structure, setStructure] = useState(init.structure)
  const valid = amount >= 10000 && amount <= 5000000 && purpose && timeline && structure

  return (
    <Screen>
      <ScreenHeader eyebrow="Step 2 · Business" title={`What are you looking for, ${firstName}?`}>
        This is the one part only you can tell us. We use it to tailor the rest of your application.
      </ScreenHeader>
      <DemoHint>Answers are prefilled for this scenario. Change anything you like.</DemoHint>

      <Card className="space-y-3">
        <label htmlFor="amount" className="text-sm font-semibold text-ink">How much do you need?</label>
        <input
          id="amount"
          inputMode="numeric"
          value={amount ? money(amount) : ''}
          onChange={(e) => setAmount(parseAmount(e.target.value))}
          className="field-input h-14 text-2xl font-semibold tabular"
          placeholder="$100,000"
        />
        <div className="flex flex-wrap gap-2">
          {AMOUNT_PRESETS.map((p) => (
            <button key={p} type="button" data-selected={amount === p} onClick={() => setAmount(p)} className="chip">{money(p)}</button>
          ))}
        </div>
        {amount > 0 && amount < 10000 && <p className="text-xs text-destructive">The minimum is $10,000.</p>}
      </Card>

      <Card className="space-y-3">
        <p className="text-sm font-semibold text-ink">What’s it for?</p>
        <div className="flex flex-wrap gap-2">
          {PURPOSES.map((p) => (
            <button key={p.value} type="button" data-selected={purpose === p.value} onClick={() => setPurpose(p.value)} className="chip">{p.label}</button>
          ))}
        </div>
        {purpose && <p className="rounded-lg bg-brand-50/60 px-3 py-2 text-[13px] leading-relaxed text-brand-800">{PURPOSE_HINTS[purpose]}</p>}
      </Card>

      <Card className="space-y-3">
        <p className="text-sm font-semibold text-ink">When do you need it?</p>
        <div className="grid grid-cols-2 gap-2">
          {TIMELINES.map((t) => (
            <button key={t.value} type="button" data-selected={timeline === t.value} onClick={() => setTimeline(t.value)} className={cn('chip justify-center rounded-xl py-3')}>{t.label}</button>
          ))}
        </div>
      </Card>

      <Card className="space-y-3">
        <p className="text-sm font-semibold text-ink">Do you have a structure in mind?</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {STRUCTURES.map((s) => (
            <button key={s.value} type="button" data-selected={structure === s.value} onClick={() => setStructure(s.value)} className="choice flex-col items-start gap-0.5 py-3">
              <span className="text-sm font-semibold text-ink">{s.label}</span>
              <span className="text-xs text-ink-muted">{s.hint}</span>
            </button>
          ))}
        </div>
      </Card>

      <Actions>
        <PrimaryButton disabled={!valid} onClick={() => next({ needs: { amount, purpose, timeline, structure } })}>Continue</PrimaryButton>
      </Actions>
    </Screen>
  )
}
