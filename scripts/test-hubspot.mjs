#!/usr/bin/env node
/**
 * Smoke test for HubSpot integration:
 * 1. Creates a temporary contact + company via submitLoanApplicationToHubspot()
 * 2. Creates an associated deal (handled by the service)
 * 3. Deletes the deal, contact, and company to leave HubSpot clean
 */
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { existsSync } from 'node:fs'
import dotenv from 'dotenv'
import { submitLoanApplicationToHubspot } from '../server/hubspotClient.js'

const ENV_PATH = resolve(process.cwd(), '.env.local')
if (existsSync(ENV_PATH)) {
  dotenv.config({ path: ENV_PATH })
} else {
  dotenv.config()
}

const HUBSPOT_TOKEN = process.env.HUBSPOT_ACCESS_TOKEN
const HUBSPOT_BASE_URL = 'https://api.hubapi.com'

if (!HUBSPOT_TOKEN) {
  console.error('HUBSPOT_ACCESS_TOKEN is not set. Please configure credentials before running this test.')
  process.exit(1)
}

async function hubspotDelete(path) {
  const response = await fetch(`${HUBSPOT_BASE_URL}${path}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${HUBSPOT_TOKEN}`
    }
  })

  if (!response.ok && response.status !== 204) {
    const data = await response.text()
    throw new Error(`Failed to delete ${path}: ${response.status} ${data}`)
  }
}

async function run() {
  const uniqueSuffix = randomUUID().slice(0, 8)
  const email = `qa-hubspot-${uniqueSuffix}@example.com`

  console.log(`🧪 Starting HubSpot smoke test for ${email}`)

  const payload = {
    email,
    firstName: 'QA-delete',
    lastName: 'Automation',
    phone: '555-012200',
    businessName: `QA Test ${uniqueSuffix}`,
    industry: 'Other',
    yearsInBusiness: '6',
    avgMonthlyRevenue: '50030',
    loan_amount: '60000'
  }

  const result = await submitLoanApplicationToHubspot(payload)
  if (result?.contactExists) {
    throw new Error(`Unexpected existing contact for ${email}. Aborting cleanup to avoid deleting real data.`)
  }

  const { contactId, companyId, dealId } = result
  console.log('✅ Created HubSpot objects', { contactId, companyId, dealId })

  const cleanupErrors = []
  async function safeDelete(label, path) {
    if (!path) return
    try {
      await hubspotDelete(path)
      console.log(`🧹 Deleted ${label}`)
    } catch (error) {
      cleanupErrors.push({ label, error })
      console.error(`⚠️  Failed to delete ${label}:`, error.message)
    }
  }

  // Delete in reverse dependency order
  await safeDelete('deal', dealId ? `/crm/v3/objects/deals/${dealId}` : null)
  await safeDelete('contact', contactId ? `/crm/v3/objects/contacts/${contactId}` : null)
  await safeDelete('company', companyId ? `/crm/v3/objects/companies/${companyId}` : null)

  if (cleanupErrors.length > 0) {
    throw new Error(`Cleanup encountered issues: ${cleanupErrors.map((e) => e.label).join(', ')}`)
  }

  console.log('🎉 HubSpot smoke test completed successfully')
}

run().catch((error) => {
  console.error('❌ HubSpot smoke test failed:', error)
  process.exit(1)
})
