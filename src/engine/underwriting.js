import { amortizedPayment, principalForPayment, roundDownTo, money, pct, signedPct, tenureLabel, formatDate, DEMO_TODAY } from '@/lib/format'

// ─────────────────────────────────────────────────────────────────────────────
// Simulated decision engine. Deterministic, illustrative rules chosen to make
// outcomes explainable in a demo. NOT a validated underwriting policy.
// ─────────────────────────────────────────────────────────────────────────────

// Eligibility knockouts mirror a typical published small-business lending
// program: $750K+ annualized revenue (trailing 12 months), 6+ months in
// business, no more than one daily-debit loan, and no open bankruptcies.
// Everything else (credit, cash flow, returned items) drives pricing and size.
export const RULES = {
  minMonthsInBusiness: 6,
  preferredMonthsInBusiness: 24,
  minAnnualRevenue: 750000,
  preferredAnnualRevenue: 1000000,
  maxDailyDebitLoans: 1,
  minCredit: 620,
  preferredCredit: 680,
  maxReturnedItems90d: 3,
  targetDscr: 1.25,
  minDscr: 1.1,
  maxDebtToDeposits: 0.2,
  revenueCap: { term: 0.15, working_capital: 0.12, loc: 0.1 },
}

const PRICING = {
  A: { term: { apr: 0.099, months: 60 }, working_capital: { apr: 0.129, months: 24 }, loc: { apr: 0.115, months: 24 }, fee: 0.01 },
  B: { term: { apr: 0.134, months: 36 }, working_capital: { apr: 0.164, months: 18 }, loc: { apr: 0.149, months: 24 }, fee: 0.02 },
  C: { term: { apr: 0.179, months: 36 }, working_capital: { apr: 0.219, months: 12 }, loc: { apr: 0.199, months: 24 }, fee: 0.03 },
}

export const PRODUCTS = {
  term: {
    id: 'term',
    name: 'Business term loan',
    blurb: 'One lump sum with fixed monthly payments. Built for equipment, expansion and one-time investments.',
  },
  working_capital: {
    id: 'working_capital',
    name: 'Working capital loan',
    blurb: 'A shorter loan for inventory, payroll and near-term needs. Pay it off faster, owe less interest.',
  },
  loc: {
    id: 'loc',
    name: 'Business line of credit',
    blurb: 'Draw what you need, when you need it. Pay interest only on what you use.',
    revolving: true,
  },
}

const status = (ok, warn) => (ok ? 'pass' : warn ? 'caution' : 'fail')

function factor(id, label, value, threshold, st, explain) {
  return { id, label, value, threshold, status: st, explain }
}

export function underwrite({ scenario, analysis, needs, answers, resolutions, monthsInBusiness, role, docTypes = [] }) {
  const requested = needs.amount
  const revenue = analysis.annualizedRevenue
  const credit = scenario.credit.score
  const seasonalConfirmed = answers.seasonal === 'yes'
  const lenderAnswers = analysis.lenders.map((l) => answers[`lender-${l.id}`])
  const hasMca = lenderAnswers.includes('mca')

  // ── Factors ────────────────────────────────────────────────────────────────
  const factors = []

  factors.push(factor('revenue', 'Annual revenue (bank-verified)', money(revenue), `${money(RULES.minAnnualRevenue)}+ annualized`,
    status(revenue >= RULES.preferredAnnualRevenue, revenue >= RULES.minAnnualRevenue),
    revenue >= RULES.minAnnualRevenue
      ? `Annualized from the last ${analysis.monthsOfData} months of deposits.`
      : `Below the ${money(RULES.minAnnualRevenue)} minimum, annualized from the last ${analysis.monthsOfData} months of deposits.`))

  factors.push(factor('tib', 'Time in business', tenureLabel(monthsInBusiness), `${RULES.minMonthsInBusiness}+ months`,
    status(monthsInBusiness >= RULES.preferredMonthsInBusiness, monthsInBusiness >= RULES.minMonthsInBusiness),
    monthsInBusiness >= RULES.preferredMonthsInBusiness ? 'Established operating history.' : monthsInBusiness >= RULES.minMonthsInBusiness ? 'Meets the minimum; limited history.' : `Below the ${RULES.minMonthsInBusiness}-month minimum.`))

  const dailyLoans = analysis.lenders.filter((l) => l.cadence === 'daily').length
  factors.push(factor('daily', 'Daily-debit loans', String(dailyLoans), `No more than ${RULES.maxDailyDebitLoans}`,
    dailyLoans === 0 ? 'pass' : dailyLoans <= RULES.maxDailyDebitLoans ? 'caution' : 'fail',
    dailyLoans === 0
      ? 'No daily-debit loans or cash advances.'
      : dailyLoans <= RULES.maxDailyDebitLoans
        ? 'One daily-debit loan on file. Allowed, but it reduces available cash flow.'
        : 'More than one daily-debit loan (stacking).'))

  const bankruptcies = scenario.credit.openBankruptcies ?? 0
  factors.push(factor('bankruptcy', 'Open bankruptcies', bankruptcies ? String(bankruptcies) : 'None', 'None',
    bankruptcies ? 'fail' : 'pass',
    bankruptcies ? 'Open bankruptcy on the credit file.' : 'None on the principal’s or the business’s credit file.'))

  factors.push(factor('credit', 'Principal credit score (Experian soft pull)', String(credit), `${RULES.preferredCredit}+ for best pricing`,
    status(credit >= RULES.preferredCredit, true),
    credit >= RULES.preferredCredit ? 'Strong payment history.' : credit >= RULES.minCredit ? 'Acceptable, priced accordingly.' : `Weaker profile (utilization ${pct(scenario.credit.utilization)}); priced in the highest tier.`))

  const stable = analysis.volatility <= 0.25
  factors.push(factor('stability', 'Cash-flow stability', analysis.seasonal ? 'Seasonal' : `${pct(analysis.volatility)} variation`, 'Consistent month to month',
    stable ? 'pass' : analysis.volatility <= 0.6 ? 'caution' : 'fail',
    stable ? 'Deposits are consistent month to month.' : seasonalConfirmed ? 'Seasonal pattern you confirmed. Evaluated across the full year.' : 'Deposits vary significantly month to month.'))

  const trendOk = analysis.quarterTrend >= -0.1
  factors.push(factor('trend', 'Revenue trend', seasonalConfirmed ? 'Seasonal (expected)' : signedPct(analysis.quarterTrend), 'Flat or growing',
    seasonalConfirmed ? 'pass' : status(trendOk, analysis.quarterTrend >= -0.25),
    seasonalConfirmed ? 'Recent dip matches your normal slow season.' : trendOk ? 'Recent deposits are holding steady or growing.' : 'Deposits have declined over the last quarter.'))

  const nsf = analysis.nsf.count90d
  factors.push(factor('nsf', 'Returned & overdraft items (90 days)', String(nsf), `${RULES.maxReturnedItems90d} or fewer`,
    status(nsf === 0, true),
    nsf === 0 ? 'No returned items.' : nsf <= RULES.maxReturnedItems90d ? 'Isolated occurrence.' : 'Frequent returned items signal cash-flow strain.'))

  const dtd = analysis.debtToDeposits
  factors.push(factor('debt', 'Existing debt payments', analysis.existingDebtMonthly ? `${money(analysis.existingDebtMonthly)}/mo (${pct(dtd)})` : 'None', `Under ${pct(RULES.maxDebtToDeposits)} of deposits`,
    hasMca ? (dtd > RULES.maxDebtToDeposits ? 'fail' : 'caution') : status(dtd <= 0.1, dtd <= RULES.maxDebtToDeposits),
    hasMca ? 'An active cash advance takes a daily share of revenue; stacking adds risk.' : dtd === 0 ? 'No existing lender obligations.' : 'Existing loans are manageable relative to revenue.'))

  // Tier from credit, then one notch worse if the picture has several soft spots.
  let tier = credit >= 720 ? 'A' : credit >= 660 ? 'B' : 'C'
  const softSpots = factors.filter((f) => f.status !== 'pass').length
  if (softSpots >= 3 && tier !== 'C') tier = tier === 'A' ? 'B' : 'C'
  const price = PRICING[tier]

  const cads = analysis.cadsMonthly
  const termPmt = amortizedPayment(requested, price.term.apr, price.term.months)
  const dscr = cads > 0 ? cads / (analysis.existingDebtMonthly + termPmt) : 0
  factors.push(factor('dscr', 'Debt service coverage (DSCR)', cads > 0 ? `${dscr.toFixed(2)}×` : 'Negative', `${RULES.targetDscr.toFixed(2)}× target`,
    status(dscr >= RULES.targetDscr, dscr >= RULES.minDscr),
    cads > 0
      ? `Operating cash flow of ${money(cads)}/mo covers existing payments plus the new one ${dscr.toFixed(2)} times.`
      : 'Regular expenses exceed deposits, so there is no cash flow to cover a new payment.'))

  const share = revenue ? requested / revenue : 1
  factors.push(factor('size', 'Request vs. revenue', pct(share), `Up to ${pct(RULES.revenueCap.term)} of annual revenue`,
    share <= RULES.revenueCap.term ? 'pass' : 'caution',
    share <= RULES.revenueCap.term ? 'Request is proportionate to revenue.' : 'Request is large relative to revenue; offers are sized to stay proportionate.'))

  // ── Sizing ────────────────────────────────────────────────────────────────
  const paymentCap = cads / RULES.targetDscr - analysis.existingDebtMonthly
  const offers = Object.keys(PRODUCTS)
    .map((pid) => {
      const p = price[pid]
      const max = roundDownTo(Math.min(RULES.revenueCap[pid] * revenue, principalForPayment(paymentCap, p.apr, p.months)), 5000)
      if (max < 10000) return null
      const amount = Math.min(requested, max)
      return { ...PRODUCTS[pid], apr: p.apr, months: p.months, fee: price.fee, max, amount, min: 10000 }
    })
    .filter(Boolean)

  const knockouts = factors.filter((f) => ['revenue', 'tib', 'daily', 'bankruptcy'].includes(f.id) && f.status === 'fail')
  const declined = knockouts.length > 0 || paymentCap <= 0 || offers.length === 0

  // ── Recommendation ─────────────────────────────────────────────────────────
  let recommended = 'term'
  if (seasonalConfirmed || needs.structure === 'loc') recommended = 'loc'
  else if (needs.structure === 'term' || ['equipment', 'expansion', 'refinance'].includes(needs.purpose)) recommended = 'term'
  else if (['inventory', 'working_capital', 'hiring'].includes(needs.purpose)) recommended = 'working_capital'
  if (!offers.find((o) => o.id === recommended) && offers[0]) recommended = offers[0].id
  offers.sort((a, b) => (a.id === recommended ? -1 : b.id === recommended ? 1 : 0))

  // ── Conditions ─────────────────────────────────────────────────────────────
  const conditions = []
  const owner = scenario.business.owners[0]
  if (role === 'representative') conditions.push(`Owner consent from ${owner.name} (e-consent request sent — simulated)`)
  analysis.lenders.forEach((l) => {
    if (answers[`lender-${l.id}`] === 'term_loan' && docTypes.includes('debt_schedule')) conditions.push(`Confirm ${l.displayName} payoff balance at closing`)
  })
  if (resolutions['revenue-gap'] === 'second_account') conditions.push('Verify the second deposit account before funding')
  if (resolutions['revenue-gap'] === 'unsure') conditions.push('Accountant reconciliation of P&L revenue to bank deposits')
  const maxOffer = offers.reduce((m, o) => Math.max(m, o.max), 0)
  const cautionCount = factors.filter((f) => f.status === 'caution').length
  if (!declined && cautionCount > 0 && !docTypes.includes('tax_return_business')) {
    conditions.push(`Final review of your 2025 business tax return (Form ${scenario.business.taxForm})`)
  }

  const statusLabel = declined ? 'declined' : conditions.length > 0 || cautionCount > 1 ? 'conditional' : 'approved'

  // ── Decline: reasons and the path forward ─────────────────────────────────
  const reasons = declined ? factors.filter((f) => f.status === 'fail') : []
  const improvements = []
  if (declined) {
    const est = new Date(scenario.business.established)
    const eligibleOn = new Date(est.getFullYear(), est.getMonth() + RULES.minMonthsInBusiness, est.getDate())
    const failed = (id) => factors.find((f) => f.id === id)?.status === 'fail'
    if (failed('revenue')) improvements.push({ title: `Reach ${money(RULES.minAnnualRevenue)} in annualized revenue`, detail: `Deposits currently annualize to ${money(revenue)}.` })
    if (failed('tib')) improvements.push({ title: `Reach ${RULES.minMonthsInBusiness} months in business`, detail: `You’ll hit this milestone on ${formatDate(eligibleOn.toISOString().slice(0, 10))}.` })
    if (failed('daily')) improvements.push({ title: `Pay down to no more than ${RULES.maxDailyDebitLoans} daily-debit loan`, detail: 'Multiple daily debits take too large a share of revenue.' })
    else if (hasMca) improvements.push({ title: 'Finish or pay down the cash advance', detail: 'Daily debits reduce the cash flow available for a new payment.' })
    if (failed('bankruptcy')) improvements.push({ title: 'Resolve the open bankruptcy', detail: 'Applications are eligible once it’s discharged or dismissed.' })
    if (nsf > RULES.maxReturnedItems90d) improvements.push({ title: 'Go 90 days without returned items', detail: 'Keeping a small cushion in checking avoids overdraft and NSF items.' })
    if (credit < RULES.minCredit) improvements.push({ title: `Raise your credit score above ${RULES.minCredit}`, detail: `Lowering card utilization (now ${pct(scenario.credit.utilization)}) is usually the fastest lever.` })
    if (cads <= 0) improvements.push({ title: 'Show three months of positive cash flow', detail: 'Deposits consistently above regular expenses.' })
  }
  const revisit = new Date(Math.max(
    new Date(scenario.business.established).setMonth(new Date(scenario.business.established).getMonth() + RULES.minMonthsInBusiness),
    new Date(DEMO_TODAY).setDate(DEMO_TODAY.getDate() + 90),
  ))

  return {
    status: statusLabel,
    tier,
    factors,
    offers: declined ? [] : offers,
    recommended,
    maxOffer,
    requested,
    conditions,
    reasons,
    improvements,
    revisitDate: revisit.toISOString().slice(0, 10),
    metrics: { revenue, cads, dscr, paymentCap, existingDebt: analysis.existingDebtMonthly, credit },
  }
}

export function offerTerms(offer, amount) {
  const payment = amortizedPayment(amount, offer.apr, offer.months)
  const fee = amount * offer.fee
  if (offer.revolving) {
    return { payment, interestOnly: (amount * offer.apr) / 12, fee, totalInterest: null }
  }
  return { payment, fee, totalInterest: payment * offer.months - amount }
}
