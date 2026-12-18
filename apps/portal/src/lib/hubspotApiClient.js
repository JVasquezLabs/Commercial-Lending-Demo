import { getAccessToken, getStoredToken } from '@/services/auth'

const normalizeBase = (raw) => {
  if (!raw) return ''
  try {
    const url = new URL(raw)
    return url.origin
  } catch {
    return raw.endsWith('/') ? raw.slice(0, -1) : raw
  }
}

const HUBSPOT_API_BASE =
  normalizeBase(import.meta.env.VITE_HUBSPOT_API_BASE_URL) ||
  normalizeBase(import.meta.env.VITE_API_BASE_URL || '')

export function hubspotApiFetch(path, options = {}) {
  if (!path.startsWith('/')) {
    throw new Error(`HubSpot API paths must start with '/', received: ${path}`)
  }
  const url = HUBSPOT_API_BASE ? `${HUBSPOT_API_BASE}${path}` : path
  const headers = { ...options.headers }
  const token = getStoredToken() || getAccessToken()
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  return fetch(url, {
    ...options,
    headers
  })
}
