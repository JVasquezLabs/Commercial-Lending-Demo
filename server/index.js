import express from 'express'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { createApp } from './app.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = createApp()
const PORT = process.env.PORT || 3001

// Serve static files from dist directories in production
if (process.env.NODE_ENV === 'production') {
  // Serve portal app at /portal and /apply routes
  app.use(['/portal', '/apply'], express.static(path.resolve(__dirname, '../dist/portal')))

  // Serve Next.js website static files
  app.use('/_next', express.static(path.resolve(__dirname, '../dist/website/_next')))
  app.use(express.static(path.resolve(__dirname, '../dist/website')))

  // Fallback for SPA routing
  app.get('*', (req, res) => {
    if (req.path.startsWith('/portal') || req.path.startsWith('/apply')) {
      res.sendFile(path.resolve(__dirname, '../dist/portal/index.html'))
    } else {
      // For Next.js, serve the appropriate HTML file
      const htmlPath = path.resolve(__dirname, '../dist/website', req.path === '/' ? 'index.html' : `${req.path}.html`)
      if (fs.existsSync(htmlPath)) {
        res.sendFile(htmlPath)
      } else {
        res.sendFile(path.resolve(__dirname, '../dist/website/index.html'))
      }
    }
  })
}

app.listen(PORT, () => {
  console.log(`🚀 Commercial Lending Demo API server running on http://localhost:${PORT}`)
  console.log(`   - Portal: http://localhost:${PORT}/portal`)
  console.log(`   - Apply: http://localhost:${PORT}/apply`)
  console.log(`   - Website: http://localhost:${PORT}`)
})
