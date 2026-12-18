// Builds Plaid Sandbox custom-user configs from the demo scenarios.
//
//   node scripts/build-plaid-users.mjs
//
// Writes:
//   plaid/custom-users/<scenario>.json     — paste into Plaid Dashboard → Sandbox → Test users
//   netlify/functions/_plaid-users.mjs     — used server-side for Asset Reports
//
// Transactions are synthetic and deterministic: each month's deposits are split
// across the scenario's customer/card sources, and recurring payments (payroll,
// rent, suppliers, lenders) are placed on their cadence. Plaid sign convention:
// positive amount = money out, negative = money in.

import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import healthy from '../src/scenarios/healthy.js'
import clarification from '../src/scenarios/clarification.js'
import ineligible from '../src/scenarios/ineligible.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const MONTHS_OF_HISTORY = 6


const DEPOSIT_SOURCES = {
  healthy: ['STRIPE TRANSFER', 'ACH CREDIT NEW SEASONS MARKET', 'ACH CREDIT CASCADE CAFE GROUP', 'SHOPIFY PAYOUT', 'STRIPE TRANSFER', 'ACH CREDIT PDX OFFICE COFFEE CO'],
  clarification: ['ACH CREDIT CHERRY CREEK HOA', 'SQUARE DEPOSIT', 'MOBILE DEPOSIT', 'ACH CREDIT HIGHLANDS PROPERTY MGMT', 'SQUARE DEPOSIT'],
  ineligible: ['SQUARE DEPOSIT', 'SQUARE DEPOSIT', 'SHOPIFY PAYOUT', 'SQUARE DEPOSIT'],
}

// Small deterministic PRNG so builds are reproducible.
function rng(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
const daysIn = (y, m) => new Date(y, m, 0).getDate()
const round2 = (n) => Math.round(n * 100) / 100

function businessDays(y, m) {
  const out = []
  for (let d = 1; d <= daysIn(y, m); d += 1) {
    const wd = new Date(y, m - 1, d).getDay()
    if (wd !== 0 && wd !== 6) out.push(d)
  }
  return out
}

const a_owner = (s) => `${s.applicant.firstName[0]} ${s.applicant.lastName}`.toUpperCase()

function transactionsFor(s) {
  const rand = rng(s.order * 9973)
  const sources = DEPOSIT_SOURCES[s.id]
  const months = s.banking.months.slice(-MONTHS_OF_HISTORY)
  const txns = []
  const push = (date, description, amount) => txns.push({ date_transacted: date, date_posted: date, currency: 'USD', amount: round2(amount), description })

  const all = s.banking.months
  months.forEach(({ month, deposits, endBalance }) => {
    const [y, m] = month.split('-').map(Number)
    const idx = all.findIndex((x) => x.month === month)
    const prevEnd = idx > 0 ? all[idx - 1].endBalance : s.banking.priorBalance
    const bdays = businessDays(y, m)

    // Deposits: split the month's total across sources.
    const n = Math.min(8, Math.max(4, Math.round(deposits / 30000) + 3))
    const weights = Array.from({ length: n }, () => 0.6 + rand())
    const total = weights.reduce((a, b) => a + b, 0)
    weights.forEach((w, i) => {
      const day = bdays[Math.floor(((i + 0.5) / n) * bdays.length)]
      push(iso(y, m, day), sources[i % sources.length], -(deposits * w) / total)
    })

    // Recurring payments.
    s.banking.recurring.forEach((r) => {
      const name = r.merchant
      if (r.cadence === 'monthly') push(iso(y, m, Math.min(bdays[0] + (r.category === 'rent' ? 0 : 8), daysIn(y, m))), name, r.amount)
      if (r.cadence === 'biweekly') [bdays[4], bdays[14]].filter(Boolean).forEach((d) => push(iso(y, m, d), name, r.amount))
      if (r.cadence === 'weekly') bdays.filter((d) => new Date(y, m - 1, d).getDay() === 1).forEach((d) => push(iso(y, m, d), name, r.amount))
      if (r.cadence === 'daily' && month >= (r.firstSeen || '').slice(0, 7)) bdays.forEach((d) => push(iso(y, m, d), name, r.amount))
    })

    // Remaining operating spend so balances move realistically.
    const recurringOut = txns.filter((t) => t.date_posted.startsWith(month) && t.amount > 0).reduce((a, t) => a + t.amount, 0)
    const opex = s.banking.opex.fixed + s.banking.opex.ratio * deposits
    const remaining = Math.max(0, opex - recurringOut)
    const vendors = ['AMEX CARD PAYMENT', 'UTILITY PAYMENT', 'INSURANCE PREMIUM', 'SUPPLIES PURCHASE', 'SOFTWARE SUBSCRIPTIONS']
    vendors.forEach((v, i) => {
      if (remaining <= 0) return
      push(iso(y, m, bdays[Math.min(bdays.length - 1, 3 + i * 4)]), v, remaining / vendors.length)
    })

    // Owner transfers reconcile each month to the scenario's ending balance.
    const net = txns.filter((t) => t.date_posted.startsWith(month)).reduce((acc, t) => acc - t.amount, 0)
    const gap = endBalance - prevEnd - net
    const lastDay = bdays.at(-1)
    if (gap < -1) push(iso(y, m, lastDay), 'ONLINE TRANSFER TO OWNER DISTRIBUTION', -gap)
    if (gap > 1) push(iso(y, m, lastDay), `ZELLE FROM ${a_owner(s)}`, -gap)
  })

  // Returned items and fees from the scenario.
  s.banking.nsf.events.forEach((e) => push(e.date, e.desc, -e.amount))

  return txns.sort((a, b) => (a.date_posted < b.date_posted ? -1 : 1))
}

function configFor(s) {
  const a = s.applicant
  const b = s.business
  const [street, city, stateZip] = b.address.split(',').map((x) => x.trim())
  const [region, postal] = (stateZip || '').split(' ')
  const identity = {
    names: [b.legalName, `${a.firstName} ${a.lastName}`],
    addresses: [{ primary: true, data: { street, city, region, postal_code: postal, country: 'US' } }],
    emails: [{ primary: true, type: 'primary', data: a.email }],
    phone_numbers: [{ primary: true, type: 'work', data: `+1${a.phone}` }],
  }
  const startMonth = s.banking.months.at(-MONTHS_OF_HISTORY - 1)
  const startBalance = startMonth ? startMonth.endBalance : s.banking.priorBalance

  return {
    override_accounts: s.banking.accounts.map((acct) => {
      const isChecking = acct.type === 'checking'
      return {
        type: 'depository',
        subtype: acct.type,
        starting_balance: isChecking ? startBalance : acct.balance,
        currency: 'USD',
        meta: { name: acct.name, official_name: `${b.legalName} ${acct.name}`, mask: acct.mask },
        transactions: isChecking ? transactionsFor(s) : [],
        identity,
      }
    }),
  }
}

const configs = {}
for (const s of [healthy, clarification, ineligible]) {
  configs[s.id] = configFor(s)
  writeFileSync(join(root, 'plaid/custom-users', `${s.id}.json`), `${JSON.stringify(configs[s.id], null, 2)}\n`)
  console.log(`${s.id}: ${configs[s.id].override_accounts[0].transactions.length} transactions → plaid/custom-users/${s.id}.json (Link username: ${s.plaidUsername})`)
}

writeFileSync(
  join(root, 'netlify/functions/_plaid-users.mjs'),
  `// Generated by scripts/build-plaid-users.mjs. Do not edit by hand.\nexport const PLAID_USERS = ${JSON.stringify(configs)}\n`,
)
