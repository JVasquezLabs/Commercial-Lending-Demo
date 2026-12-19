import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Zap, Landmark, ChevronRight, Calculator } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { useStore } from '@/state/store'
import { STEPS, firstScreenOfStep } from '@/state/flow'
import { VISIBLE_SCENARIOS } from '@/scenarios'
import { checkPlaidAvailable } from '@/services/plaid'
import { SourceLegend } from './SourceBadge'
import ResetDemo from './ResetDemo'
import { cn } from '@/lib/utils'

const OPEN_EVENT = 'cld:open-demo-panel'

/** Opens the demo panel from anywhere (the banner's "Demo settings" link). */
// eslint-disable-next-line react-refresh/only-export-components
export const openDemoPanel = () => window.dispatchEvent(new Event(OPEN_EVENT))

const ACCENT = { emerald: 'bg-emerald-500', amber: 'bg-amber-500', rose: 'bg-rose-500' }

export default function DemoPanel() {
  const { state, reset, jump, patch } = useStore()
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
    const onOpen = () => setOpen(true)
    window.addEventListener('keydown', onKey)
    window.addEventListener(OPEN_EVENT, onOpen)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener(OPEN_EVENT, onOpen)
    }
  }, [])

  return (
    <>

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
                        ? 'Uses Plaid’s real connection screen in Sandbox (test data only).'
                        : 'Not available here. Needs the Netlify deployment with Plaid keys.'}
                    </span>
                  </span>
                </span>
                <Switch disabled={!plaidAvailable} checked={plaidAvailable && state.bankMode === 'plaid'} onCheckedChange={(v) => patch({ bankMode: v ? 'plaid' : 'simulated' })} />
              </label>
              <label className={cn('flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-3.5', !(plaidAvailable && state.bankMode === 'plaid') && 'opacity-60')}>
                <span className="flex items-start gap-3">
                  <Calculator className="mt-0.5 h-4 w-4 text-ink-muted" />
                  <span>
                    <span className="block text-sm font-semibold text-ink">Analyze Plaid transactions</span>
                    <span className="block text-xs text-ink-muted">
                      Calculates revenue, cash flow and recurring payments from the transactions Plaid returns, instead of the scenario’s built-in numbers. Falls back to the scenario if Plaid doesn’t return enough data. Requires Live Plaid Sandbox.
                    </span>
                  </span>
                </span>
                <Switch
                  disabled={!(plaidAvailable && state.bankMode === 'plaid')}
                  checked={plaidAvailable && state.bankMode === 'plaid' && state.plaidAnalysis}
                  onCheckedChange={(v) => patch({ plaidAnalysis: v })}
                />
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
