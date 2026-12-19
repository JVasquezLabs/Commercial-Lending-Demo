# Commercial Lending Demo

I built this prototype to explore what a commercial lending experience could look like if we stopped asking borrowers for information we could already get elsewhere. Rather than starting with a long application form, the experience uses available data to determine what questions actually need to be asked.

- [Borrower experience](https://lendingdemo.netlify.app/apply)
- [Underwriter experience](https://lendingdemo.netlify.app/lender)

All businesses and financial data in this demo are fictional, and the lending decisions are illustrative.

## The borrower experience

I wanted to challenge the assumption that every borrower needs to complete the same application and provide the same documents.

The application starts with a phone number. From there, identity verification, business records, and banking data are used to populate the application. Instead of asking borrowers to report their revenue and existing debt, the experience analyzes their bank transactions and asks follow-up questions when something needs clarification.

Document requirements are determined by what we already know about the business and what we still need to verify.

The goal is to reduce friction without sacrificing the information lenders need to make a decision.

## The underwriter experience

On the lender side, I wanted to give underwriters a clear picture of what we know, where the information came from, and what still needs to be verified.

Each data point is labeled by its source, allowing underwriters to distinguish between information obtained through an integration, extracted from a document, or provided by the borrower.

The idea isn't simply to automate underwriting. It's to reduce the time underwriters spend gathering and reconciling information so they can focus on exceptions and decisions that require their judgment.

## What's real and what's simulated

The prototype integrates with Plaid Sandbox to demonstrate bank connectivity and generate asset reports using synthetic financial data.

Identity verification, business records, credit checks, and AI document extraction are simulated to demonstrate how these capabilities could work together in a commercial lending experience.

## Running locally

The prototype is built with React, Vite, and Tailwind CSS and deployed on Netlify.

```bash
npm install
npm run dev
```

The Plaid Sandbox integration requires credentials configured in Netlify. See the [plaid/README.md](plaid/README.md) for additional details.
