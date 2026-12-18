import {
  CognitoIdentityProviderClient,
  SignUpCommand,
  ConfirmSignUpCommand,
  InitiateAuthCommand,
  ForgotPasswordCommand,
  ConfirmForgotPasswordCommand,
  GetUserCommand,
  AdminGetUserCommand
} from '@aws-sdk/client-cognito-identity-provider'
import { sendJson } from './utils.js'
import { verifyCognitoToken, extractUserEmail } from './cognitoAuth.js'
import { findOrCreateContactByEmail } from './hubspotClient.js'
import { authenticateUserWithSrp } from './cognitoSrp.js'

// Initialize Cognito client
const AWS_REGION = process.env.CLOUD_AWS_REGION || process.env.AWS_REGION || 'us-east-1'

const cognitoClient = new CognitoIdentityProviderClient({
  region: AWS_REGION
})

const CLIENT_ID = process.env.COGNITO_CLIENT_ID
const USER_POOL_ID = process.env.COGNITO_USER_POOL_ID

async function passwordAuthFlow(email, password) {
  const command = new InitiateAuthCommand({
    ClientId: CLIENT_ID,
    AuthFlow: 'USER_PASSWORD_AUTH',
    AuthParameters: {
      USERNAME: email.toLowerCase().trim(),
      PASSWORD: password
    }
  })

  const result = await cognitoClient.send(command)

  if (!result.AuthenticationResult) {
    const error = new Error('Authentication failed')
    error.name = 'AuthenticationFailed'
    throw error
  }

  return {
    idToken: result.AuthenticationResult.IdToken,
    accessToken: result.AuthenticationResult.AccessToken,
    refreshToken: result.AuthenticationResult.RefreshToken,
    expiresIn: result.AuthenticationResult.ExpiresIn
  }
}

async function respondWithTokens(res, tokens) {
  const tokenPayload = await verifyCognitoToken(tokens.idToken, 'id')
  const userEmail = extractUserEmail(tokenPayload)

  sendJson(res, 200, {
    success: true,
    tokens: {
      idToken: tokens.idToken,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: tokens.expiresIn ?? Math.max(tokenPayload.exp - Math.floor(Date.now() / 1000), 0)
    },
    user: {
      email: userEmail,
      sub: tokenPayload.sub
    }
  })
}

function shouldFallbackToSrp(error) {
  if (!error) return false
  if (error.name === 'InvalidParameterException' && error.message?.includes('USER_PASSWORD_AUTH flow not enabled')) {
    return true
  }
  if (typeof error.message === 'string' && error.message.includes('USER_PASSWORD_AUTH flow not enabled')) {
    return true
  }
  return false
}

/**
 * Register authentication routes with Express server
 * These routes handle user sign-up, login, password reset, etc.
 */
export function registerAuthRoutes(server) {
  // Sign up a new user
  server.middlewares.use('/api/auth/signup', async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.statusCode = 204
      res.end()
      return
    }

    if (req.method !== 'POST') {
      sendJson(res, 405, { success: false, message: 'Method not allowed' })
      return
    }

    try {
      const { email, password, name, timezone } = req.body

      if (!email || !password) {
        sendJson(res, 400, {
          success: false,
          message: 'Email and password are required'
        })
        return
      }

      // Parse name into first and last
      const nameParts = (name || '').trim().split(' ')
      const firstName = nameParts[0] || ''
      const lastName = nameParts.slice(1).join(' ') || ''

      // Use provided timezone or default to America/New_York
      const userTimezone = timezone || 'America/New_York'

      // Create or find HubSpot contact first (to get contact ID for profile URL)
      let hubspotContact = null
      let profileUrl = 'https://example.com/profile' // Fallback profile URL

      try {
        hubspotContact = await findOrCreateContactByEmail(email, {
          firstname: firstName,
          lastname: lastName,
          email: email.toLowerCase().trim()
        })

        // Build HubSpot contact URL
        // Format: https://app.hubspot.com/contacts/PORTAL_ID/contact/CONTACT_ID
        const portalId = process.env.HUBSPOT_PORTAL_ID || '47935698'
        if (hubspotContact?.id) {
          profileUrl = `https://app.hubspot.com/contacts/${portalId}/contact/${hubspotContact.id}`
        }

        console.log(`✓ HubSpot contact created/found for ${email}`)
      } catch (hubspotError) {
        console.error('HubSpot contact creation failed:', hubspotError.message)
        // Continue with signup even if HubSpot fails
      }

      // Create user in Cognito with all required attributes
      const userAttributes = [
        { Name: 'email', Value: email.toLowerCase().trim() },
        { Name: 'given_name', Value: firstName || email.split('@')[0] }, // Use email prefix if no name
        { Name: 'family_name', Value: lastName || 'User' }, // Default to "User" if no last name
        { Name: 'zoneinfo', Value: userTimezone },
        { Name: 'profile', Value: profileUrl }
      ]

      const command = new SignUpCommand({
        ClientId: CLIENT_ID,
        Username: email.toLowerCase().trim(),
        Password: password,
        UserAttributes: userAttributes
      })

      const result = await cognitoClient.send(command)

      sendJson(res, 200, {
        success: true,
        message: 'User created successfully. Please check your email to verify your account.',
        userConfirmed: result.UserConfirmed,
        userSub: result.UserSub
      })
    } catch (error) {
      console.error('Sign up error:', error.name, error.message)

      // Handle specific Cognito errors
      let message = 'Sign up failed. Please try again.'
      if (error.name === 'UsernameExistsException') {
        message = 'An account with this email already exists.'
      } else if (error.name === 'InvalidPasswordException') {
        message = 'Password does not meet requirements. Use at least 8 characters with uppercase, lowercase, number, and special character.'
      } else if (error.name === 'InvalidParameterException') {
        message = error.message || 'Invalid email or password format.'
      }

      sendJson(res, 400, { success: false, message })
    }
  })

  // Confirm email verification
  server.middlewares.use('/api/auth/confirm', async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.statusCode = 204
      res.end()
      return
    }

    if (req.method !== 'POST') {
      sendJson(res, 405, { success: false, message: 'Method not allowed' })
      return
    }

    try {
      const { email, code } = req.body

      if (!email || !code) {
        sendJson(res, 400, {
          success: false,
          message: 'Email and confirmation code are required'
        })
        return
      }

      const command = new ConfirmSignUpCommand({
        ClientId: CLIENT_ID,
        Username: email.toLowerCase().trim(),
        ConfirmationCode: code
      })

      await cognitoClient.send(command)

      sendJson(res, 200, {
        success: true,
        message: 'Email verified successfully. You can now sign in.'
      })
    } catch (error) {
      console.error('Confirmation error:', error)

      let message = 'Verification failed. Please try again.'
      if (error.name === 'CodeMismatchException') {
        message = 'Invalid verification code. Please check the code and try again.'
      } else if (error.name === 'ExpiredCodeException') {
        message = 'Verification code has expired. Please request a new one.'
      }

      sendJson(res, 400, { success: false, message })
    }
  })

  // Sign in / Login
  server.middlewares.use('/api/auth/login', async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.statusCode = 204
      res.end()
      return
    }

    if (req.method !== 'POST') {
      sendJson(res, 405, { success: false, message: 'Method not allowed' })
      return
    }

    try {
      const { email, password } = req.body

      if (!email || !password) {
        sendJson(res, 400, {
          success: false,
          message: 'Email and password are required'
        })
        return
      }

      try {
        const tokens = await passwordAuthFlow(email, password)
        await respondWithTokens(res, tokens)
        return
      } catch (error) {
        // If USER_PASSWORD_AUTH isn't enabled, fall back to SRP authentication
        if (shouldFallbackToSrp(error)) {
          try {
            const tokens = await authenticateUserWithSrp(email.toLowerCase().trim(), password)
            await respondWithTokens(res, tokens)
            return
          } catch (srpError) {
            console.error('SRP login error:', srpError)
            throw srpError
          }
        }
        throw error
      }
    } catch (error) {
      console.error('Login error:', error)

      let message = 'Login failed. Please check your credentials.'
      if (error.name === 'NotAuthorizedException') {
        message = 'Incorrect email or password.'
      } else if (error.name === 'UserNotConfirmedException') {
        message = 'Please verify your email before signing in.'
      } else if (error.name === 'UserNotFoundException') {
        message = 'No account found with this email.'
      } else if (error.name === 'InvalidPasswordException' || error.name === 'PasswordChangeRequired') {
        message = 'Password change required. Please reset your password.'
      } else if (error.name === 'InvalidParameterException' && error.message?.includes('flow not enabled')) {
        message = 'This app client does not allow password authentication. Enable USER_PASSWORD_AUTH or use SRP.'
      }

      sendJson(res, 401, { success: false, message })
    }
  })

  // Refresh tokens using refresh token
  server.middlewares.use('/api/auth/refresh', async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.statusCode = 204
      res.end()
      return
    }

    if (req.method !== 'POST') {
      sendJson(res, 405, { success: false, message: 'Method not allowed' })
      return
    }

    try {
      const { refreshToken } = req.body

      if (!refreshToken) {
        sendJson(res, 400, {
          success: false,
          message: 'Refresh token is required'
        })
        return
      }

      // Use REFRESH_TOKEN_AUTH flow to get new tokens
      const command = new InitiateAuthCommand({
        ClientId: CLIENT_ID,
        AuthFlow: 'REFRESH_TOKEN_AUTH',
        AuthParameters: {
          REFRESH_TOKEN: refreshToken
        }
      })

      const result = await cognitoClient.send(command)

      if (!result.AuthenticationResult) {
        throw new Error('Token refresh failed')
      }

      const tokens = {
        idToken: result.AuthenticationResult.IdToken,
        accessToken: result.AuthenticationResult.AccessToken,
        // Refresh token may or may not be rotated depending on Cognito config
        refreshToken: result.AuthenticationResult.RefreshToken || refreshToken,
        expiresIn: result.AuthenticationResult.ExpiresIn
      }

      await respondWithTokens(res, tokens)
    } catch (error) {
      console.error('Token refresh error:', error)

      let message = 'Token refresh failed. Please sign in again.'
      if (error.name === 'NotAuthorizedException') {
        message = 'Refresh token expired or invalid. Please sign in again.'
      }

      sendJson(res, 401, { success: false, message })
    }
  })

  // Logout (client-side token deletion is primary mechanism)
  server.middlewares.use('/api/auth/logout', async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.statusCode = 204
      res.end()
      return
    }

    if (req.method !== 'POST') {
      sendJson(res, 405, { success: false, message: 'Method not allowed' })
      return
    }

    // With JWT tokens, logout is primarily client-side (delete tokens)
    // Server-side global sign out would require admin credentials
    // For now, just acknowledge the logout
    sendJson(res, 200, {
      success: true,
      message: 'Logged out successfully'
    })
  })

  // Get current session/user info
  server.middlewares.use('/api/auth/session', async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.statusCode = 204
      res.end()
      return
    }

    if (req.method !== 'GET') {
      sendJson(res, 405, { success: false, message: 'Method not allowed' })
      return
    }

    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      sendJson(res, 401, {
        success: false,
        message: 'Not authenticated'
      })
      return
    }

    try {
      const token = authHeader.substring(7) // Remove 'Bearer ' prefix
      const payload = await verifyCognitoToken(token, 'id')
      const email = extractUserEmail(payload)

      sendJson(res, 200, {
        success: true,
        user: {
          email,
          sub: payload.sub,
          emailVerified: payload.email_verified || false
        }
      })
    } catch (error) {
      console.error('Session validation error:', error)
      sendJson(res, 401, {
        success: false,
        message: 'Session expired or invalid'
      })
    }
  })

  // Forgot password (initiate reset)
  server.middlewares.use('/api/auth/forgot-password', async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.statusCode = 204
      res.end()
      return
    }

    if (req.method !== 'POST') {
      sendJson(res, 405, { success: false, message: 'Method not allowed' })
      return
    }

    try {
      const { email } = req.body

      if (!email) {
        sendJson(res, 400, {
          success: false,
          message: 'Email is required'
        })
        return
      }

      const command = new ForgotPasswordCommand({
        ClientId: CLIENT_ID,
        Username: email.toLowerCase().trim()
      })

      await cognitoClient.send(command)

      sendJson(res, 200, {
        success: true,
        message: 'Password reset code sent to your email'
      })
    } catch (error) {
      console.error('Forgot password error:', error)

      // Don't reveal if user exists or not (security best practice)
      sendJson(res, 200, {
        success: true,
        message: 'If an account with that email exists, a password reset code has been sent.'
      })
    }
  })

  // Confirm forgot password (complete reset)
  server.middlewares.use('/api/auth/reset-password', async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.statusCode = 204
      res.end()
      return
    }

    if (req.method !== 'POST') {
      sendJson(res, 405, { success: false, message: 'Method not allowed' })
      return
    }

    try {
      const { email, code, newPassword } = req.body

      if (!email || !code || !newPassword) {
        sendJson(res, 400, {
          success: false,
          message: 'Email, code, and new password are required'
        })
        return
      }

      const command = new ConfirmForgotPasswordCommand({
        ClientId: CLIENT_ID,
        Username: email.toLowerCase().trim(),
        ConfirmationCode: code,
        Password: newPassword
      })

      await cognitoClient.send(command)

      sendJson(res, 200, {
        success: true,
        message: 'Password reset successfully. You can now sign in with your new password.'
      })
    } catch (error) {
      console.error('Reset password error:', error)

      let message = 'Password reset failed. Please try again.'
      if (error.name === 'CodeMismatchException') {
        message = 'Invalid reset code. Please check the code and try again.'
      } else if (error.name === 'ExpiredCodeException') {
        message = 'Reset code has expired. Please request a new one.'
      } else if (error.name === 'InvalidPasswordException') {
        message = 'New password does not meet requirements.'
      }

      sendJson(res, 400, { success: false, message })
    }
  })
}

// Log configuration on module load
console.log('Cognito Auth Service initialized')
console.log(`User Pool ID: ${USER_POOL_ID ? '✓' : '✗ NOT CONFIGURED'}`)
console.log(`Client ID: ${CLIENT_ID ? '✓' : '✗ NOT CONFIGURED'}`)
console.log(`Region: ${AWS_REGION}`)

if (!USER_POOL_ID || !CLIENT_ID) {
  console.warn('⚠️  Cognito credentials not configured. Authentication will not work.')
  console.warn('   Set COGNITO_USER_POOL_ID and COGNITO_CLIENT_ID in .env.local')
}
