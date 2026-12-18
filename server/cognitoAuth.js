import { CognitoJwtVerifier } from 'aws-jwt-verify'
import { CognitoIdentityProviderClient, AdminGetUserCommand } from '@aws-sdk/client-cognito-identity-provider'
import { sendJson } from './utils.js'

// Lazy-loaded JWT verifiers (created only when Cognito is configured)
let idTokenVerifier = null
let accessTokenVerifier = null
let adminCognitoClient = null

/**
 * Get or create ID token verifier
 * @returns {CognitoJwtVerifier} ID token verifier instance
 */
function getIdTokenVerifier() {
  if (!idTokenVerifier && isCognitoConfigured()) {
    idTokenVerifier = CognitoJwtVerifier.create({
      userPoolId: process.env.COGNITO_USER_POOL_ID,
      tokenUse: 'id',
      clientId: process.env.COGNITO_CLIENT_ID
    })
  }
  return idTokenVerifier
}

/**
 * Get or create access token verifier
 * @returns {CognitoJwtVerifier} Access token verifier instance
 */
function getAccessTokenVerifier() {
  if (!accessTokenVerifier && isCognitoConfigured()) {
    accessTokenVerifier = CognitoJwtVerifier.create({
      userPoolId: process.env.COGNITO_USER_POOL_ID,
      tokenUse: 'access',
      clientId: process.env.COGNITO_CLIENT_ID
    })
  }
  return accessTokenVerifier
}

function getAdminCognitoClient() {
  if (!adminCognitoClient && isCognitoConfigured()) {
    adminCognitoClient = new CognitoIdentityProviderClient({
      region: process.env.CLOUD_AWS_REGION || process.env.AWS_REGION || 'us-east-1'
    })
  }
  return adminCognitoClient
}

async function lookupUserEmail(username) {
  if (!username || !process.env.COGNITO_USER_POOL_ID) return null
  const client = getAdminCognitoClient()
  if (!client) return null

  try {
    const command = new AdminGetUserCommand({
      UserPoolId: process.env.COGNITO_USER_POOL_ID,
      Username: username
    })
    const result = await client.send(command)
    const emailAttr = result.UserAttributes?.find((attr) => attr.Name === 'email')
    return emailAttr?.Value || null
  } catch (error) {
    console.warn('AdminGetUser lookup failed:', error.message)
    return null
  }
}

/**
 * Check if Cognito is properly configured
 * @returns {boolean}
 */
export function isCognitoConfigured() {
  return !!(
    process.env.COGNITO_USER_POOL_ID &&
    process.env.COGNITO_USER_POOL_ID !== 'NOT_CONFIGURED' &&
    process.env.COGNITO_CLIENT_ID &&
    process.env.COGNITO_CLIENT_ID !== 'NOT_CONFIGURED'
  )
}

/**
 * Verify and decode a Cognito JWT token
 * @param {string} token - The JWT token to verify
 * @param {'id'|'access'} tokenType - Type of token to verify
 * @returns {Promise<object>} Decoded and verified token payload
 */
export async function verifyCognitoToken(token, tokenType = 'id') {
  try {
    const verifier = tokenType === 'id' ? getIdTokenVerifier() : getAccessTokenVerifier()
    if (!verifier) {
      throw new Error('Cognito is not configured')
    }
    const payload = await verifier.verify(token)
    return payload
  } catch (error) {
    console.error('Token verification failed:', error.message)
    throw new Error('Invalid or expired token')
  }
}

/**
 * Extract user email from Cognito token payload
 * @param {object} tokenPayload - Decoded Cognito token
 * @returns {string} User's email address
 */
export function extractUserEmail(tokenPayload) {
  const candidates = [
    tokenPayload.email,
    tokenPayload.username,
    tokenPayload['cognito:username']
  ]

  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.includes('@')) {
      return candidate.toLowerCase()
    }
  }

  return null
}

/**
 * Extract user ID (sub) from Cognito token payload
 * @param {object} tokenPayload - Decoded Cognito token
 * @returns {string} User's Cognito sub (UUID)
 */
export function extractUserSub(tokenPayload) {
  return tokenPayload.sub || null
}

/**
 * Express middleware to protect routes with Cognito authentication
 * In production, trusts API Gateway's JWT validation and extracts user from request context
 * In development, can optionally verify tokens directly
 *
 * Usage:
 *   app.get('/api/protected', requireCognitoAuth, (req, res) => {
 *     const userEmail = req.user.email
 *     const userId = req.user.sub
 *     ...
 *   })
 */
export function requireCognitoAuth(req, res, next) {
  // Check if API Gateway already validated the JWT (best practice)
  // API Gateway sets requestContext.authorizer.jwt when JWT authorizer is used
  if (req.requestContext?.authorizer?.jwt) {
    const jwtClaims = req.requestContext.authorizer.jwt.claims

    // Extract user info from validated JWT claims
    req.user = {
      sub: jwtClaims.sub,
      email: jwtClaims.email || jwtClaims.username,
      cognitoUsername: jwtClaims['cognito:username'] || jwtClaims.username,
      emailVerified: jwtClaims.email_verified === 'true' || jwtClaims.email_verified === true,
      tokenPayload: jwtClaims
    }

    console.log(`Authenticated user (API Gateway): ${req.user.email} (${req.user.sub})`)
    return next()
  }

  // Fallback: verify token directly (for local development or direct Lambda calls)
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return sendJson(res, 401, {
      success: false,
      message: 'Missing or invalid authorization header. Please provide a valid Bearer token.'
    })
  }

  const token = authHeader.substring(7) // Remove 'Bearer ' prefix

  const tryVerify = async () => {
    try {
      return await verifyCognitoToken(token, 'access')
    } catch (error) {
      console.warn('Access token verification failed, attempting ID token:', error.message)
      return verifyCognitoToken(token, 'id')
    }
  }

  ;(async () => {
    try {
      const payload = await tryVerify()
      const user = {
        sub: extractUserSub(payload),
        email: extractUserEmail(payload),
        cognitoUsername: payload['cognito:username'] || payload.username,
        emailVerified: payload.email_verified || false,
        tokenPayload: payload
      }

      if (!user.email || !user.email.includes('@')) {
        user.email = await lookupUserEmail(user.cognitoUsername || user.sub)
      }

      if (!user.email) {
        throw new Error('Unable to resolve user email')
      }

      req.user = user
      console.log(`Authenticated user (direct verification): ${req.user.email} (${req.user.sub})`)
      next()
    } catch (error) {
      console.error('Authentication failed:', error.message)
      sendJson(res, 401, {
        success: false,
        message: 'Authentication failed. Your session may have expired. Please sign in again.'
      })
    }
  })()
}

/**
 * Optional middleware for development/testing
 * Allows bypassing Cognito auth if COGNITO_USER_POOL_ID is not configured
 *
 * WARNING: Only use in development! Remove or disable in production
 */
export function optionalCognitoAuth(req, res, next) {
  if (!process.env.COGNITO_USER_POOL_ID || process.env.COGNITO_USER_POOL_ID === 'NOT_CONFIGURED') {
    console.warn('⚠️  Cognito not configured, skipping authentication')

    // For development, extract email from request body or use default
    req.user = {
      sub: 'dev-user-id',
      email: req.body?.email || req.query?.email || process.env.AUTH_USERNAME || 'demo@example.com',
      cognitoUsername: 'dev-user',
      emailVerified: true,
      tokenPayload: { dev: true }
    }

    return next()
  }

  // If Cognito is configured, use normal auth
  return requireCognitoAuth(req, res, next)
}

// Log configuration status on module load
console.log('Cognito JWT Verifier initialized')
console.log(`User Pool ID: ${process.env.COGNITO_USER_POOL_ID ? '✓ Configured' : '✗ Not configured'}`)
console.log(`Client ID: ${process.env.COGNITO_CLIENT_ID ? '✓ Configured' : '✗ Not configured'}`)
