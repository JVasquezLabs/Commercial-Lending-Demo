const usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const usd2 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const money = (n) => (n == null || Number.isNaN(n) ? '—' : usd0.format(Math.round(n)))
export const money2 = (n) => (n == null || Number.isNaN(n) ? '—' : usd2.format(n))

export function compactMoney(n) {
  if (n == null) return '—'
  const abs = Math.abs(n)
  const sign = n < 0 ? '-' : ''
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(abs >= 10_000_000 ? 0 : 2).replace(/\.?0+$/, '')}M`
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(abs >= 100_000 ? 0 : 1).replace(/\.0$/, '')}K`
  return `${sign}$${Math.round(abs)}`
}

export const pct = (n, digits = 0) => (n == null ? '—' : `${(n * 100).toFixed(digits)}%`)
export const signedPct = (n, digits = 0) => (n == null ? '—' : `${n >= 0 ? '+' : ''}${(n * 100).toFixed(digits)}%`)

/** Today in the demo world. Fixed so every presentation tells the same story. */
export const DEMO_TODAY = new Date('2026-12-18T10:00:00')

export function monthsBetween(isoStart, end = DEMO_TODAY) {
  const s = new Date(isoStart)
  return (end.getFullYear() - s.getFullYear()) * 12 + (end.getMonth() - s.getMonth()) - (end.getDate() < s.getDate() ? 1 : 0)
}

export function tenureLabel(months) {
  const y = Math.floor(months / 12)
  const m = months % 12
  if (y === 0) return `${m} month${m === 1 ? '' : 's'}`
  return `${y} yr${y === 1 ? '' : 's'}${m ? ` ${m} mo` : ''}`
}

export function formatDate(iso, opts = { month: 'short', day: 'numeric', year: 'numeric' }) {
  return new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString('en-US', opts)
}

export function monthLabel(ym, long = false) {
  return new Date(`${ym}-15T12:00:00`).toLocaleDateString('en-US', { month: long ? 'long' : 'short' })
}

export function addBusinessDays(date, days) {
  const d = new Date(date)
  let added = 0
  while (added < days) {
    d.setDate(d.getDate() + 1)
    const day = d.getDay()
    if (day !== 0 && day !== 6) added += 1
  }
  return d
}

/** Standard amortizing payment. rate = APR (e.g. 0.099), n = months. */
export function amortizedPayment(principal, apr, n) {
  if (!principal) return 0
  const r = apr / 12
  if (r === 0) return principal / n
  return (principal * r) / (1 - (1 + r) ** -n)
}

/** Principal supported by a monthly payment. */
export function principalForPayment(payment, apr, n) {
  if (payment <= 0) return 0
  const r = apr / 12
  return (payment * (1 - (1 + r) ** -n)) / r
}

export const roundDownTo = (n, step) => Math.max(0, Math.floor(n / step) * step)

export function parseAmount(str) {
  const n = Number(String(str).replace(/[^0-9.]/g, ''))
  return Number.isFinite(n) ? n : 0
}

export function formatPhone(digits) {
  const d = String(digits).replace(/\D/g, '').slice(0, 10)
  if (d.length < 4) return d
  if (d.length < 7) return `(${d.slice(0, 3)}) ${d.slice(3)}`
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`
}
