import path from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const envPath = path.resolve(__dirname, '../.env.local')
dotenv.config({ path: envPath })

dotenv.config()

const apiBase = process.env.VITE_API_BASE_URL || process.env.API_BASE_URL || 'http://localhost:3001'
const email = process.env.BORROWER_TEST_EMAIL || process.env.AUTH_USERNAME
const password = process.env.BORROWER_TEST_PASSWORD

if (!email || !password) {
  console.error('Missing BORROWER_TEST_EMAIL or BORROWER_TEST_PASSWORD environment variables.')
  process.exit(1)
}

const buildUrl = (base, pathName) => {
  if (!base.endsWith('/') && !pathName.startsWith('/')) {
    return `${base}/${pathName}`
  }
  if (base.endsWith('/') && pathName.startsWith('/')) {
    return `${base}${pathName.slice(1)}`
  }
  return `${base}${pathName}`
}

const loginUrl = buildUrl(apiBase, '/api/auth/login')

async function main() {
  console.log(`Attempting login via ${loginUrl}`)
  const response = await fetch(loginUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  })

  const text = await response.text()
  let data
  try {
    data = JSON.parse(text)
  } catch {
    data = text
  }

  if (!response.ok || !data?.success) {
    console.error('Login failed', { status: response.status, body: data })
    process.exit(1)
  }

  console.log('Login succeeded for', data.user?.email || email)
}

main().catch((error) => {
  console.error('Test errored', error)
  process.exit(1)
})
