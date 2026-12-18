# Plaid Sandbox test users

Optional. Only matters when **Live Plaid Sandbox** is on (Demo panel) or someone generates an **Asset Report** in the underwriter view. Everything else is simulated in the browser.

Each scenario has a Plaid custom Sandbox user holding its synthetic business data: the business checking account (and savings, for Harborline), owner and business names, address, and six months of transactions that reconcile to the scenario's deposits and month-end balances.

| Scenario | Business | Link username | Config |
|---|---|---|---|
| 1. Straightforward approval | Harborline Coffee Roasters LLC | `cld_harborline` | `custom-users/healthy.json` |
| 2. Needs clarification | Summit Ridge Landscaping Inc. | `cld_summitridge` | `custom-users/clarification.json` |
| 3. Not eligible yet | Bloom & Ivy Boutique LLC | `cld_bloomivy` | `custom-users/ineligible.json` |

## Asset Reports: nothing to set up

The Netlify Function creates the scenario's user on the fly via `/sandbox/public_token/create` (`override_username: user_custom`, config as the password), so Asset Reports show the scenario's business automatically.

## Plaid Link: create the three users once

Link needs a username a presenter can type, so these users live in your Plaid Dashboard:

1. Plaid Dashboard → **Developers → Sandbox** → **Test users** (may be labeled *Custom users*).
2. **Create** a user. Username: from the table above. Paste the matching JSON file as the configuration.
3. Repeat for the other two.

In the demo, open Plaid Link, choose a non-OAuth test bank (e.g. **First Platypus Bank**), and sign in with the scenario's username and any password. If a user isn't set up, `user_good` / `pass_good` still works, with Plaid's generic consumer test data; the app explains the difference on screen.

## Regenerating

The configs are generated from `src/scenarios/*.js`. After changing a scenario:

```bash
node scripts/build-plaid-users.mjs
```

This rewrites `custom-users/*.json` and `netlify/functions/_plaid-users.mjs`. Re-paste changed JSON into the Dashboard users.
