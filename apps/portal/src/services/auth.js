import { apiFetch, buildApiUrl } from '@/lib/apiClient'
import {
  authenticateUser as cognitoLogin,
  signUpUser as cognitoSignUp,
  confirmRegistration as cognitoConfirm,
  forgotPasswordRequest as cognitoForgotPassword,
  confirmPassword as cognitoConfirmPassword,
  completeNewPasswordChallenge as cognitoCompleteNewPassword
} from './cognitoClient'

/**
 * Authentication service using AWS Cognito
 * Handles user sign up, login, password reset, and session management
 */

// Token storage keys
const ID_TOKEN_KEY = 'demoIdToken'
const ACCESS_TOKEN_KEY = 'demoAccessToken'
const REFRESH_TOKEN_KEY = 'demoRefreshToken'
const USER_EMAIL_KEY = 'demoUserEmail'
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || ''

/**
 * Extract email from JWT token without verification
 * JWT format: header.payload.signature - we only need the payload
 * @param {string} token - JWT token
 * @returns {string|null} Email from token or null if invalid
 */
function extractEmailFromToken(token) {
  try {
    if (!token) return null
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const payload = JSON.parse(atob(parts[1]))
    return payload.email || null
  } catch (error) {
    // console.warn('[Auth] Failed to extract email from token:', error.message)
    return null
  }
}

/**
 * Store Cognito tokens in localStorage
 * @param {Object} tokens - Tokens from Cognito
 * @param {string} tokens.idToken - ID token (used for user info)
 * @param {string} tokens.accessToken - Access token (used for API authorization)
 * @param {string} tokens.refreshToken - Refresh token (used to get new tokens)
 */
export function storeTokens({ idToken, accessToken, refreshToken }) {
  if (idToken) {
    localStorage.setItem(ID_TOKEN_KEY, idToken)
    // console.log('[Auth] Stored ID token')
  }
  if (accessToken) {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
    // console.log('[Auth] Stored access token')
  }
  if (refreshToken) {
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
    // console.log('[Auth] Stored refresh token')
  } else {
    // console.warn('[Auth] No refresh token received - token refresh will not be possible')
  }
}

/**
 * Get stored ID token (contains user information)
 * @returns {string|null} ID token
 */
export function getStoredToken() {
  return localStorage.getItem(ID_TOKEN_KEY)
}

/**
 * Get stored access token (for API authorization)
 * @returns {string|null} Access token
 */
export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY)
}

/**
 * Get stored refresh token
 * @returns {string|null} Refresh token
 */
export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY)
}

/**
 * Clear all stored tokens
 */
export function clearTokens() {
  localStorage.removeItem(ID_TOKEN_KEY)
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem(USER_EMAIL_KEY)
}

/**
 * Store token (legacy function for backwards compatibility)
 * @param {string} token - Token to store
 */
export function storeToken(token) {
  if (token) {
    localStorage.setItem(ID_TOKEN_KEY, token)
  }
}

/**
 * Clear token (legacy function for backwards compatibility)
 */
export function clearToken() {
  clearTokens()
}

/**
 * Sign up a new user
 * @param {Object} params
 * @param {string} params.email - User's email
 * @param {string} params.password - User's password
 * @param {string} [params.name] - User's full name (optional)
 * @returns {Promise<Object>} Sign up result
 */
export async function signUp({ email, password, name }) {
  try {
    const result = await cognitoSignUp(email, password, name)

    // Store email for verification flow
    localStorage.setItem(USER_EMAIL_KEY, email)

    return {
      success: true,
      userSub: result.userSub,
      userConfirmed: result.userConfirmed
    }
  } catch (error) {
    throw new Error(error.message || 'Sign up failed')
  }
}

/**
 * Confirm email with verification code
 * @param {Object} params
 * @param {string} params.email - User's email
 * @param {string} params.code - Verification code from email
 * @returns {Promise<Object>} Confirmation result
 */
export async function confirmSignUp({ email, code }) {
  try {
    await cognitoConfirm(email, code)
    return { success: true }
  } catch (error) {
    throw new Error(error.message || 'Verification failed')
  }
}

/**
 * Sign in with email and password
 * @param {Object} params
 * @param {string} params.email - User's email
 * @param {string} params.password - User's password
 * @returns {Promise<Object>} Login result with user info
 */
export async function login({ email, password }) {
  try {
    const tokens = await cognitoLogin(email, password)

    // Store all tokens
    storeTokens(tokens)

    // Store user email
    localStorage.setItem(USER_EMAIL_KEY, email)

    return {
      user: { email },
      token: tokens.idToken // For backwards compatibility
    }
  } catch (error) {
    // console.error('Login error in auth.js:', error)
    // console.error('Error message:', error.message)
    // console.error('Error code:', error.code)
    throw new Error(error.message || 'Login failed')
  }
}

/**
 * Sign out current user
 * @returns {Promise<void>}
 */
export async function logout() {
  try {
    await apiFetch('/api/auth/logout', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${getStoredToken()}`
      }
    })
  } catch (error) {
    // console.error('Logout API call failed:', error)
    // Continue with local cleanup even if API call fails
  }

  clearTokens()
}

/**
 * Refresh authentication tokens using refresh token
 * @returns {Promise<Object|null>} New tokens or null if refresh failed
 */
async function refreshTokens() {
  const refreshToken = getRefreshToken()
  if (!refreshToken) {
    // console.warn('[Auth] No refresh token available for token refresh')
    return null
  }

  try {
    // Build full URL - apiFetch automatically adds access token which we don't want
    // So use native fetch with full URL built from API_BASE
    const url = API_BASE_URL ? `${API_BASE_URL}/api/auth/refresh` : '/api/auth/refresh'
    // console.log(`[Auth] Refreshing tokens using URL: ${url}`)

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ refreshToken })
    })

    if (!response.ok) {
      const errorText = await response.text()
      // console.warn(`[Auth] Token refresh failed with status ${response.status}: ${errorText}`)
      return null
    }

    const data = await response.json()
    if (!data?.success || !data?.tokens) {
      // console.warn('[Auth] Token refresh response invalid or unsuccessful:', data)
      return null
    }

    // Store new tokens
    storeTokens({
      idToken: data.tokens.idToken,
      accessToken: data.tokens.accessToken,
      refreshToken: data.tokens.refreshToken
    })

    // console.log('[Auth] ✓ Tokens refreshed successfully')
    return data.tokens
  } catch (error) {
    // console.error('[Auth] Token refresh error:', error.message, error)
    return null
  }
}

/**
 * Get current session
 * Validates the stored token and returns user information
 * If token is expired, attempts to refresh using refresh token
 * @returns {Promise<Object|null>} Session with user info or null if not authenticated
 */
export async function fetchSession() {
  const token = getStoredToken()
  if (!token) {
    // console.log('[Auth] No stored token found')
    return null
  }

  // console.log('[Auth] Validating session with current token...')
  try {
    // Try to validate current session with current token
    const response = await apiFetch('/api/auth/session', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })

    if (response.ok) {
      const data = await response.json()
      if (data?.success) {
        // console.log('[Auth] ✓ Session valid with current token')
        return {
          user: data.user,
          token
        }
      } else {
        // console.log('[Auth] Session response not successful:', data)
      }
    } else {
      // console.log(`[Auth] Session validation failed with status ${response.status}`)
    }

    // Current token validation failed, try to refresh
    // console.log('[Auth] Token expired or invalid, attempting refresh...')
    const newTokens = await refreshTokens()

    if (!newTokens) {
      // console.log('[Auth] Token refresh returned null, clearing tokens')
      clearTokens()
      return null
    }

    // Wait a tick to ensure tokens are persisted to localStorage
    await new Promise(resolve => setTimeout(resolve, 0))

    // Tokens are already validated by Cognito during refresh, so we can return the session directly
    // This avoids issues with token verification on the backend
    // console.log('[Auth] ✓ Session restored with refreshed token')
    return {
      user: { email: extractEmailFromToken(newTokens.idToken) },
      token: newTokens.idToken
    }
  } catch (error) {
    // console.error('[Auth] Session validation error:', error.message, error)
    clearTokens()
    return null
  }
}

/**
 * Initiate forgot password flow
 * Sends a password reset code to the user's email
 * @param {Object} params
 * @param {string} params.email - User's email
 * @returns {Promise<Object>} Result
 */
export async function forgotPassword({ email }) {
  try {
    await cognitoForgotPassword(email)

    // Store email for reset flow
    localStorage.setItem(USER_EMAIL_KEY, email)

    return { success: true }
  } catch (error) {
    throw new Error(error.message || 'Password reset request failed')
  }
}

/**
 * Complete forgot password flow with code and new password
 * @param {Object} params
 * @param {string} params.email - User's email
 * @param {string} params.code - Reset code from email
 * @param {string} params.newPassword - New password
 * @returns {Promise<Object>} Result
 */
export async function resetPassword({ email, code, newPassword }) {
  try {
    await cognitoConfirmPassword(email, code, newPassword)
    return { success: true }
  } catch (error) {
    throw new Error(error.message || 'Password reset failed')
  }
}

/**
 * Complete new password challenge for first-time login
 * @param {Object} params
 * @param {Object} params.cognitoUser - Cognito user object from login response
 * @param {string} params.newPassword - New password
 * @param {Object} [params.userAttributes] - User attributes
 * @returns {Promise<Object>} Login result with tokens
 */
export async function completeNewPassword({ cognitoUser, newPassword, userAttributes = {} }) {
  try {
    const tokens = await cognitoCompleteNewPassword(cognitoUser, newPassword, userAttributes)

    // Store all tokens
    storeTokens(tokens)

    // Store user email if available
    if (userAttributes.email) {
      localStorage.setItem(USER_EMAIL_KEY, userAttributes.email)
    }

    return {
      user: { email: userAttributes.email || userAttributes.username },
      token: tokens.idToken // For backwards compatibility
    }
  } catch (error) {
    throw new Error(error.message || 'Password change failed')
  }
}

/**
 * Get stored user email (for convenience)
 * @returns {string|null} User's email
 */
export function getStoredUserEmail() {
  return localStorage.getItem(USER_EMAIL_KEY)
}

/**
 * Check if user is authenticated (has valid token)
 * Note: This only checks for token presence, not validity
 * Use fetchSession() for actual validation
 * @returns {boolean}
 */
export function isAuthenticated() {
  return !!getStoredToken()
}
