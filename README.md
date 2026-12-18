# Commercial Lending Demo

An AI-native small business lending prototype. The guiding principle: **never ask a borrower for information we can reliably get elsewhere.** Retrieve it, prefill it, ask the borrower to confirm, and only ask for what's still missing.

> **This is a demonstration.** All people, businesses, banks, lenders and financial data are synthetic. Every third-party integration (identity, business data, bank connection, document AI, credit, decisioning) is simulated in the browser, and the decision rules are illustrative, not underwriting policy.
>
> **One exception:** the optional live Plaid Sandbox mode (Demo panel toggle, and the Asset Report in the underwriter view) calls Plaid's Sandbox test environment through a Netlify Function that holds the keys (`P_Client_ID`, `p_SandboxSec`). Sandbox returns only Plaid test data, and nothing from the demo application is sent.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build   # outputs to dist/
```

## Deploy

Static site, no environment variables or API keys.

- **Netlify:** connect the repo. `netlify.toml` sets the build command (`npm run build`), publish folder (`dist`) and SPA redirect.
- **Vercel:** also works; `vercel.json` adds the SPA rewrite.

## How it's built

- Vite + React 18 + Tailwind, with shadcn/Radix primitives in `src/components/ui`
- `src/scenarios/` — three synthetic borrowers (healthy, needs clarification, ineligible)
- `src/engine/` — deterministic rules: bank-data analysis, adaptive questions, document requirements, decisioning
- `src/state/` — application state, journey flow and field provenance (verified / extracted / borrower-provided)
