import { AuthenticationDetails, CognitoUser, CognitoUserPool } from 'amazon-cognito-identity-js'

// Provide minimal navigator shim required by amazon-cognito-identity-js in Node
if (typeof global.navigator === 'undefined') {
  global.navigator = { userAgent: 'node.js' }
}

let userPool = null

function getUserPool() {
  if (!userPool) {
    if (!process.env.COGNITO_USER_POOL_ID || !process.env.COGNITO_CLIENT_ID) {
      throw new Error('Both UserPoolId and ClientId are required.')
    }

    userPool = new CognitoUserPool({
      UserPoolId: process.env.COGNITO_USER_POOL_ID,
      ClientId: process.env.COGNITO_CLIENT_ID
    })
  }

  return userPool
}

/**
 * Authenticate user with SRP flow via amazon-cognito-identity-js
 * @param {string} email
 * @param {string} password
 * @returns {Promise<{ idToken: string, accessToken: string, refreshToken: string | null, expiresIn: number }>}
 */
export function authenticateUserWithSrp(email, password) {
  return new Promise((resolve, reject) => {
    const authDetails = new AuthenticationDetails({
      Username: email,
      Password: password
    })

    const user = new CognitoUser({
      Username: email,
      Pool: getUserPool()
    })

    user.authenticateUser(authDetails, {
      onSuccess: (result) => {
        const idToken = result.getIdToken()
        const accessToken = result.getAccessToken()
        const refreshToken = result.getRefreshToken()
        const nowSeconds = Math.floor(Date.now() / 1000)
        const expiresIn = accessToken.getExpiration() - nowSeconds

        resolve({
          idToken: idToken.getJwtToken(),
          accessToken: accessToken.getJwtToken(),
          refreshToken: refreshToken ? refreshToken.getToken() : null,
          expiresIn
        })
      },
      onFailure: (err) => reject(err),
      newPasswordRequired: () => {
        const error = new Error('Password change required')
        error.name = 'PasswordChangeRequired'
        reject(error)
      }
    })
  })
}
