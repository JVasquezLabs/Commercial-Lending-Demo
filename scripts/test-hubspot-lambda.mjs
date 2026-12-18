#!/usr/bin/env node

// Test HubSpot Lambda endpoints
const HUBSPOT_LAMBDA_URL = 'https://your-function-id.lambda-url.us-east-1.on.aws'
const TEST_EMAIL = 'demo@example.com'

// Get a real token by logging in
async function getToken() {
  const response = await fetch('https://cognito-idp.us-east-1.amazonaws.com/', {
    method: 'POST',
    headers: {
      'X-Amz-Target': 'AWSCognitoIdentityProviderService.InitiateAuth',
      'Content-Type': 'application/x-amz-json-1.1'
    },
    body: JSON.stringify({
      ClientId: 'your-cognito-app-client-id',
      AuthFlow: 'USER_PASSWORD_AUTH',
      AuthParameters: {
        USERNAME: TEST_EMAIL,
        PASSWORD: process.env.TEST_PASSWORD || 'TestPassword123!'
      }
    })
  })

  const data = await response.json()
  if (!response.ok) {
    throw new Error(`Login failed: ${JSON.stringify(data)}`)
  }

  return data.AuthenticationResult.IdToken
}

async function testDeals(token) {
  console.log('\n🔍 Testing GET /deals...')
  const response = await fetch(`${HUBSPOT_LAMBDA_URL}/deals`, {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  })

  console.log(`Status: ${response.status} ${response.statusText}`)
  const text = await response.text()
  console.log(`Response: ${text.substring(0, 500)}`)

  return response.ok
}

async function testFundingRequest(token) {
  console.log('\n🔍 Testing POST /funding-requests...')
  const response = await fetch(`${HUBSPOT_LAMBDA_URL}/funding-requests`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      name: 'Test Request',
      amount: 50000,
      notes: 'Testing from script'
    })
  })

  console.log(`Status: ${response.status} ${response.statusText}`)
  const text = await response.text()
  console.log(`Response: ${text.substring(0, 500)}`)

  return response.ok
}

async function main() {
  try {
    console.log('🔐 Getting auth token...')
    const token = await getToken()
    console.log('✓ Token received')

    const dealsOk = await testDeals(token)
    const fundingOk = await testFundingRequest(token)

    console.log('\n📊 Summary:')
    console.log(`  GET /deals: ${dealsOk ? '✓' : '✗'}`)
    console.log(`  POST /funding-requests: ${fundingOk ? '✓' : '✗'}`)

    if (!dealsOk || !fundingOk) {
      process.exit(1)
    }
  } catch (error) {
    console.error('\n❌ Test failed:', error.message)
    process.exit(1)
  }
}

main()
