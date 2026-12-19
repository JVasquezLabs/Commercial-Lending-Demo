# Plaid Sandbox test users

I wanted the demo to show what connecting a business bank account through Plaid could actually look like, without requiring anyone to share real financial information. To do that, I created three synthetic business profiles that can be loaded into Plaid's Sandbox environment.

## Why Sandbox

Bank data is the part of this flow that replaces the most paperwork, so I wanted at least that part to run against a real API instead of a mock. Plaid's Sandbox gives me real Link, real tokens and real Asset Reports, but only ever with test data. The Netlify Function in `netlify/functions/plaid.mjs` only calls `sandbox.plaid.com` and only runs when Plaid Sandbox credentials are configured on the site; without them the app falls back to its simulated bank connection.

## The three profiles

Each profile mirrors one of the demo scenarios in `src/scenarios/`, so the bank data Plaid returns tells the same story as the rest of the application.

| Scenario | Business | Config |
|---|---|---|
| 1. Straightforward approval | Harborline Coffee Roasters LLC | `custom-users/healthy.json` |
| 2. Needs clarification | Summit Ridge Landscaping Inc. | `custom-users/clarification.json` |
| 3. Not eligible yet | Bloom & Ivy Boutique LLC | `custom-users/ineligible.json` |

Harborline has steady, growing deposits in a business checking account plus a savings account. Summit Ridge is seasonal, pays a weekly loan and a monthly truck loan, and has one overdraft fee. Bloom & Ivy has declining deposits, a daily cash-advance debit and several returned items. Only Harborline is shown in the app right now (`VISIBLE_SCENARIO_IDS` in `src/scenarios/index.js`), but all three configs are kept current.

Each config includes the accounts, the business and owner names, address, email and phone, and six months of transactions. Monthly deposits match the scenario exactly, recurring payments land on their real cadence, and an owner transfer at the end of each month keeps the balances within about $40 of the scenario's month-end figures.

## Loading them into Plaid

I didn't want this to depend on anyone setting up test users in the Plaid Dashboard, so the function creates them on demand. It calls `/sandbox/public_token/create` for First Platypus Bank (`ins_109508`) with `override_username: user_custom` and the scenario's config as `override_password`. Plaid builds an Item from that config, the function exchanges the token, reads what it needs, and in the bank step removes the Item again. The configs ship with the function as `netlify/functions/_plaid-users.mjs`.

## Where Plaid shows up

In the borrower application, the bank step uses real Plaid Link only when "Live Plaid Sandbox" is turned on in Demo settings. The borrower signs in with Plaid's generic Sandbox login:

- Username: `user_good`
- Password: `pass_good`
- Code, if asked: `1234`

That login proves the Link flow works end to end. The function then loads the scenario's profile and returns its accounts and account holders, which the banking summary displays. With live mode off, the bank step is a simulated connection and makes no Plaid calls. Either way, the cash-flow analysis comes from the scenario data, not from Plaid's transactions.

In the underwriter view, the Asset Report is always real when the keys are set. It starts automatically once the bank step is done: the function creates the scenario's Item with the assets product and requests a 180-day report. The browser then polls the function, which checks `/asset_report/get` until Plaid finishes. The PDF is fetched from `/asset_report/pdf/get` when someone opens it.

## Regenerating after a scenario change

The configs are generated from `src/scenarios/*.js`, so edit the scenario first, then run:

```bash
node scripts/build-plaid-users.mjs
```

This rewrites `custom-users/*.json` and `netlify/functions/_plaid-users.mjs`. Commit both and redeploy so the function picks up the new data.
