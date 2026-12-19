# Commercial Lending Demo

I built this prototype to explore what a commercial lending experience could look like if we stopped asking borrowers for information we could already get elsewhere. Rather than starting with a long application form, the experience uses available data to determine what questions actually need to be asked.

Try it as the borrower at https://lendingdemo.netlify.app/apply, or see the underwriter's side at https://lendingdemo.netlify.app/lender. Everyone in it is fictional, and the decision rules are illustrative, not a credit policy.

## How it works

The borrower starts with a phone number, and identity verification fills in their details, so there's nothing to type. Business records come back from a search for them to confirm. A bank connection replaces statements, so revenue and existing debt are calculated, not asked for. Questions only appear when the data raises one, like an unrecognized payment to another lender. Documents are requested only when needed, with the reason shown, and are checked against the bank data.

The underwriter sees the same file as it builds, with each data point tagged as verified, read from a document, or entered by the borrower, plus the decision factors, offers and an Asset Report.

## What's connected

Bank data runs through Plaid's Sandbox, the test environment Plaid provides for building integrations before going live. Plaid generates the underwriter's Asset Report, and the borrower's bank step can use Plaid's real connection screen. The test businesses are described in [plaid/README.md](plaid/README.md).

The other services are built as working stand-ins so the full experience can be shown before any vendor agreements are in place: identity verification modeled on Prove, business records, a credit check modeled on an Experian soft pull, and the decision rules. Document reading uses pre-set results for the sample documents.

## For developers

```bash
npm install
npm run dev
```

Use Node 18 or newer. Locally, the bank step runs on its stand-in; Plaid features run on the deployed site once Plaid Sandbox credentials are added in Netlify.
