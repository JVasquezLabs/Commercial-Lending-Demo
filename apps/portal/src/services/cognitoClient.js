import {
  CognitoUserPool,
  CognitoUser,
  AuthenticationDetails,
  CognitoUserAttribute
} from 'amazon-cognito-identity-js'

const poolData = {
  UserPoolId: import.meta.env.VITE_COGNITO_USER_POOL_ID || 'us-east-1_XXXXXXXXX',
  ClientId: import.meta.env.VITE_COGNITO_CLIENT_ID || 'your-cognito-app-client-id'
}

const userPool = new CognitoUserPool(poolData)

/**
 * Translate Cognito error codes to user-friendly messages
 * @param {Error} error - Cognito error object
 * @returns {Error} Error with user-friendly message
 */
function translateCognitoError(error) {
  const errorMessages = {
    'NotAuthorizedException': 'Incorrect email or password.',
    'UserNotFoundException': 'Incorrect email or password. Please double-check your credentials.',
    'UserNotConfirmedException': 'Please verify your email before signing in. Check your inbox for the verification code.',
    'PasswordResetRequiredException': 'Password reset required. Please use "Forgot password".',
    'InvalidPasswordException': 'Password does not meet requirements.',
    'InvalidParameterException': 'Invalid email or password format.',
    'UsernameExistsException': 'An account with this email already exists.',
    'CodeMismatchException': 'Invalid verification code. Please check and try again.',
    'ExpiredCodeException': 'Verification code has expired. Please request a new one.',
    'LimitExceededException': 'Too many attempts. Please try again later.',
    'TooManyRequestsException': 'Too many requests. Please wait a moment and try again.'
  }

  const userMessage = errorMessages[error.code || error.name] || error.message || 'An error occurred. Please try again.'
  const translatedError = new Error(userMessage)
  translatedError.code = error.code || error.name
  translatedError.originalError = error
  return translatedError
}

export async function authenticateUser(email, password) {
  return new Promise((resolve, reject) => {
    const authenticationDetails = new AuthenticationDetails({
      Username: email.toLowerCase().trim(),
      Password: password
    })

    const cognitoUser = new CognitoUser({
      Username: email.toLowerCase().trim(),
      Pool: userPool
    })

    cognitoUser.authenticateUser(authenticationDetails, {
      onSuccess: (result) => {
        resolve({
          idToken: result.getIdToken().getJwtToken(),
          accessToken: result.getAccessToken().getJwtToken(),
          refreshToken: result.getRefreshToken().getToken(),
          expiresIn: result.getIdToken().getExpiration()
        })
      },
      onFailure: (err) => {
        reject(translateCognitoError(err))
      },
      newPasswordRequired: (userAttributes, requiredAttributes) => {
        // User needs to set a new password (first-time login with temporary password)
        resolve({
          challengeName: 'NEW_PASSWORD_REQUIRED',
          userAttributes,
          requiredAttributes,
          cognitoUser, // Pass the user object so password can be completed
          email: email.toLowerCase().trim()
        })
      }
    })
  })
}

export async function signUpUser(email, password, name) {
  return new Promise((resolve, reject) => {
    const attributeList = []

    const nameParts = (name || '').trim().split(' ')
    const firstName = nameParts[0] || ''
    const lastName = nameParts.slice(1).join(' ') || ''

    if (firstName) {
      attributeList.push(
        new CognitoUserAttribute({ Name: 'given_name', Value: firstName })
      )
    }

    if (lastName) {
      attributeList.push(
        new CognitoUserAttribute({ Name: 'family_name', Value: lastName })
      )
    }

    attributeList.push(
      new CognitoUserAttribute({ Name: 'email', Value: email.toLowerCase().trim() })
    )

    userPool.signUp(email.toLowerCase().trim(), password, attributeList, null, (err, result) => {
      if (err) {
        reject(translateCognitoError(err))
        return
      }
      resolve({
        userSub: result.userSub,
        userConfirmed: result.userConfirmed
      })
    })
  })
}

export async function confirmRegistration(email, code) {
  return new Promise((resolve, reject) => {
    const cognitoUser = new CognitoUser({
      Username: email.toLowerCase().trim(),
      Pool: userPool
    })

    cognitoUser.confirmRegistration(code, true, (err, result) => {
      if (err) {
        reject(translateCognitoError(err))
        return
      }
      resolve(result)
    })
  })
}

export async function forgotPasswordRequest(email) {
  return new Promise((resolve, reject) => {
    const cognitoUser = new CognitoUser({
      Username: email.toLowerCase().trim(),
      Pool: userPool
    })

    cognitoUser.forgotPassword({
      onSuccess: (result) => resolve(result),
      onFailure: (err) => reject(translateCognitoError(err))
    })
  })
}

export async function confirmPassword(email, code, newPassword) {
  return new Promise((resolve, reject) => {
    const cognitoUser = new CognitoUser({
      Username: email.toLowerCase().trim(),
      Pool: userPool
    })

    cognitoUser.confirmPassword(code, newPassword, {
      onSuccess: (result) => resolve(result),
      onFailure: (err) => reject(translateCognitoError(err))
    })
  })
}

export async function completeNewPasswordChallenge(cognitoUser, newPassword, userAttributes = {}) {
  return new Promise((resolve, reject) => {
    // Remove read-only attributes that Cognito doesn't allow to be set
    const attributesToSet = { ...userAttributes }
    delete attributesToSet.email_verified
    delete attributesToSet.phone_number_verified

    cognitoUser.completeNewPasswordChallenge(newPassword, attributesToSet, {
      onSuccess: (result) => {
        resolve({
          idToken: result.getIdToken().getJwtToken(),
          accessToken: result.getAccessToken().getJwtToken(),
          refreshToken: result.getRefreshToken().getToken(),
          expiresIn: result.getIdToken().getExpiration()
        })
      },
      onFailure: (err) => {
        reject(translateCognitoError(err))
      }
    })
  })
}

export function getCurrentUser() {
  return userPool.getCurrentUser()
}
