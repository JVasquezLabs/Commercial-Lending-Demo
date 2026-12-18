import './env-loader.js'

import express from 'express'
import rateLimit from 'express-rate-limit'
import fetch from 'node-fetch'
import { z } from 'zod'
import { registerAuthRoutes } from './authService.js'
import { registerTaskRoutes } from './tasksService.js'
import { parseJsonBody, sendJson } from './utils.js'
import { registerStagedFileMiddleware } from './fileStaging.js'
import { registerUploadRoutes } from './uploadsService.js'
import { handleBorrowerApplication } from './borrowerOnboarding.js'
import { testAssociateDeal } from './hubspotClient.js'

export function createApp() {
  const app = express()
  const middlewareHost = { middlewares: app }

  app.set('trust proxy', 1)
  app.use(express.json({ limit: '10mb' }))
  app.use(express.urlencoded({ extended: true }))

  const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests. Please try again later.' }
  })

  const submitLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many submissions. Please try again later.' }
  })

  const borrowerApplicationSchema = z.object({
    businessName: z.string().trim().min(1, 'Business name is required.').max(100, 'Business name is too long.'),
    yearsInBusiness: z.string().trim().refine((value) => {
      const num = Number(value);
      return Number.isFinite(num) && num >= 0 && num <= 100;
    }, { message: 'Years in business must be between 0 and 100.' }),
    entityType: z.string().trim().min(1, 'Entity type is required.').max(40, 'Entity type is too long.'),
    firstName: z.string().trim().min(1, 'First name is required.').max(50, 'First name is too long.'),
    lastName: z.string().trim().min(1, 'Last name is required.').max(50, 'Last name is too long.'),
    email: z.string().trim().email('Email is invalid.').max(254, 'Email is too long.'),
    phone: z.string().trim().min(7, 'Phone is invalid.').max(20, 'Phone is too long.')
      .regex(/^[0-9+()\-\s]+$/, 'Phone is invalid.'),
    industry: z.string().trim().min(1, 'Industry is required.').max(80, 'Industry is too long.'),
    avgMonthlyRevenue: z.string().trim().refine((value) => {
      const num = Number(value);
      return Number.isFinite(num) && num > 0 && num <= 1000000000;
    }, { message: 'Average monthly revenue must be a positive number.' })
  })

  const runningInLambda = Boolean(process.env.LAMBDA_TASK_ROOT)
  const shouldHandleCors = !runningInLambda
  if (shouldHandleCors) {
    app.use((req, res, next) => {
      const origin = req.headers.origin
      const isAllowedOrigin = origin && (
        origin === 'https://example.com' ||
        origin.endsWith('.example.com') ||
        origin === 'http://localhost:3000' ||
        origin === 'http://localhost:5173'
      )
      if (isAllowedOrigin || !origin) {
        res.setHeader('Access-Control-Allow-Origin', origin || '*')
      }
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
      if (req.method === 'OPTIONS') {
        res.sendStatus(204)
        return
      }
      next()
    })
  }

  app.use(globalLimiter)

  app.use('/api/hubspot/submit', submitLimiter, async (req, res, next) => {
    if (req.method !== 'POST') {
      sendJson(res, 405, { success: false, message: 'Method not allowed' })
      return
    }

    try {
      const { captchaToken, ...payload } = await parseJsonBody(req)
      const captchaSecret = process.env.TURNSTILE_SECRET_KEY

      if (!captchaSecret) {
        sendJson(res, 500, { success: false, message: 'Captcha verification unavailable.' })
        return
      }

      const validation = borrowerApplicationSchema.safeParse(payload)
      if (!validation.success) {
        const message = validation.error.errors?.[0]?.message || 'Invalid submission.'
        sendJson(res, 400, { success: false, message })
        return
      }

      if (!captchaToken) {
        sendJson(res, 400, { success: false, message: 'Captcha verification required.' })
        return
      }

      const verifyResponse = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          secret: captchaSecret,
          response: captchaToken,
          remoteip: req.ip
        })
      })
      const verifyData = await verifyResponse.json()
      if (!verifyResponse.ok || !verifyData?.success) {
        sendJson(res, 400, { success: false, message: 'Captcha verification failed.' })
        return
      }

      const result = await handleBorrowerApplication(validation.data)
      sendJson(res, 200, { success: true, data: result })
    } catch (error) {
      next(error)
    }
  })

  // Test endpoint for debugging deal associations
  app.use('/api/test/associate-deal', async (req, res, next) => {
    if (req.method !== 'POST') {
      sendJson(res, 405, { success: false, message: 'Method not allowed' })
      return
    }

    try {
      const payload = await parseJsonBody(req)
      const { dealId, contactId, companyId } = payload

      if (!dealId || !contactId) {
        sendJson(res, 400, { success: false, message: 'dealId and contactId required' })
        return
      }

      const result = await testAssociateDeal(dealId, contactId, companyId)
      sendJson(res, 200, { success: true, data: result })
    } catch (error) {
      next(error)
    }
  })

  registerStagedFileMiddleware(middlewareHost)
  registerAuthRoutes(middlewareHost)
  registerTaskRoutes(middlewareHost)
  registerUploadRoutes(middlewareHost)

  return app
}

export default createApp
