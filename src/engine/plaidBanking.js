import { DEMO_TODAY } from '@/lib/format'

// Builds the bank profile the analysis engine expects (the same shape as a
// scenario's `banking`) from transactions Plaid returned. Used only when
// "Analyze Plaid transactions" is on. Returns null when the data isn't
// sufficient, and the app falls back to the scenario's numbers.
//
// Plaid sign convention: positive amount = money out, negative = money in.

const OWNER_TRANSFER = /TRANSFER TO OWNER|OWNER DISTRIBUTION|ZELLE FROM/i
const RETURNED = /\bNSF\b|OVERDRAFT|RETURNED ITEM/i
const LENDER = /ADVANCE|CAPITAL|LOAN|LENDING|FINANCE|FUNDING/i
const ASSET_FINANCE = /TRUCK|AUTO|EQUIPMENT|VEHICLE/i

const median = (arr) => {
  const s = [...arr].sort((a, b) => a - b)
  return s.length ? s[Math.floor(s.length / 2)] : 0
}
const daysBetween = (a, b) => (new Date(`${b}T12:00:00`) - new Date(`${a}T12:00:00`)) / 86400000
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function cadenceOf(dates) {
  const gaps = dates.slice(1).map((d, i) => daysBetween(dates[i], d))
  const g = median(gaps)
  if (g <= 2) return 'daily'
  if (g >= 5 && g <= 9) return 'weekly'
  if (g >= 12 && g <= 16) return 'biweekly'
  if (g >= 26 && g <= 35) return 'monthly'
  return null
}

function detectRecurring(outflows, scenario) {
  const byName = {}
  outflows.forEach((t) => {
    if (OWNER_TRANSFER.test(t.name) || RETURNED.test(t.name)) return
    ;(byName[t.name] ||= []).push(t)
  })
  const known = Object.fromEntries(scenario.banking.recurring.map((r) => [r.merchant, r]))

  return Object.entries(byName)
    .map(([name, list]) => {
      if (list.length < 3) return null
      const amounts = list.map((t) => t.amount)
      const typical = median(amounts)
      // Recurring means the same amount each time (within 2%).
      if (!amounts.every((x) => Math.abs(x - typical) <= typical * 0.02)) return null
      const dates = list.map((t) => t.date).sort()
      const cadence = cadenceOf(dates)
      if (!cadence) return null

      const match = known[name]
      const base = {
        merchant: name,
        cadence,
        amount: Math.round(typical * 100) / 100,
        firstSeen: dates[0],
        payments: list.length,
      }
      if (match) return { ...match, ...base, id: match.id }
      if (LENDER.test(name)) {
        return { ...base, id: slug(name), displayName: name, category: 'lender', ambiguous: !ASSET_FINANCE.test(name), kind: ASSET_FINANCE.test(name) ? 'equipment' : undefined }
      }
      return { ...base, id: slug(name), category: /PAYROLL/i.test(name) ? 'payroll' : /RENT|PROPERT|LEASE|REALTY/i.test(name) ? 'rent' : 'expense' }
    })
    .filter(Boolean)
}

export function bankingFromPlaid({ accounts, transactions }, scenario) {
  if (!accounts?.length || !transactions?.length) return null
  const checking = accounts.find((a) => a.subtype === 'checking') || accounts[0]
  const txns = transactions.filter((t) => !t.accountId || t.accountId === checking.id).sort((a, b) => (a.date < b.date ? -1 : 1))
  if (txns.length < 20) return null

  // Monthly totals; skip thin, partial months.
  const byMonth = {}
  txns.forEach((t) => {
    const m = t.date.slice(0, 7)
    ;(byMonth[m] ||= []).push(t)
  })
  const monthKeys = Object.keys(byMonth).sort().filter((m) => byMonth[m].length >= 5)
  if (monthKeys.length < 3) return null

  const outflows = txns.filter((t) => t.amount > 0)
  const recurring = detectRecurring(outflows, scenario)
  const lenderNames = new Set(recurring.filter((r) => r.category === 'lender').map((r) => r.merchant))

  // Work month-end balances back from Plaid's current balance.
  const net = (list) => list.reduce((s, t) => s - t.amount, 0)
  const current = checking.balance ?? 0
  const months = monthKeys.map((m) => {
    const list = byMonth[m]
    const deposits = list.filter((t) => t.amount < 0).reduce((s, t) => s - t.amount, 0)
    const operatingExpenses = list
      .filter((t) => t.amount > 0 && !OWNER_TRANSFER.test(t.name) && !lenderNames.has(t.name))
      .reduce((s, t) => s + t.amount, 0)
    const after = txns.filter((t) => t.date.slice(0, 7) > m)
    return { month: m, deposits: Math.round(deposits), operatingExpenses: Math.round(operatingExpenses), endBalance: Math.round(current - net(after)) }
  })
  const priorBalance = months[0].endBalance - Math.round(net(byMonth[monthKeys[0]]))

  const cutoff = new Date(DEMO_TODAY)
  cutoff.setDate(cutoff.getDate() - 90)
  const returned = txns.filter((t) => RETURNED.test(t.name) && new Date(`${t.date}T12:00:00`) >= cutoff)

  return {
    source: 'plaid',
    institution: scenario.banking.institution,
    accounts: accounts.map((a) => ({ id: a.id || a.mask, name: a.name, mask: a.mask, type: a.subtype || a.type, balance: a.balance ?? 0 })),
    priorBalance,
    months,
    opex: scenario.banking.opex, // unused: each month carries its actual operating expenses
    transactionCount: txns.length,
    recurring,
    nsf: {
      count90d: returned.length,
      fees: Math.round(returned.reduce((s, t) => s + t.amount, 0)),
      events: returned.map((t) => ({ date: t.date, desc: t.name, amount: -t.amount })),
    },
    transactions: [...txns].reverse().slice(0, 9).map((t) => ({
      date: t.date,
      desc: t.name,
      amount: -t.amount,
      category: t.amount < 0 ? 'Deposit' : lenderNames.has(t.name) ? 'Loan payment' : RETURNED.test(t.name) ? 'Bank fee' : 'Expense',
      flag: lenderNames.has(t.name) ? 'lender' : RETURNED.test(t.name) ? 'nsf' : undefined,
    })),
  }
}
