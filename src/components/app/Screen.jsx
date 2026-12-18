import { motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useStore } from '@/state/store'

export function Screen({ children, className }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={cn('space-y-6 pb-28 sm:pb-10', className)}
    >
      {children}
    </motion.section>
  )
}

export function ScreenHeader({ eyebrow, title, children }) {
  return (
    <header className="space-y-2">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h1 className="text-balance text-[26px] font-semibold leading-tight tracking-tight text-ink sm:text-[30px]">{title}</h1>
      {children && <div className="text-pretty text-[15px] leading-relaxed text-ink-muted">{children}</div>}
    </header>
  )
}

export function PrimaryButton({ children, loading, className, icon = true, ...props }) {
  return (
    <button
      type="button"
      {...props}
      disabled={props.disabled || loading}
      className={cn(
        'inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-ink px-6 text-[15px] font-semibold text-white shadow-sm transition',
        'hover:bg-[#13304d] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-200 disabled:cursor-not-allowed disabled:bg-slate-300',
        className,
      )}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {children}
      {icon && !loading ? <ArrowRight className="h-4 w-4" /> : null}
    </button>
  )
}

export function SecondaryButton({ children, className, ...props }) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        'inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-[15px] font-semibold text-ink transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100 disabled:opacity-50',
        className,
      )}
    >
      {children}
    </button>
  )
}

/** Primary action bar. Sticky at the bottom on phones, inline on larger screens. */
export function Actions({ children, back = true, note }) {
  const { back: goBack, state } = useStore()
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-3 backdrop-blur sm:static sm:border-0 sm:bg-transparent sm:p-0">
      {note && <p className="mb-2 text-center text-xs text-ink-muted sm:text-left">{note}</p>}
      <div className="mx-auto flex max-w-xl items-center gap-3 sm:max-w-none">
        {back && state.screen !== 'overview' && (
          <button type="button" onClick={goBack} className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-ink-soft transition hover:bg-slate-50" aria-label="Back">
            <ArrowLeft className="h-4 w-4" />
          </button>
        )}
        <div className="flex flex-1 gap-3 [&>*]:flex-1 sm:[&>*]:flex-none">{children}</div>
      </div>
    </div>
  )
}

export function Card({ className, children, ...props }) {
  return (
    <div className={cn('card-surface p-5 sm:p-6', className)} {...props}>
      {children}
    </div>
  )
}
