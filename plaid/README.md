# Using bank data in commercial lending

One of the opportunities I wanted to explore with this prototype was how much of a commercial loan application could be completed using banking data alone.

Instead of asking business owners to calculate their monthly revenue, disclose existing loan payments, or explain their cash flow upfront, we can use transaction history to establish a baseline and ask more informed questions.

I integrated Plaid Sandbox to demonstrate this experience without requiring anyone to share real financial information.

## The borrower experience

Connecting a bank account allows the application to analyze deposits, recurring expenses, and existing debt payments.

When the data raises a question, the application can ask something specific rather than presenting the borrower with a generic questionnaire.

## The underwriter experience

The underwriter receives a Plaid-generated Asset Report alongside the application and supporting documents.

I wanted underwriters to spend less time collecting and reconciling financial information and more time evaluating the borrower's ability to repay.

## Trying the integration

The demo uses simulated bank connectivity by default. To experience Plaid's actual connection flow, enable Live Plaid Sandbox in the demo settings and use the following test credentials:

- Username: `user_good`
- Password: `pass_good`
- Verification code, if requested: `1234`

The integration runs through Netlify Functions and uses Plaid's Sandbox environment. No real banking credentials or financial information are required.

[Return to the project overview](../README.md)
