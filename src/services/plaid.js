// Optional live mode: real Plaid Link against Plaid Sandbox, via the Netlify Function.
// If the function or its keys are missing, the app silently stays in simulated mode.

const FN = '/.netlify/functions/plaid'
const LINK_SCRIPT = 'https://cdn.plaid.com/link/v2/stable/link-initialize.js'

let statusPromise
export function checkPlaidAvailable() {
  statusPromise ??= fetch(`${FN}?action=status`)
    .then((r) => (r.ok ? r.json() : { available: false }))
    .then((d) => !!d.available)
    .catch(() => false)
  return statusPromise
}

function loadLinkScript() {
  if (window.Plaid) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = LINK_SCRIPT
    s.onload = resolve
    s.onerror = () => reject(new Error('Could not load Plaid Link.'))
    document.head.appendChild(s)
  })
}

async function post(action, body) {
  const res = await fetch(`${FN}?action=${action}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body || {}),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Plaid Sandbox request failed.')
  return data
}

/**
 * Opens Plaid Link (Sandbox). After the borrower signs in, loads the scenario's
 * business accounts from its Plaid test user. Rejects if the user exits Link.
 */
export async function connectWithPlaid({ scenarioId, withTransactions = false, onStep } = {}) {
  const [{ link_token }] = await Promise.all([post('link-token'), loadLinkScript()])
  const { publicToken, metadata } = await new Promise((resolve, reject) => {
    const handler = window.Plaid.create({
      token: link_token,
      onSuccess: (publicToken, metadata) => resolve({ publicToken, metadata }),
      onExit: (err) => reject(err ? new Error(err.display_message || err.error_message || 'Plaid Link closed.') : Object.assign(new Error('cancelled'), { cancelled: true })),
    })
    handler.open()
  })
  onStep?.('exchange')
  const linked = await post('exchange', { public_token: publicToken })
  const institutionName = metadata?.institution?.name || 'Plaid Sandbox bank'
  onStep?.('scenario')
  try {
    const scenario = await post('scenario-accounts', { scenarioId, withTransactions })
    return { ...scenario, institutionName }
  } catch {
    // Fall back to whatever Plaid Link connected (generic test accounts).
    return { ...linked, institutionName }
  }
}

// ── Asset Report (lender view) ────────────────────────────────────────────────

/** Creates a Sandbox Asset Report and polls until Plaid finishes building it. */
export async function generateAssetReport({ scenarioId, onStep } = {}) {
  onStep?.(0)
  const { asset_report_token } = await post('asset-report-create', { scenarioId })
  onStep?.(1)
  for (let i = 0; i < 20; i += 1) {
    const data = await post('asset-report-get', { asset_report_token })
    if (data.ready) {
      onStep?.(2)
      return { token: asset_report_token, ...data }
    }
    await new Promise((r) => setTimeout(r, 2500))
  }
  throw new Error('Plaid is still generating the report. Try again in a minute.')
}

/** Opens the Plaid-generated PDF in a new tab. */
export async function openAssetReportPdf(token) {
  const tab = window.open('', '_blank')
  const res = await fetch(`${FN}?action=asset-report-pdf`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ asset_report_token: token }),
  })
  if (!res.ok) {
    tab?.close()
    throw new Error('Could not open the PDF.')
  }
  const url = URL.createObjectURL(await res.blob())
  if (tab) tab.location.href = url
  else window.location.href = url
}
