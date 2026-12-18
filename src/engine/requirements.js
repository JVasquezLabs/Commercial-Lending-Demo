import { money } from '@/lib/format'
import { RULES } from './underwriting'

export const DOC_TYPES = {
  tax_return_business: { label: 'Business tax return', short: 'Business tax return' },
  tax_return_personal: { label: 'Personal tax return', short: 'Personal tax return' },
  pnl: { label: 'Profit & loss statement (year to date)', short: 'P&L statement' },
  balance_sheet: { label: 'Balance sheet', short: 'Balance sheet' },
  debt_schedule: { label: 'Business debt schedule', short: 'Debt schedule' },
  bank_statement: { label: 'Bank statements', short: 'Bank statements' },
}

/**
 * Decide which documents are still needed. The principle: never ask for a document
 * when the information already came from a verified source.
 */
export function getRequirements({ scenario, analysis, answers, needs, monthsInBusiness }) {
  const waived = [
    { title: 'Bank statements', why: `12 months of transactions came from your bank connection${analysis ? ` (${analysis.transactionCount.toLocaleString()} transactions)` : ''}.` },
    { title: 'Articles of organization', why: 'Verified directly with the Secretary of State.' },
    { title: 'Photo ID', why: 'Your identity was verified through the identity network.' },
  ]

  // If the information we already hold rules out an offer, don't make anyone gather paperwork.
  const knockout =
    monthsInBusiness < RULES.minMonthsInBusiness ||
    (analysis && analysis.annualizedRevenue < RULES.minAnnualRevenue) ||
    (analysis && analysis.lenders.filter((l) => l.cadence === 'daily').length > RULES.maxDailyDebitLoans)
  if (knockout) {
    return {
      required: [],
      waived,
      shortCircuit: 'We already have enough information to give you an answer. No documents needed.',
    }
  }

  const required = []
  const amount = needs?.amount || 0
  const firstName = scenario.applicant.firstName

  if (amount > 150000) {
    required.push({
      id: 'tax_return_business',
      type: 'tax_return_business',
      title: `2025 business tax return (Form ${scenario.business.taxForm})`,
      why: `Requests above ${money(150000)} need a filed return to confirm annual revenue.`,
    })
  }

  analysis?.lenders
    .filter((l) => ['term_loan', 'mca'].includes(answers[`lender-${l.id}`]))
    .slice(0, 1)
    .forEach((l) => {
      required.push({
        id: 'debt_schedule',
        type: 'debt_schedule',
        title: 'Business debt schedule',
        why: `You confirmed ${l.displayName} is existing financing. A debt schedule gives us balances and terms, ${firstName}, so you don’t have to type them in.`,
      })
    })

  if (analysis?.seasonal || (analysis?.volatility ?? 0) > 0.3) {
    required.push({
      id: 'pnl',
      type: 'pnl',
      title: 'Profit & loss statement, Jan–Nov 2026',
      why: 'Your revenue moves with the seasons. A year-to-date P&L shows your margins across busy and slow months.',
    })
  }

  if (amount >= 300000) {
    required.push({
      id: 'balance_sheet',
      type: 'balance_sheet',
      title: 'Balance sheet (most recent)',
      why: 'Larger requests need a view of assets and liabilities.',
    })
  }

  return { required, waived, shortCircuit: null }
}
