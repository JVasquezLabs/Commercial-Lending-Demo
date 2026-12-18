// Plaid Sandbox proxy. The only server-side code in the demo.
//
// Reads two Netlify environment variables (names as configured in the Netlify UI):
//   P_Client_ID   — Plaid client ID
//   p_SandboxSec  — Plaid Sandbox secret
//
// Always talks to Plaid Sandbox. There is deliberately no production path:
// this demo must never touch real bank data.

import { PLAID_USERS } from './_plaid-users.mjs'

const PLAID_BASE = 'https://sandbox.plaid.com'

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  })

function credentials() {
  const clientId = process.env.P_Client_ID
  const secret = process.env.p_SandboxSec
  return clientId && secret ? { client_id: clientId, secret } : null
}

async function plaid(path, body) {
  const creds = credentials()
  const res = await fetch(`${PLAID_BASE}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...creds, ...body }),
  })
  const data = await res.json()
  if (!res.ok) {
    // Never echo credentials; Plaid's error object doesn't contain them.
    const err = new Error(data.error_message || 'Plaid request failed')
    err.code = data.error_code
    throw err
  }
  return data
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// Only this site's own pages may call the write actions. Netlify sets URL,
// DEPLOY_URL and DEPLOY_PRIME_URL; *.netlify.app covers the default subdomain
// and deploy previews. Locally (no URL set) everything is allowed.
function originAllowed(req) {
  const site = process.env.URL
  if (!site) return true
  const origin = req.headers.get('origin')
  if (!origin) return false
  try {
    const host = new URL(origin).hostname
    const allowed = [site, process.env.DEPLOY_URL, process.env.DEPLOY_PRIME_URL]
      .filter(Boolean)
      .map((u) => new URL(u).hostname)
    return allowed.includes(host) || host.endsWith('.netlify.app')
  } catch {
    return false
  }
}

export default async (req) => {
  const url = new URL(req.url)
  const action = url.searchParams.get('action')

  if (action === 'status') return json(200, { available: !!credentials(), environment: 'sandbox' })
  if (!credentials()) return json(503, { error: 'Plaid Sandbox is not configured for this site.' })
  if (req.method !== 'POST') return json(405, { error: 'Use POST.' })
  if (!originAllowed(req)) return json(403, { error: 'Forbidden.' })

  try {
    if (action === 'link-token') {
      const data = await plaid('/link/token/create', {
        client_name: 'Commercial Lending Demo',
        language: 'en',
        country_codes: ['US'],
        products: ['transactions'],
        transactions: { days_requested: 365 },
        // A throwaway id: the demo has no user accounts.
        user: { client_user_id: `demo-${crypto.randomUUID()}` },
      })
      return json(200, { link_token: data.link_token })
    }

    if (action === 'exchange') {
      const { public_token } = await req.json()
      if (!public_token || typeof public_token !== 'string') return json(400, { error: 'Missing public_token.' })

      const { access_token } = await plaid('/item/public_token/exchange', { public_token })
      const accountsRes = await plaid('/accounts/get', { access_token })

      // Sandbox transactions can take a few seconds to become available.
      let added = []
      for (let i = 0; i < 4 && added.length === 0; i += 1) {
        const sync = await plaid('/transactions/sync', { access_token, count: 100 })
        added = sync.added || []
        if (added.length === 0) await sleep(1500)
      }

      // The access token stays server-side and is discarded; nothing is stored.
      await plaid('/item/remove', { access_token }).catch(() => {})

      return json(200, {
        institution: accountsRes.item?.institution_id || null,
        accounts: accountsRes.accounts.map((a) => ({
          name: a.name,
          mask: a.mask,
          type: a.type,
          subtype: a.subtype,
          balance: a.balances?.current ?? null,
        })),
        transactions: added
          .sort((a, b) => (a.date < b.date ? 1 : -1))
          .slice(0, 8)
          .map((t) => ({ date: t.date, desc: t.name, amount: -t.amount, category: t.personal_finance_category?.primary || null })),
        transactionCount: added.length,
      })
    }

    // ── Asset Report (lender view) ───────────────────────────────────────────
    // Creates a throwaway Sandbox Item server-side (no Link needed) and starts
    // an Asset Report. Plaid builds reports asynchronously, so the browser polls.
    if (action === 'asset-report-create') {
      const body = await req.json().catch(() => ({}))
      const config = PLAID_USERS[body.scenarioId]
      const { public_token } = await plaid('/sandbox/public_token/create', {
        institution_id: 'ins_109508', // Plaid's "First Platypus Bank" test institution
        initial_products: ['assets'],
        // Load the scenario's synthetic business (accounts, owners, 6 months of
        // transactions) as a Plaid custom Sandbox user. Falls back to Plaid's
        // default test user for an unknown scenario.
        ...(config && { options: { override_username: 'user_custom', override_password: JSON.stringify(config) } }),
      })
      const { access_token } = await plaid('/item/public_token/exchange', { public_token })
      const report = await plaid('/asset_report/create', {
        access_tokens: [access_token],
        days_requested: 180,
        options: { client_report_id: `demo-${crypto.randomUUID()}` },
      })
      return json(200, { asset_report_token: report.asset_report_token })
    }

    if (action === 'asset-report-get') {
      const { asset_report_token } = await req.json()
      if (!asset_report_token) return json(400, { error: 'Missing asset_report_token.' })
      try {
        const { report } = await plaid('/asset_report/get', { asset_report_token })
        const items = report.items || []
        return json(200, {
          ready: true,
          created: report.date_generated,
          daysRequested: report.days_requested,
          institutions: items.map((it) => ({
            name: it.institution_name,
            accounts: (it.accounts || []).map((a) => {
              const txns = a.transactions || []
              // Plaid amounts: positive = money out, negative = money in.
              const inflows = txns.filter((t) => t.amount < 0).reduce((sum, t) => sum - t.amount, 0)
              const outflows = txns.filter((t) => t.amount > 0).reduce((sum, t) => sum + t.amount, 0)
              const history = [...(a.historical_balances || [])]
                .sort((x, y) => (x.date < y.date ? -1 : 1))
                .filter((_, i, arr) => i % 3 === 0 || i === arr.length - 1) // ~30 points for a sparkline
                .map((h) => ({ date: h.date, balance: h.current }))
              return {
                name: a.name,
                mask: a.mask,
                subtype: a.subtype,
                balance: a.balances?.current ?? null,
                daysAvailable: a.days_available,
                transactions: txns.length,
                inflows: Math.round(inflows),
                outflows: Math.round(outflows),
                history,
                owners: (a.owners || []).flatMap((o) => o.names || []).slice(0, 2),
              }
            }),
          })),
        })
      } catch (err) {
        if (err.code === 'PRODUCT_NOT_READY') return json(200, { ready: false })
        throw err
      }
    }

    if (action === 'asset-report-pdf') {
      const { asset_report_token } = await req.json()
      if (!asset_report_token) return json(400, { error: 'Missing asset_report_token.' })
      const res = await fetch(`${PLAID_BASE}/asset_report/pdf/get`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...credentials(), asset_report_token }),
      })
      if (!res.ok) return json(502, { error: 'Could not fetch the Asset Report PDF.' })
      return new Response(await res.arrayBuffer(), {
        status: 200,
        headers: { 'content-type': 'application/pdf', 'cache-control': 'no-store' },
      })
    }

    return json(400, { error: 'Unknown action.' })
  } catch (err) {
    return json(502, { error: err.message, code: err.code || null })
  }
}
