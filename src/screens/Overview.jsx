import { Clock, ShieldCheck, Sparkles, Search } from 'lucide-react'
import { Screen, Actions, PrimaryButton } from '@/components/app/Screen'
import { STEPS } from '@/state/flow'
import { useStore } from '@/state/store'

export default function Overview() {
  const { next } = useStore()
  return (
    <Screen>
      <header className="space-y-3">
        <p className="eyebrow">Business financing</p>
        <h1 className="text-balance text-[28px] font-semibold leading-tight tracking-tight text-ink sm:text-[34px]">
          Five short steps to funding. We’ll do most of the typing.
        </h1>
        <p className="text-[15px] leading-relaxed text-ink-muted">
          We look up what we can from trusted sources, you confirm it, and we only ask for what’s missing.
        </p>
      </header>

      <ol className="card-surface divide-y divide-slate-100">
        {STEPS.map((s, i) => {
          const last = i === STEPS.length - 1
          return (
            <li key={s.id} className="flex gap-4 p-4 sm:p-5">
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${last ? 'bg-brand-500 text-white' : 'bg-brand-50 text-brand-700'}`}>
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="font-semibold text-ink">{s.title}</h2>
                  <span className="flex shrink-0 items-center gap-1 text-xs text-ink-muted"><Clock className="h-3 w-3" />{s.time}</span>
                </div>
                <p className="mt-0.5 text-sm leading-relaxed text-ink-muted">{s.blurb}</p>
              </div>
            </li>
          )
        })}
      </ol>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { icon: Search, title: 'Retrieved, not retyped', body: 'Identity, business records and bank data come from the source.' },
          { icon: Sparkles, title: 'AI reads documents', body: 'If we need a document, we extract the numbers for you.' },
          { icon: ShieldCheck, title: 'No credit impact', body: 'A soft check only, and only with your permission.' },
        ].map(({ icon: Icon, title, body }) => (
          <div key={title} className="rounded-xl bg-white/60 p-4 ring-1 ring-slate-200/70">
            <Icon className="h-4 w-4 text-brand-500" />
            <p className="mt-2 text-sm font-semibold text-ink">{title}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">{body}</p>
          </div>
        ))}
      </div>

      <Actions back={false} note="About 5 minutes · No impact to your credit score">
        <PrimaryButton onClick={() => next()}>Get started</PrimaryButton>
      </Actions>
    </Screen>
  )
}
