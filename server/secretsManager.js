import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager'

const client = new SecretsManagerClient({
  region: process.env.CLOUD_AWS_REGION || 'us-east-1'
})

const secretsCache = {}

export async function getSecret(secretName) {
  if (secretsCache[secretName]) {
    return secretsCache[secretName]
  }

  const command = new GetSecretValueCommand({ SecretId: secretName })
  const response = await client.send(command)

  const secret = JSON.parse(response.SecretString)
  secretsCache[secretName] = secret

  return secret
}
