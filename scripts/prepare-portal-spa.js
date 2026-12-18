import fs from 'fs'
import path from 'path'

const projectRoot = process.cwd()
const portalDir = path.join(projectRoot, 'dist', 'portal')
const indexPath = path.join(portalDir, 'index.html')
const spaRoutes = ['apply', 'portal']

if (!fs.existsSync(indexPath)) {
  console.warn('[portal-spa] Skipping route preparation; index.html not found at', indexPath)
  process.exit(0)
}

spaRoutes.forEach((route) => {
  const routeDir = path.join(portalDir, route)
  fs.mkdirSync(routeDir, { recursive: true })
  fs.copyFileSync(indexPath, path.join(routeDir, 'index.html'))
})

console.log('[portal-spa] Added SPA fallbacks for routes:', spaRoutes.map((r) => `/portal/${r}`).join(', '))
