import { FlaskConical } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Visible helper text telling a demo user what to type or click in a simulated step. */
export default function DemoHint({ children, action, onAction, className }) {
  return (
    <div className={cn('flex items-start gap-3 rounded-xl border border-dashed border-amber-300 bg-amber-50/70 px-3.5 py-3 text-[13px] leading-relaxed text-amber-900', className)}>
      <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
      <div className="flex-1">
        <span className="font-semibold">Demo: </span>
        {children}
      </div>
      {action && (
        <button type="button" onClick={onAction} className="shrink-0 rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900 transition hover:bg-amber-200">
          {action}
        </button>
      )}
    </div>
  )
}
