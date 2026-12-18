import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import dotenv from 'dotenv'
import { submitLoanApplicationToHubspot } from './server/hubspotClient.js'
import { registerAuthRoutes } from './server/authService.js'
import { registerTaskRoutes } from './server/tasksService.js'
import { registerStagedFileMiddleware } from './server/fileStaging.js'

dotenv.config({ path: '.env.local' })

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'commercial-lending-dev-proxy',
      configureServer(server) {
        server.middlewares.use('/api/hubspot/submit', (req, res, next) => {
          if (req.method === 'OPTIONS') {
            res.statusCode = 204
            res.end()
            return
          }

          if (req.method !== 'POST') {
            res.statusCode = 405
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ success: false, message: 'Method not allowed' }))
            return
          }

          let body = ''
          req.on('data', (chunk) => {
            body += chunk
          })

          req.on('end', async () => {
            try {
              const payload = body ? JSON.parse(body) : {}
              const result = await submitLoanApplicationToHubspot(payload)
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: true, data: result }))
            } catch (error) {
              console.error('HubSpot submission failed:', error)
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: false, message: error.message || 'HubSpot submission failed' }))
            }
          })
        })

        registerStagedFileMiddleware(server)
        registerAuthRoutes(server)
        registerTaskRoutes(server)
      }
    }
  ],
  server: {
    allowedHosts: true
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
    extensions: ['.mjs', '.js', '.jsx', '.ts', '.tsx', '.json']
  },
  optimizeDeps: {
    esbuildOptions: {
      loader: {
        '.js': 'jsx',
      },
    },
  },
}) 
