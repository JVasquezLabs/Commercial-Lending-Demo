import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SlidersHorizontal, Zap, Landmark, ChevronRight } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { useStore } from '@/state/store'
import { STEPS, firstScreenOfStep } from '@/state/flow'
import { VISIBLE_SCENARIOS } from '@/scenarios'
import { checkPlaidAvailable } from '@/services/plaid'
import { SourceLegend } from './SourceBadge'
import ResetDemo from './ResetDemo'
import { cn } from '@/lib/utils'

const ACCENT = { emerald: 'bg-emerald-500', amber: 'bg-amber-500', rose: 'bg-rose-500' }

export default function DemoPanel() {
  const { state, scenario, reset, jump, patch } = useStore()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const [plaidAvailable, setPlaidAvailable] = useState(false)

  useEffect(() => {
    checkPlaidAvailable().then(setPlaidAvailable)
  }, [])

  useEffect(() => {
    // Shift + D toggles the panel for presenters.
    const onKey = (e) => {
      if (e.shiftKey && e.key.toLowerCase() === 'd' && !['INPUT', 'TEXTAREA'].includes(e.target.tagName)) setOpen((o) => !o)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-[88px] right-4 z-40 inline-flex items-center gap-2 rounded-full bg-ink/90 px-3.5 py-2 text-xs font-semibold text-white shadow-lift backdrop-blur transition hover:bg-ink sm:bottom-5"
        aria-label="Open demo controls"
      >
        <SlidersHorizontal className="h-3.5 w-3.5" />
        Demo
        <span className={cn('h-2 w-2 rounded-full', ACCENT[scenario.accent])} />
      </button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader className="text-left">
            <SheetTitle>Demo controls</SheetTitle>
            <SheetDescription>Switch borrower scenarios, jump between steps, or reset. Shortcut: Shift + D.</SheetDescription>
          </SheetHeader>

          <div className="mt-6 space-y-7">
            <section className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted">Scenario</h3>
              {VISIBLE_SCENARIOS.map((s) => {
                const selected = s.id === state.scenarioId
                return (
                  <button
                    key={s.id}
                    type="button"
                    data-selected={selected}
                    onClick={() => reset(s.id)}
                    className="choice items-start"
                  >
                    <span className={cn('mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full', ACCENT[s.accent])} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-ink">{s.order}. {s.label}</span>
                        <span className="text-xs text-ink-muted">{s.applicant.firstName} · {s.business.dba}</span>
                      </span>
                      <span className="mt-1 block text-xs leading-relaxed text-ink-muted">{s.summary}</span>
                      <span className="mt-2 flex flex-wrap gap-1">
                        {s.expect.map((e) => (
                          <span key={e} className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] text-ink-soft">{e}</span>
                        ))}
                      </span>
                    </span>
                  </button>
                )
              })}
              <p className="text-xs text-ink-muted">Choosing a scenario restarts the application.</p>
            </section>

            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted">Jump to step</h3>
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <JumpRow label="Start (overview)" onClick={() => { jump('overview'); navigate('/apply'); setOpen(false) }} />
                {STEPS.map((s, i) => (
                  <JumpRow key={s.id} label={`${i + 1}. ${s.label}`} hint={s.title} onClick={() => { jump(firstScreenOfStep(i)); navigate('/apply'); setOpen(false) }} />
                ))}
                <JumpRow label="Decision & offers" hint="Skip straight to the result" onClick={() => { jump('decision'); navigate('/apply'); setOpen(false) }} />
                <JumpRow label="Underwriter view" hint="The lender’s side, with a Plaid Asset Report" onClick={() => { navigate('/lender'); setOpen(false) }} />
              </div>
              <p className="text-xs text-ink-muted">Earlier steps are completed with this scenario’s data.</p>
            </section>

            <section className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted">Settings</h3>
              <label className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-3.5">
                <span className="flex items-start gap-3">
                  <Zap className="mt-0.5 h-4 w-4 text-ink-muted" />
                  <span>
                    <span className="block text-sm font-semibold text-ink">Fast mode</span>
                    <span className="block text-xs text-ink-muted">Shortens simulated processing delays.</span>
                  </span>
                </span>
                <Switch checked={state.fast} onCheckedChange={(v) => patch({ fast: v })} />
              </label>
              <label className={cn('flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-3.5', !plaidAvailable && 'opacity-60')}>
                <span className="flex items-start gap-3">
                  <Landmark className="mt-0.5 h-4 w-4 text-ink-muted" />
                  <span>
                    <span className="block text-sm font-semibold text-ink">Live Plaid Sandbox</span>
                    <span className="block text-xs text-ink-muted">
                      {plaidAvailable
                        ? 'The one exception to browser-only: calls Plaid’s Sandbox (test data only) through a server function. Cash-flow analysis still uses the scenario’s synthetic history.'
                        : 'Not available here. Needs the Netlify deployment with Plaid keys.'}
                    </span>
                  </span>
                </span>
                <Switch disabled={!plaidAvailable} checked={plaidAvailable && state.bankMode === 'plaid'} onCheckedChange={(v) => patch({ bankMode: v ? 'plaid' : 'simulated' })} />
              </label>
            </section>

            <section className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted">Data sources</h3>
              <SourceLegend />
            </section>

            <div className="space-y-2">
              <ResetDemo variant="block" className="w-full" onDone={() => setOpen(false)} />
              <p className="text-center text-xs text-ink-muted">Clears all saved progress, scenario and settings. Until then, the demo picks up where it left off, even after closing the browser.</p>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}

function JumpRow({ label, hint, onClick }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center justify-between gap-3 border-b border-slate-100 px-3.5 py-2.5 text-left last:border-0 hover:bg-slate-50">
      <span>
        <span className="block text-sm font-medium text-ink">{label}</span>
        {hint && <span className="block text-xs text-ink-muted">{hint}</span>}
      </span>
      <ChevronRight className="h-4 w-4 text-slate-400" />
    </button>
  )
}
