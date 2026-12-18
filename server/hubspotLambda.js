import './env-loader.js'

import { CognitoIdentityProviderClient, AdminGetUserCommand } from '@aws-sdk/client-cognito-identity-provider'
import { getDealsByEmail, createFundingRequestForEmail, findOrCreateContactByEmail } from './hubspotClient.js'
import { verifyCognitoToken, extractUserEmail, extractUserSub } from './cognitoAuth.js'

const REGION = process.env.CLOUD_AWS_REGION || process.env.AWS_REGION || 'us-east-1'
const cognitoAdminClient = new CognitoIdentityProviderClient({ region: REGION })

const jsonResponse = (statusCode, payload) => ({
  statusCode,
  body: JSON.stringify(payload ?? {}),
  headers: {
    'Content-Type': 'application/json'
  }
})

async function lookupUserEmail(username) {
  if (!username || !process.env.COGNITO_USER_POOL_ID) return null
  try {
    const command = new AdminGetUserCommand({
      UserPoolId: process.env.COGNITO_USER_POOL_ID,
      Username: username
    })
    const result = await cognitoAdminClient.send(command)
    const emailAttr = result.UserAttributes?.find((attr) => attr.Name === 'email')
    return emailAttr?.Value || null
  } catch (error) {
    console.warn('Lookup user email failed:', error.message)
    return null
  }
}

async function authenticate(event) {
  const authHeader = event.headers?.authorization || event.headers?.Authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new Error('Missing Authorization header')
  }

  const token = authHeader.slice(7)
  let payload
  try {
    payload = await verifyCognitoToken(token, 'access')
  } catch (error) {
    console.warn('Access token verification failed:', error.message)
    payload = await verifyCognitoToken(token, 'id')
  }

  let email = extractUserEmail(payload)
  if (!email || !email.includes('@')) {
    email = await lookupUserEmail(payload['cognito:username'] || payload.username || payload.sub)
  }

  if (!email) {
    throw new Error('Unable to resolve user email')
  }

  return {
    email,
    sub: extractUserSub(payload) || payload['cognito:username'] || payload.username
  }
}

function parseJsonBody(event) {
  if (!event.body) return {}
  const raw = event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf-8') : event.body
  try {
    return JSON.parse(raw)
  } catch (error) {
    throw new Error('Invalid JSON body')
  }
}

export async function handler(event) {
  const method = event.requestContext?.http?.method || 'GET'
  if (method === 'OPTIONS') {
    return { statusCode: 204, body: '' }
  }

  let user
  try {
    user = await authenticate(event)
  } catch (error) {
    console.error('Auth failed:', error.message)
    return jsonResponse(401, { success: false, message: 'Unauthorized' })
  }

  const rawPath = (event.requestContext?.http?.path || '').replace(/^\//, '')
  const path = rawPath.toLowerCase()

  try {
    if (method === 'GET' && path === 'deals') {
      await findOrCreateContactByEmail(user.email)
      const info = await getDealsByEmail(user.email)
      return jsonResponse(200, { success: true, data: info })
    }

    if (method === 'POST' && path === 'funding-requests') {
      await findOrCreateContactByEmail(user.email)
      const payload = parseJsonBody(event)
      if (!payload?.name) {
        return jsonResponse(400, { success: false, message: 'Request name is required.' })
      }

      const result = await createFundingRequestForEmail(user.email, {
        businessName: payload.name,
        loan_amount: payload.amount,
        loan_purpose: payload.notes
      })

      return jsonResponse(200, { success: true, data: result })
    }

    return jsonResponse(404, { success: false, message: 'Not found' })
  } catch (error) {
    console.error('HubSpot lambda error:', error)
    return jsonResponse(500, { success: false, message: error.message || 'Internal error' })
  }
}
