const DEFAULT_DEV_PORTAL_URL = 'http://localhost:5174/'

function ensureTrailingSlash(url) {
  return url.endsWith('/') ? url : `${url}/`
}

export function getPortalBaseUrl() {
  if (import.meta.env.VITE_PORTAL_URL) {
    return ensureTrailingSlash(import.meta.env.VITE_PORTAL_URL)
  }
  return import.meta.env.PROD ? '/portal/' : DEFAULT_DEV_PORTAL_URL
}

export function buildPortalUrl(path = '') {
  const base = getPortalBaseUrl()
  const sanitizedPath = path ? path.replace(/^\/+/, '') : ''
  return sanitizedPath ? `${base}${sanitizedPath}` : base
}

export function redirectToPortal(path = '') {
  window.location.href = buildPortalUrl(path)
}

export const redirectToPortalApply = () => redirectToPortal('apply')
export const redirectToPortalDashboard = () => redirectToPortal('portal')
