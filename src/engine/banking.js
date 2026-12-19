// Turns raw (synthetic) bank data into the metrics a credit analyst would pull from statements.
// Ported in spirit from the original document-analysis pipeline (verified revenue, trend, red flags),
// but deterministic and client-side.

const CADENCE_PER_MONTH = { daily: 21.7, weekly: 52 / 12, biweekly: 26 / 12, monthly: 1 }
const CADENCE_LABEL = { daily: 'every business day', weekly: 'weekly', biweekly: 'every two weeks', monthly: 'monthly' }

const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0)
const std = (arr) => {
  const m = avg(arr)
  return Math.sqrt(avg(arr.map((v) => (v - m) ** 2)))
}

export const cadenceLabel = (c) => CADENCE_LABEL[c] || c
export const monthlyAmount = (r) => r.amount * (CADENCE_PER_MONTH[r.cadence] ?? 1)

function contiguousLabel(list, all) {
  // Turns a set of month keys into a compact "Apr–Sep" style label.
  if (!list.length) return ''
  const idx = list.map((m) => all.indexOf(m)).sort((a, b) => a - b)
  const name = (i) => new Date(`${all[i]}-15T12:00:00`).toLocaleDateString('en-US', { month: 'short' })
  const runs = []
  let start = idx[0]
  let prev = idx[0]
  for (let i = 1; i <= idx.length; i += 1) {
    if (idx[i] !== prev + 1) {
      runs.push(start === prev ? name(start) : `${name(start)}–${name(prev)}`)
      start = idx[i]
    }
    prev = idx[i]
  }
  return runs.join(', ')
}

export function analyzeBanking(banking) {
  const { opex } = banking
  let prev = banking.priorBalance
  const months = banking.months.map((m) => {
    const withdrawals = m.deposits - (m.endBalance - prev)
    // Plaid-derived months carry actual expenses; scenario months use the scenario's cost model.
    const operatingExpenses = m.operatingExpenses ?? opex.fixed + opex.ratio * m.deposits
    prev = m.endBalance
    return { ...m, withdrawals, operatingExpenses, operatingCashFlow: m.deposits - operatingExpenses }
  })

  const deps = months.map((m) => m.deposits)
  const avgMonthlyDeposits = avg(deps)
  const totalDeposits = deps.reduce((a, b) => a + b, 0)
  const annualizedRevenue = avgMonthlyDeposits * 12
  const volatility = avgMonthlyDeposits ? std(deps) / avgMonthlyDeposits : 0

  const recent = avg(deps.slice(-3))
  const prior = avg(deps.slice(-6, -3))
  const quarterTrend = prior ? recent / prior - 1 : 0

  const max = Math.max(...deps)
  const min = Math.min(...deps)
  const seasonal = months.length >= 12 && min > 0 && max / min >= 2.5
  const all = months.map((m) => m.month)
  const peakMonths = seasonal ? months.filter((m) => m.deposits >= avgMonthlyDeposits * 1.2).map((m) => m.month) : []
  const lowMonths = seasonal ? months.filter((m) => m.deposits <= avgMonthlyDeposits * 0.6).map((m) => m.month) : []

  const recurring = banking.recurring.map((r) => ({ ...r, monthly: monthlyAmount(r) }))
  const lenders = recurring.filter((r) => r.category === 'lender')
  const existingDebtMonthly = lenders.reduce((a, r) => a + r.monthly, 0)

  const cadsMonthly = avg(months.map((m) => m.operatingCashFlow))
  const balances = months.map((m) => m.endBalance)
  const checking = banking.accounts.find((a) => a.type === 'checking') || banking.accounts[0]

  return {
    source: banking.source || 'scenario',
    months,
    monthsOfData: months.length,
    totalDeposits,
    avgMonthlyDeposits,
    annualizedRevenue,
    volatility,
    quarterTrend,
    seasonal,
    peakLabel: contiguousLabel(peakMonths, all),
    lowLabel: contiguousLabel(lowMonths, all),
    recurring,
    lenders,
    existingDebtMonthly,
    debtToDeposits: avgMonthlyDeposits ? existingDebtMonthly / avgMonthlyDeposits : 0,
    cadsMonthly,
    avgBalance: avg(balances),
    lowBalance: Math.min(...balances),
    currentBalance: checking.balance,
    account: checking,
    nsf: banking.nsf,
    transactionCount: banking.transactionCount,
  }
}

/** Plain-language observations shown on the banking summary. */
export function bankingInsights(a) {
  const out = []
  if (a.seasonal) {
    out.push({ tone: 'info', title: `Seasonal revenue — peaks ${a.peakLabel}, slows ${a.lowLabel}`, detail: 'We’ll evaluate cash flow across the full year, not just recent months.' })
  } else if (a.quarterTrend >= 0.02) {
    out.push({ tone: 'good', title: `Deposits up ${Math.round(a.quarterTrend * 100)}% vs. the prior quarter`, detail: 'Steady, growing revenue strengthens your application.' })
  } else if (a.quarterTrend <= -0.1) {
    out.push({ tone: 'warn', title: `Deposits down ${Math.abs(Math.round(a.quarterTrend * 100))}% vs. the prior quarter`, detail: 'Recent declines affect how much we can offer.' })
  } else {
    out.push({ tone: 'good', title: 'Stable monthly deposits', detail: 'Consistent revenue month to month.' })
  }

  if (a.lenders.length === 0) {
    out.push({ tone: 'good', title: 'No existing lender payments found', detail: 'Nothing to refinance or stack against.' })
  } else {
    a.lenders.forEach((l) => {
      out.push({
        tone: l.ambiguous ? 'ask' : 'info',
        title: `${l.displayName} — ${cadenceLabel(l.cadence)} payments`,
        detail: l.ambiguous ? 'Looks like financing. We’ll ask you to confirm.' : 'Recognized as equipment financing. No action needed.',
      })
    })
  }

  if (a.nsf.count90d === 0) out.push({ tone: 'good', title: 'No overdrafts or returned items', detail: 'Clean account history over the last 90 days.' })
  else if (a.nsf.count90d < 4) out.push({ tone: 'warn', title: `${a.nsf.count90d} overdraft item in the last 90 days`, detail: 'Minor and isolated. Noted, not disqualifying.' })
  else out.push({ tone: 'bad', title: `${a.nsf.count90d} returned or overdraft items in 90 days`, detail: 'Frequent returned items signal cash-flow strain.' })

  if (a.cadsMonthly <= 0) out.push({ tone: 'bad', title: 'Expenses exceed deposits on average', detail: 'Operating cash flow is negative after regular expenses.' })
  return out
}
