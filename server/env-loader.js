/**
 * Environment variable loader
 * This file must be imported first to ensure .env.local is loaded
 * before any other modules that depend on environment variables
 */
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Load .env.local from project root
const envPath = path.resolve(__dirname, '../.env.local')
dotenv.config({ path: envPath })

// Log what was loaded (helpful for debugging)
console.log('Environment variables loaded from:', envPath)
console.log('Cognito User Pool ID:', process.env.COGNITO_USER_POOL_ID || 'NOT SET')
console.log('Cognito Client ID:', process.env.COGNITO_CLIENT_ID || 'NOT SET')
console.log('Cloud AWS Region:', process.env.CLOUD_AWS_REGION || process.env.AWS_REGION || 'NOT SET')
