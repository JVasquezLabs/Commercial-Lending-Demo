import { useState } from 'react'
import { BadgeCheck, Smartphone, MessageSquareText, Timer, ShieldCheck, BellOff, Lock } from 'lucide-react'
import { Screen, ScreenHeader, Actions, PrimaryButton, Card } from '@/components/app/Screen'
import DemoHint from '@/components/app/DemoHint'
import Processing from '@/components/app/Processing'
import FieldList from '@/components/app/FieldList'
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp'
import { useStore, useDelay } from '@/state/store'
import { identityFields, IDENTITY_LABELS } from '@/state/fields'
import { formatPhone } from '@/lib/format'

const DEMO_CODE = '123456'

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
          <ScreenHeader eyebrow="Step 1 · You" title="Start with your mobile number">
            One number replaces a page of forms. We use it to verify you and pull your details securely, so there’s no name, address or date of birth to type.
          </ScreenHeader>
          <div className="flex items-center gap-3 rounded-2xl bg-brand-50 px-4 py-3.5 ring-1 ring-brand-100">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white shadow-sm"><Timer className="h-4 w-4 text-brand-600" /></span>
            <p className="text-sm leading-snug text-brand-900"><span className="font-semibold">Saves about 10 minutes.</span> Most of your application fills itself in from here.</p>
          </div>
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
          <ul className="grid gap-2.5 sm:grid-cols-3">
            {[
              { icon: ShieldCheck, text: 'Used only to verify it’s you' },
              { icon: BellOff, text: 'No calls or texts without your OK' },
              { icon: Lock, text: 'We never sell your data' },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-2.5 rounded-xl bg-white px-3.5 py-3 text-[13px] font-medium text-ink-soft ring-1 ring-slate-200">
                <Icon className="h-4 w-4 shrink-0 text-verified" />{text}
              </li>
            ))}
          </ul>
          <Actions note="We’ll send one verification text. Msg & data rates may apply.">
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
