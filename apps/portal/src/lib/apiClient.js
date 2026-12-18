import { getAccessToken } from '@/services/auth'

const parseBaseOrigin = (raw) => {
  if (!raw) return ''
  try {
    const url = new URL(raw)
    return url.origin
  } catch (error) {
    return raw.endsWith('/') ? raw.slice(0, -1) : raw
  }
}

const API_BASE = parseBaseOrigin(import.meta.env.VITE_API_BASE_URL || '')

export function buildApiUrl(path) {
  if (!path.startsWith('/')) {
    throw new Error(`API paths must start with '/', received: ${path}`)
  }
  // If no API_BASE is set, return relative path for dev server proxy
  if (!API_BASE) {
    return path
  }
  return `${API_BASE}${path}`
}

/**
 * Fetch wrapper that automatically includes JWT token for authenticated requests
 * @param {string} path - API path (e.g., '/api/users')
 * @param {RequestInit} options - Fetch options
 * @returns {Promise<Response>}
 */
export function apiFetch(path, options = {}) {
  const url = API_BASE ? buildApiUrl(path) : path

  // Get access token for authenticated requests
  const token = getAccessToken()

  // Merge headers, adding Authorization if token exists
  const headers = {
    ...options.headers
  }

  // Only set Authorization header if not already provided by caller
  if (!headers.Authorization && token) {
    headers.Authorization = `Bearer ${token}`
  }

  return fetch(url, {
    ...options,
    headers
  })
}
