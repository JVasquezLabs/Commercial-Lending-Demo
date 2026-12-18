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

/** Opens Plaid Link (Sandbox). Resolves with the connected accounts, or rejects if the user exits. */
export async function connectWithPlaid() {
  const [{ link_token }] = await Promise.all([post('link-token'), loadLinkScript()])
  const { publicToken, metadata } = await new Promise((resolve, reject) => {
    const handler = window.Plaid.create({
      token: link_token,
      onSuccess: (publicToken, metadata) => resolve({ publicToken, metadata }),
      onExit: (err) => reject(err ? new Error(err.display_message || err.error_message || 'Plaid Link closed.') : Object.assign(new Error('cancelled'), { cancelled: true })),
    })
    handler.open()
  })
  const data = await post('exchange', { public_token: publicToken })
  return { ...data, institutionName: metadata?.institution?.name || 'Plaid Sandbox bank' }
}
