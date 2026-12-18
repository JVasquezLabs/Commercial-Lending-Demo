import crypto from 'crypto'
import {
  CognitoIdentityProviderClient,
  AdminCreateUserCommand,
  AdminSetUserPasswordCommand,
  InitiateAuthCommand
} from '@aws-sdk/client-cognito-identity-provider'
import { findContactByEmail, submitLoanApplicationToHubspot } from './hubspotClient.js'

const AWS_REGION = process.env.CLOUD_AWS_REGION || process.env.AWS_REGION || 'us-east-1'
const USER_POOL_ID = process.env.COGNITO_USER_POOL_ID
const CLIENT_ID = process.env.COGNITO_CLIENT_ID

const cognitoClient = new CognitoIdentityProviderClient({
  region: AWS_REGION
})

const log = (...args) => console.log('[BorrowerOnboarding]', ...args)

function generateSecurePassword() {
  const base = crypto.randomBytes(24).toString('base64').replace(/[^a-zA-Z0-9]/g, '')
  return `Aa1!${base.slice(0, 12)}`
}

async function createCognitoUser({ email, firstName, lastName, phone, businessName }) {
  if (!USER_POOL_ID || !CLIENT_ID) {
    throw new Error('Cognito configuration missing')
  }

  const normalizedEmail = email.toLowerCase().trim()
  const password = generateSecurePassword()

  log(`creating Cognito user for ${normalizedEmail}`)

  try {
    await cognitoClient.send(
      new AdminCreateUserCommand({
        UserPoolId: USER_POOL_ID,
        Username: normalizedEmail,
        TemporaryPassword: password,
        MessageAction: 'SUPPRESS',
        UserAttributes: [
          { Name: 'email', Value: normalizedEmail },
          { Name: 'email_verified', Value: 'false' },
          { Name: 'given_name', Value: firstName || normalizedEmail.split('@')[0] },
          { Name: 'family_name', Value: lastName || 'Borrower' },
          { Name: 'phone_number', Value: phone ? `+1${phone.replace(/\D/g, '')}` : undefined },
          { Name: 'profile', Value: businessName || 'New Borrower' }
        ].filter(Boolean)
      })
    )
  } catch (error) {
    if (error.name !== 'UsernameExistsException') {
      throw error
    }
  }

  await cognitoClient.send(
    new AdminSetUserPasswordCommand({
      UserPoolId: USER_POOL_ID,
      Username: normalizedEmail,
      Password: password,
      Permanent: true
    })
  )

  log(`password set for ${normalizedEmail}, initiating auth`)

  const authResult = await cognitoClient.send(
    new InitiateAuthCommand({
      ClientId: CLIENT_ID,
      AuthFlow: 'USER_PASSWORD_AUTH',
      AuthParameters: {
        USERNAME: normalizedEmail,
        PASSWORD: password
      }
    })
  )

  const tokens = authResult.AuthenticationResult
  if (!tokens) {
    throw new Error('Unable to authenticate borrower account')
  }

  return {
    user: {
      email: normalizedEmail
    },
    tokens: {
      idToken: tokens.IdToken,
      accessToken: tokens.AccessToken,
      refreshToken: tokens.RefreshToken,
      expiresIn: tokens.ExpiresIn
    }
  }
}

export async function handleBorrowerApplication(formData) {
  const email = formData.email?.toLowerCase().trim()
  if (!email) {
    throw new Error('Email is required')
  }

  log(`processing application for ${email}`)

  // Always call submitLoanApplicationToHubspot which handles both new and existing contacts
  const hubspotResult = await submitLoanApplicationToHubspot(formData)
  log(
    `HubSpot records created for ${email}`,
    JSON.stringify({
      contactId: hubspotResult.contactId,
      companyId: hubspotResult.companyId,
      dealId: hubspotResult.dealId
    })
  )
  const cognitoResult = await createCognitoUser({
    email,
    firstName: formData.firstName,
    lastName: formData.lastName,
    phone: formData.phone,
    businessName: formData.businessName
  })
  log(`Cognito onboarding complete for ${email}`)

  return {
    contactExists: false,
    contactId: hubspotResult.contactId,
    companyId: hubspotResult.companyId,
    dealId: hubspotResult.dealId,
    tokens: cognitoResult.tokens,
    user: cognitoResult.user
  }
}
