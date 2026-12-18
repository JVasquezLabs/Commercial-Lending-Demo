// Plaid Sandbox proxy. The only server-side code in the demo.
//
// Reads two Netlify environment variables (names as configured in the Netlify UI):
//   P_Client_ID   — Plaid client ID
//   p_SandboxSec  — Plaid Sandbox secret
//
// Always talks to Plaid Sandbox. There is deliberately no production path:
// this demo must never touch real bank data.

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

export default async (req) => {
  const url = new URL(req.url)
  const action = url.searchParams.get('action')

  if (action === 'status') return json(200, { available: !!credentials(), environment: 'sandbox' })
  if (!credentials()) return json(503, { error: 'Plaid Sandbox is not configured for this site.' })
  if (req.method !== 'POST') return json(405, { error: 'Use POST.' })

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

    return json(400, { error: 'Unknown action.' })
  } catch (err) {
    return json(502, { error: err.message, code: err.code || null })
  }
}
