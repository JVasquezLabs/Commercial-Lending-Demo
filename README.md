# Commercial Lending Demo

I built this prototype to explore what a commercial lending experience could look like if we stopped asking borrowers for information we could already get elsewhere. Rather than starting with a long application form, the experience uses available data to determine what questions actually need to be asked.

Try it as the borrower at https://lendingdemo.netlify.app/apply, or see the underwriter's side at https://lendingdemo.netlify.app/lender. Everyone in it is fictional, and the decision rules are illustrative, not a credit policy.

## How it works

The borrower starts with a phone number, and identity verification (modeled on Prove) fills in their details, so there's nothing to type. Business records come back from a search for them to confirm. A bank connection replaces statements, so revenue and existing debt are calculated, not asked for. Questions only appear when the data raises one, like an unrecognized payment to another lender. Documents are requested only when needed, with the reason shown, and are checked against the bank data.

The underwriter sees the same file as it builds, with each data point tagged as verified, extracted from a document, or entered by the borrower, plus the decision factors, offers and an Asset Report.

## What's simulated

Prove, business data, document extraction (scripted, no model calls), the Experian soft pull and the decision engine all run in the browser.

Plaid is real, in Sandbox. With keys set, the lender view generates a Plaid Asset Report and PDF automatically, and the borrower's bank step uses real Plaid Link when "Live Plaid Sandbox" is on in Demo settings (it's simulated otherwise). Plaid returns test profiles built from the scenario data (see `plaid/README.md`), but the cash-flow numbers always come from the scenario itself.

## Running it

It's a Vite, React and Tailwind app. The decision rules and scenarios live in the front end, and a small serverless function handles the Plaid Sandbox calls.

```bash
npm install
npm run dev
```

Use Node 18 or newer. Running locally gives you the simulated version; the Plaid features run on the deployed site.

To deploy, connect the repo to Netlify and add your Plaid Sandbox credentials in the site settings. Without them the site still runs, fully simulated.
