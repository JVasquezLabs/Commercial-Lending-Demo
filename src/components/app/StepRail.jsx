import { Check } from 'lucide-react'
import { STEPS, stepOf } from '@/state/flow'
import { useStore } from '@/state/store'
import { cn } from '@/lib/utils'

export default function StepRail() {
  const { state } = useStore()
  const current = stepOf(state.screen)
  const done = state.funded ? STEPS.length : current
  return (
    <nav aria-label="Application progress">
      <ol className="flex items-center gap-1.5 sm:gap-2">
        {STEPS.map((s, i) => {
          const st = i < done ? 'done' : i === current ? 'active' : 'idle'
          return (
            <li key={s.id} className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className={cn('h-1.5 rounded-full transition-colors duration-500', st === 'done' ? 'bg-brand-500' : st === 'active' ? 'bg-brand-300' : 'bg-slate-200')} />
              <span className={cn('flex items-center gap-1 truncate text-[11px] font-semibold sm:text-xs', st === 'idle' ? 'text-slate-400' : 'text-ink')}>
                {st === 'done' && <Check className="hidden h-3 w-3 text-brand-500 sm:block" strokeWidth={3} />}
                {s.label}
              </span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
