import { cadenceLabel } from './banking'
import { money, formatDate } from '@/lib/format'

// Adaptive questions: only asked when the data raises something we can't resolve on our own.

export function getQuestions(analysis) {
  if (!analysis) return []
  const qs = []

  analysis.lenders
    .filter((l) => l.ambiguous)
    .forEach((l) => {
      const isDaily = l.cadence === 'daily'
      qs.push({
        id: `lender-${l.id}`,
        kind: 'lender',
        lenderId: l.id,
        title: isDaily ? `Is ${l.displayName} a cash advance?` : `Is ${l.displayName} an existing business loan?`,
        why: 'Existing financing affects how much you can comfortably take on. If it’s a loan, we can read its terms from a debt schedule instead of asking you.',
        evidence: [
          `${money(l.amount)} ${cadenceLabel(l.cadence)} since ${formatDate(l.firstSeen)}`,
          `${l.payments} payments found · about ${money(l.monthly)}/month`,
        ],
        options: [
          { value: 'term_loan', label: 'Yes — it’s a business loan' },
          { value: 'mca', label: 'Yes — it’s a merchant cash advance' },
          { value: 'other', label: 'No — it’s something else' },
        ],
      })
    })

  if (analysis.seasonal) {
    qs.push({
      id: 'seasonal',
      kind: 'seasonal',
      title: 'Is your business seasonal?',
      why: 'If so, we’ll judge your cash flow across the whole year, and a line of credit may fit better than a lump sum.',
      evidence: [`Deposits peak ${analysis.peakLabel}`, `Deposits slow ${analysis.lowLabel}`],
      options: [
        { value: 'yes', label: 'Yes — busy and slow seasons are normal for us' },
        { value: 'no', label: 'No — this year was unusual' },
      ],
    })
  }

  if (analysis.nsf.count90d >= 3) {
    qs.push({
      id: 'nsf',
      kind: 'nsf',
      title: 'Anything we should know about recent returned items?',
      why: 'Context helps. Your answer is shared with the reviewer alongside the data.',
      evidence: [`${analysis.nsf.count90d} returned or overdraft items in the last 90 days`, `${money(analysis.nsf.fees)} in fees`],
      options: [
        { value: 'timing', label: 'Timing — a customer paid late' },
        { value: 'slow_sales', label: 'Sales have been slower than expected' },
        { value: 'skip', label: 'I’d rather not say' },
      ],
    })
  }

  return qs
}

export const ANSWER_LABELS = {
  term_loan: 'Business loan',
  mca: 'Merchant cash advance',
  other: 'Not financing',
  yes: 'Yes, seasonal',
  no: 'Not seasonal',
  timing: 'Customer paid late',
  slow_sales: 'Slower sales',
  skip: 'Prefer not to say',
}
