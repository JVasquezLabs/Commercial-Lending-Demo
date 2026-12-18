import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Loader2 } from 'lucide-react'
import { useStore } from '@/state/store'
import { cn } from '@/lib/utils'

/**
 * Animated checklist that stands in for third-party calls.
 * steps: [{ label, detail?, ms }]
 */
export default function Processing({ title, subtitle, provider, steps, onDone, className }) {
  const { state } = useStore()
  const [active, setActive] = useState(0)
  const done = useRef(false)
  const factor = state.fast ? 0.3 : 1

  useEffect(() => {
    if (active >= steps.length) {
      if (!done.current) {
        done.current = true
        const t = setTimeout(() => onDone?.(), 350 * factor)
        return () => clearTimeout(t)
      }
      return undefined
    }
    const t = setTimeout(() => setActive((a) => a + 1), (steps[active].ms ?? 900) * factor)
    return () => clearTimeout(t)
  }, [active, steps, onDone, factor])

  const progress = Math.min(1, active / steps.length)

  return (
    <div className={cn('card-surface overflow-hidden', className)} role="status" aria-live="polite">
      <div className="h-1 bg-slate-100">
        <motion.div className="h-full bg-brand-500" initial={{ width: 0 }} animate={{ width: `${progress * 100}%` }} transition={{ ease: 'easeOut', duration: 0.4 }} />
      </div>
      <div className="p-5 sm:p-6">
        {provider && <p className="eyebrow mb-2">{provider}</p>}
        {title && <h2 className="text-lg font-semibold text-ink">{title}</h2>}
        {subtitle && <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>}
        <ul className="mt-5 space-y-3.5">
          {steps.map((s, i) => {
            const st = i < active ? 'done' : i === active ? 'active' : 'idle'
            return (
              <li key={s.label} className="flex items-start gap-3">
                <span
                  className={cn(
                    'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-colors',
                    st === 'done' && 'bg-verified text-white',
                    st === 'active' && 'bg-brand-50 text-brand-600',
                    st === 'idle' && 'bg-slate-100 text-slate-300',
                  )}
                >
                  {st === 'done' ? <Check className="h-3 w-3" strokeWidth={3} /> : st === 'active' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
                </span>
                <div className="min-w-0">
                  <p className={cn('text-sm font-medium', st === 'idle' ? 'text-slate-400' : 'text-ink')}>{s.label}</p>
                  {s.detail && st !== 'idle' && (
                    <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-ink-muted">
                      {s.detail}
                    </motion.p>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
