# Plaid Sandbox test users

Optional. Only matters when **Live Plaid Sandbox** is on (Demo panel) or someone generates an **Asset Report** in the underwriter view. Everything else is simulated in the browser.

**No Plaid Dashboard setup is needed.** Each scenario's synthetic business is loaded into Plaid Sandbox on demand by the Netlify Function, using Plaid's custom-user override (`/sandbox/public_token/create` with `override_username: user_custom` and the config as `override_password`).

| Scenario | Business | Config |
|---|---|---|
| 1. Straightforward approval | Harborline Coffee Roasters LLC | `custom-users/healthy.json` |
| 2. Needs clarification | Summit Ridge Landscaping Inc. | `custom-users/clarification.json` |
| 3. Not eligible yet | Bloom & Ivy Boutique LLC | `custom-users/ineligible.json` |

Each config holds the business checking account (and savings, for Harborline), business and owner names, address, and six months of transactions that reconcile to the scenario's deposits and month-end balances.

## Where it's used

- **Bank step (live mode):** the presenter signs in to real Plaid Link with Plaid's generic Sandbox login (`user_good` / `pass_good`, code `1234` if asked). The function then loads the scenario's test user and returns its accounts and account holders, which the banking summary shows. The screen explains this two-step flow.
- **Asset Report (underwriter view):** generated from the scenario's test user, covering 180 days.

## Regenerating

The configs come from `src/scenarios/*.js`. After changing a scenario:

```bash
node scripts/build-plaid-users.mjs
```

This rewrites `custom-users/*.json` and `netlify/functions/_plaid-users.mjs`.
