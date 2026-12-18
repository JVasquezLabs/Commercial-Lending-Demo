import { cn } from '@/lib/utils'

export function LogoMark({ className }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('h-8 w-8', className)} aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#0B1F33" />
      <path d="M9 22.5V14l7-5 7 5v8.5h-4.5V17h-5v5.5z" fill="#fff" />
      <rect x="21.5" y="7" width="3.5" height="7" rx="1" fill="#5F82F3" />
    </svg>
  )
}

export default function Logo({ className, compact = false }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark />
      {!compact && (
        <span className="leading-none">
          <span className="block text-[15px] font-semibold tracking-tight text-ink">Commercial Lending</span>
          <span className="block text-[11px] font-medium uppercase tracking-[0.14em] text-ink-muted">Demo</span>
        </span>
      )}
    </span>
  )
}
