import { ShieldCheck, Sparkles, UserRound, PencilLine } from 'lucide-react'
import { cn } from '@/lib/utils'

const STYLES = {
  verified: { icon: ShieldCheck, label: 'Verified', cls: 'bg-verified-bg text-verified ring-verified-ring' },
  extracted: { icon: Sparkles, label: 'Extracted', cls: 'bg-extracted-bg text-extracted ring-extracted-ring' },
  provided: { icon: UserRound, label: 'From you', cls: 'bg-provided-bg text-provided ring-provided-ring' },
  corrected: { icon: PencilLine, label: 'Corrected', cls: 'bg-provided-bg text-provided ring-provided-ring' },
}

export function sourceKey(source, via) {
  if (source === 'provided' && via === 'You corrected this') return 'corrected'
  return source
}

/**
 * Where a value came from.
 * lender: borrower-provided values read "Borrower" (lender-side screens).
 * iconOnly: just the icon; the label and source show on hover.
 */
export default function SourceBadge({ source, via, showVia = false, lender = false, iconOnly = false, className }) {
  const key = sourceKey(source, via)
  const s = STYLES[key] || STYLES.provided
  const Icon = s.icon
  const label = lender && key === 'provided' ? 'Borrower' : lender && key === 'corrected' ? 'Corrected by borrower' : s.label
  const tip = via && !(lender && via === 'Borrower') ? `${label} · ${via}` : label
  if (iconOnly) {
    return (
      <span title={tip} aria-label={tip} className={cn('inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full ring-1 ring-inset', s.cls, className)}>
        <Icon className="h-3 w-3" strokeWidth={2.5} />
      </span>
    )
  }
  return (
    <span
      title={tip}
      className={cn('inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset', s.cls, className)}
    >
      <Icon className="h-3 w-3" strokeWidth={2.5} />
      {label}
      {showVia && via && !(lender && via === 'Borrower') && <span className="font-medium opacity-75">· {via}</span>}
    </span>
  )
}

export function SourceLegend({ className }) {
  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      <SourceBadge source="verified" via="from a source of record" showVia />
      <SourceBadge source="extracted" via="read from a document by AI" showVia />
      <SourceBadge source="provided" via="entered by the borrower" showVia />
    </div>
  )
}
