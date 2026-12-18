# Commercial Lending Demo

Demo commercial lending platform: marketing site, borrower portal, and document-analysis backend. All names, contacts, and infrastructure IDs are placeholders.

## Running the app

```bash
npm install
npm run dev
```

## Building the app

```bash
npm run build
```

## Environment variables

| Name | Description |
| --- | --- |
| `VITE_API_BASE_URL` | Lambda Function URL for primary API (auth, tasks, etc.) |
| `VITE_HUBSPOT_API_BASE_URL` | Lambda Function URL dedicated to HubSpot deals/funding requests |
| `UPLOADS_BUCKET` | S3 bucket for borrower document uploads (`commercial-lending-uploads-123456789012`) |
| `HUBSPOT_FILE_FOLDER_PATH` | HubSpot file manager folder path (use `/commercial-lending-borrower-uploads`) |

For more information and support, please contact the platform support at your administrator.

## HubSpot file staging

Uploading borrower documents now stages files on disk before HubSpot fetches them via `import-from-url`.

- Set `FILE_STAGING_BASE_URL` (or `PUBLIC_BASE_URL`) in `.env.local` to the publicly reachable base URL for this app (e.g. your `ngrok` tunnel).
- Optionally set `FILE_STAGING_DIR` to change the folder used to hold staged files (default: `.staged-uploads/`).
- The Vite dev server serves staged files from `/uploads/:fileName`, and planned import requests reference that path.

## Automated login test

Use the helper script to verify the API login endpoint end-to-end:

```bash
export BORROWER_TEST_EMAIL="your_test_user@example.com"
export BORROWER_TEST_PASSWORD="Secret123!"
npm run test:login
```

### Portal funding request smoke test

Runs a full login → fetch deals → create funding request flow against the configured API base. Requires `BORROWER_TEST_EMAIL` and `BORROWER_TEST_PASSWORD` to be set to a valid Cognito user.

```bash
npm run test:portal
```

This test also uses `VITE_HUBSPOT_API_BASE_URL` to hit the HubSpot-only Lambda Function URL that returns deals and creates funding requests.

You can also set these variables in `.env.local`. The script sends a POST to the configured `VITE_API_BASE_URL` (defaults to `http://localhost:3001`) and exits with a non-zero status if the login fails.
