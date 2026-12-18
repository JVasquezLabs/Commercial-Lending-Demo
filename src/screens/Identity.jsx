import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { BadgeCheck, Briefcase, UserCheck, UserX, Smartphone, MessageSquareText } from 'lucide-react'
import { Screen, ScreenHeader, Actions, PrimaryButton, Card } from '@/components/app/Screen'
import DemoHint from '@/components/app/DemoHint'
import Processing from '@/components/app/Processing'
import FieldList from '@/components/app/FieldList'
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp'
import { useStore, useDelay } from '@/state/store'
import { identityFields, IDENTITY_LABELS } from '@/state/fields'
import { formatPhone } from '@/lib/format'

const DEMO_CODE = '123456'

// ── Role ──────────────────────────────────────────────────────────────────────
export function Role() {
  const { state, next } = useStore()
  const [role, setRole] = useState(state.role)
  const options = [
    { value: 'owner', icon: UserCheck, label: 'I’m an owner', hint: 'You own part of the business.' },
    { value: 'representative', icon: Briefcase, label: 'I’m an authorized representative', hint: 'For example, a CFO or controller. We’ll ask an owner to consent.' },
    { value: 'neither', icon: UserX, label: 'Neither', hint: 'You’re exploring on someone else’s behalf.' },
  ]
  return (
    <Screen>
      <ScreenHeader eyebrow="Step 1 · You" title="First, what’s your role at the business?">
        Only owners and authorized representatives can apply for business financing.
      </ScreenHeader>
      <div className="space-y-3" role="radiogroup">
        {options.map(({ value, icon: Icon, label, hint }) => (
          <button key={value} type="button" role="radio" aria-checked={role === value} data-selected={role === value} onClick={() => setRole(value)} className="choice">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-ink-soft"><Icon className="h-5 w-5" /></span>
            <span>
              <span className="block font-semibold text-ink">{label}</span>
              <span className="block text-sm text-ink-muted">{hint}</span>
            </span>
          </button>
        ))}
      </div>
      <AnimatePresence>
        {role === 'neither' && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
            <Card className="border-amber-200 bg-amber-50/60 text-sm leading-relaxed text-amber-900">
              An owner or authorized representative needs to start the application. You can share this page with them. It takes about 5 minutes.
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
      <Actions>
        <PrimaryButton disabled={!role || role === 'neither'} onClick={() => next({ role })}>Continue</PrimaryButton>
      </Actions>
    </Screen>
  )
}

// ── Phone + SMS code ──────────────────────────────────────────────────────────
export function Phone() {
  const { scenario, next } = useStore()
  const delay = useDelay()
  const [phone, setPhone] = useState(formatPhone(scenario.applicant.phone))
  const [stage, setStage] = useState('enter') // enter | code
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const digits = phone.replace(/\D/g, '')

  const send = async () => {
    setBusy(true)
    await delay(900)
    setBusy(false)
    setStage('code')
  }

  const verify = async (value = code) => {
    if (value.length < 6) return
    setBusy(true)
    await delay(700)
    setBusy(false)
    if (value !== DEMO_CODE) {
      setError('That code doesn’t match. Try again.')
      setCode('')
      return
    }
    next({ phoneVerified: true })
  }

  return (
    <Screen>
      {stage === 'enter' ? (
        <>
          <ScreenHeader eyebrow="Step 1 · You" title="What’s your mobile number?">
            We’ll text you a code. Your number also lets us securely look up your identity, so you don’t have to type in your name, address or date of birth.
          </ScreenHeader>
          <Card className="space-y-4">
            <label className="block space-y-2">
              <span className="text-sm font-medium text-ink">Mobile number</span>
              <span className="relative block">
                <Smartphone className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  inputMode="tel"
                  autoComplete="off"
                  value={phone}
                  onChange={(e) => setPhone(formatPhone(e.target.value))}
                  className="field-input pl-11 text-lg tracking-wide tabular"
                  placeholder="(555) 010-0000"
                />
              </span>
            </label>
            <DemoHint>A fictional 555 number is prefilled. Any 10 digits work. No text is actually sent.</DemoHint>
          </Card>
          <Actions note="Message and data rates may apply. (Not in this demo.)">
            <PrimaryButton disabled={digits.length !== 10} loading={busy} onClick={send}>Text me a code</PrimaryButton>
          </Actions>
        </>
      ) : (
        <>
          <ScreenHeader eyebrow="Step 1 · You" title="Enter the 6-digit code">
            Sent to {phone}.{' '}
            <button type="button" className="font-semibold text-brand-600" onClick={() => { setStage('enter'); setCode(''); setError('') }}>Change number</button>
          </ScreenHeader>
          <Card className="space-y-5">
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3.5 text-sm text-ink-soft">
              <MessageSquareText className="h-4 w-4 shrink-0 text-brand-500" />
              <span>Your Commercial Lending Demo code is <span className="font-semibold text-ink">••••••</span>. It expires in 10 minutes.</span>
            </div>
            <div className="flex justify-center">
              <InputOTP
                maxLength={6}
                value={code}
                onChange={(v) => { setCode(v); setError(''); if (v.length === 6) verify(v) }}
                autoFocus
              >
                <InputOTPGroup>
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <InputOTPSlot key={i} index={i} className="h-14 w-11 text-xl sm:w-12" />
                  ))}
                </InputOTPGroup>
              </InputOTP>
            </div>
            {error && <p className="text-center text-sm font-medium text-destructive">{error}</p>}
            <DemoHint action="Fill code" onAction={() => { setCode(DEMO_CODE); verify(DEMO_CODE) }}>
              The verification code is <span className="font-mono font-semibold tracking-widest">123456</span>.
            </DemoHint>
          </Card>
          <Actions>
            <PrimaryButton disabled={code.length !== 6} loading={busy} onClick={() => verify()}>Verify</PrimaryButton>
          </Actions>
        </>
      )}
    </Screen>
  )
}

// ── Identity lookup + confirm ────────────────────────────────────────────────
export function Identity() {
  const { state, scenario, patch, next } = useStore()
  const [loading, setLoading] = useState(!state.identity)

  if (loading) {
    return (
      <Screen>
        <ScreenHeader eyebrow="Step 1 · You" title="Verifying your identity" />
        <Processing
          provider="Identity network · simulated (Proof-style)"
          title="Matching your phone to a verified identity"
          subtitle="No documents or Social Security number needed."
          steps={[
            { label: 'Phone possession confirmed', detail: 'One-time code matched', ms: 700 },
            { label: 'Carrier and line-tenure check', detail: 'Postpaid line, active for 6+ years', ms: 1000 },
            { label: 'Identity record match', detail: 'Name, address and date of birth found', ms: 1300 },
            { label: 'Watchlist and fraud screening', detail: 'No matches', ms: 900 },
          ]}
          onDone={() => {
            patch({ identity: { fields: identityFields(scenario), confirmed: false } })
            setLoading(false)
          }}
        />
      </Screen>
    )
  }

  const f = state.identity.fields
  return (
    <Screen>
      <ScreenHeader eyebrow="Step 1 · You" title={`We found you, ${f.firstName.value}. Does this look right?`}>
        These details came from a verified identity record. Fix anything that’s out of date.
      </ScreenHeader>
      <Card className="py-2">
        <div className="flex items-center gap-3 border-b border-slate-100 py-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-verified-bg"><BadgeCheck className="h-5 w-5 text-verified" /></span>
          <div>
            <p className="font-semibold text-ink">{f.firstName.value} {f.lastName.value}</p>
            <p className="text-xs text-ink-muted">Identity verified · 4 of 4 checks passed</p>
          </div>
        </div>
        <FieldList fields={f} labels={IDENTITY_LABELS} section="identity" keys={['firstName', 'lastName', 'dob', 'address', 'email', 'phone']} />
      </Card>
      <Actions>
        <PrimaryButton onClick={() => next({ identity: { ...state.identity, confirmed: true } })}>Yes, that’s me</PrimaryButton>
      </Actions>
    </Screen>
  )
}
