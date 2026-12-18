#!/usr/bin/env node
/**
 * End-to-end smoke test for portal-protected APIs:
 * 1. Logs in via /api/auth/login using Cognito credentials
 * 2. Fetches HubSpot deals (GET /api/hubspot/deals)
 * 3. Creates a funding request (POST /api/funding-requests)
 */
import path from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config({ path: path.resolve(__dirname, '../.env.local') })
dotenv.config()

const apiBase = process.env.VITE_API_BASE_URL || process.env.API_BASE_URL
const hubspotBase = process.env.VITE_HUBSPOT_API_BASE_URL || apiBase
const email = process.env.BORROWER_TEST_EMAIL || process.env.AUTH_USERNAME
const password = process.env.BORROWER_TEST_PASSWORD

if (!apiBase) {
  console.error('VITE_API_BASE_URL is not configured. Cannot run portal API test.')
  process.exit(1)
}

if (!email || !password) {
  console.error('BORROWER_TEST_EMAIL and BORROWER_TEST_PASSWORD must be set to run this test.')
  process.exit(1)
}

const buildUrl = (base, pathName) => {
  if (!base.endsWith('/') && !pathName.startsWith('/')) return `${base}/${pathName}`
  if (base.endsWith('/') && pathName.startsWith('/')) return `${base}${pathName.slice(1)}`
  return `${base}${pathName}`
}

async function request(base, pathName, init) {
  const response = await fetch(buildUrl(base, pathName), init)
  const text = await response.text()
  let data
  try {
    data = JSON.parse(text)
  } catch {
    data = text
  }

  if (!response.ok) {
    const error = new Error(`Request failed: ${response.status}`)
    error.response = response
    error.body = data
    throw error
  }
  return data
}

async function main() {
  console.log(`Logging in user ${email} via ${apiBase}`)
  const loginData = await request(apiBase, '/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  })

  const accessToken = loginData?.tokens?.accessToken
  if (!accessToken) {
    throw new Error('Login response missing access token')
  }

  const authHeaders = { Authorization: `Bearer ${accessToken}` }

  console.log('Fetching deals...')
  const dealsData = await request(hubspotBase, '/deals', {
    method: 'GET',
    headers: authHeaders
  })
  console.log(`Retrieved ${dealsData?.data?.deals?.length ?? 0} deals.`)

  const fundingPayload = {
    name: `QA Funding Request ${new Date().toISOString()}`,
    amount: 10000,
    notes: 'Automated smoke test - safe to ignore'
  }

  console.log('Creating funding request...')
  const fundingData = await request(hubspotBase, '/funding-requests', {
    method: 'POST',
    headers: { ...authHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify(fundingPayload)
  })

  console.log('Funding request created:', fundingData?.data?.id || fundingData?.data)
}

main().catch((error) => {
  console.error('Portal API test failed:', error.body || error)
  process.exit(1)
})
