# Plaid Sandbox test users

I wanted the demo to show what connecting a business bank account through Plaid could actually look like, without requiring anyone to share real financial information. To do that, I created three synthetic business profiles that can be loaded into Plaid's Sandbox environment.

## Why Sandbox

Bank data is the part of this flow that replaces the most paperwork, so I wanted at least that part to run against Plaid itself instead of a mock. Sandbox gives me the real Link experience and real Asset Reports, but only ever with test data. If Plaid isn't configured on the site, the app falls back to its simulated bank connection.

## The three profiles

Each profile mirrors one of the demo scenarios, so the bank data Plaid returns tells the same story as the rest of the application.

| Scenario | Business | Config |
|---|---|---|
| 1. Straightforward approval | Harborline Coffee Roasters LLC | `custom-users/healthy.json` |
| 2. Needs clarification | Summit Ridge Landscaping Inc. | `custom-users/clarification.json` |
| 3. Not eligible yet | Bloom & Ivy Boutique LLC | `custom-users/ineligible.json` |

Harborline has steady, growing deposits in a business checking account plus a savings account. Summit Ridge is seasonal, pays a weekly loan and a monthly truck loan, and has one overdraft fee. Bloom & Ivy has declining deposits, a daily cash-advance debit and several returned items. Only Harborline is shown in the app right now, but all three profiles are kept current.

Each profile includes the accounts, the business and owner details, and six months of transactions. Monthly deposits match the scenario, recurring payments land on their real cadence, and month-end balances track the scenario's figures closely.

## Loading them into Plaid

I didn't want this to depend on anyone setting up test users by hand in the Plaid Dashboard. The profiles are loaded into Sandbox automatically when the demo needs them, so there's nothing to configure beyond the site's Plaid credentials.

## Where Plaid shows up

In the borrower application, the bank step uses real Plaid Link only when "Live Plaid Sandbox" is turned on in Demo settings. Sign in with Plaid's standard Sandbox login:

- Username: `user_good`
- Password: `pass_good`
- Code, if asked: `1234`

After the login, the app shows the scenario's business accounts and account holders as returned by Plaid. With live mode off, the bank step is simulated and doesn't touch Plaid. Either way, the cash-flow analysis comes from the scenario data, not from Plaid's transactions.

In the underwriter view, the Asset Report comes from Plaid whenever Plaid is configured. It's generated automatically after the bank step, and the PDF opens from the Documents tab.

## Regenerating after a scenario change

The profiles are generated from the scenario files, so edit the scenario first, then run:

```bash
node scripts/build-plaid-users.mjs
```

This rewrites the profiles the app uses. Commit the changes and redeploy.
