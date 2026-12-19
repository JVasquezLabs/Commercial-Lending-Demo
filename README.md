# Commercial Lending Demo

I built this prototype to explore what a commercial lending experience could look like if we stopped asking borrowers for information we could already get elsewhere. Rather than starting with a long application form, the experience uses available data to determine what questions actually need to be asked.

Try it as the borrower at https://lendingdemo.netlify.app/apply, or see the underwriter's side at https://lendingdemo.netlify.app/lender. Everyone in it is fictional, and the decision rules are illustrative, not a credit policy.

## How it works

The borrower starts with a phone number, and identity verification (modeled on Prove) fills in their details, so there's nothing to type. Business records come back from a search for them to confirm. A bank connection replaces statements, so revenue and existing debt are calculated, not asked for. Questions only appear when the data raises one, like an unrecognized payment to another lender. Documents are requested only when needed, with the reason shown, and are checked against the bank data.

The underwriter sees the same file as it builds, with each data point tagged as verified, extracted from a document, or entered by the borrower, plus the decision factors, offers and an Asset Report.

## What's simulated

Prove, business data, document extraction (scripted, no model calls), the Experian soft pull and the decision engine all run in the browser.

Plaid is real, in Sandbox. With keys set, the lender view generates a Plaid Asset Report and PDF automatically, and the borrower's bank step uses real Plaid Link when "Live Plaid Sandbox" is on in Demo settings (it's simulated otherwise). Plaid returns test users built from the scenario data (see `plaid/README.md`), but the cash-flow numbers always come from the scenario itself.

## Running it

Vite, React and Tailwind. The rules are plain functions in `src/engine/`, scenarios are in `src/scenarios/`, and the only server code is `netlify/functions/plaid.mjs`, which holds the Plaid keys and only calls Plaid's Sandbox.

```bash
npm install
npm run dev
```

Use Node 18 or newer. `npm run dev` skips the Plaid function, so you get the simulated version; use `netlify dev` to include it.

To deploy, connect the repo to Netlify. For Plaid, add `P_Client_ID` and `p_SandboxSec` (your Sandbox secret) as environment variables; the names are case-sensitive. Without them the site still runs, fully simulated. Vercel can host it via `vercel.json`, but without the Plaid function.
