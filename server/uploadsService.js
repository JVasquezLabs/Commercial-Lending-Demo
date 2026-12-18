import { S3Client, PutObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3'
import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import rateLimit from 'express-rate-limit'
import { optionalCognitoAuth } from './cognitoAuth.js'
import { parseJsonBody, sendJson } from './utils.js'

const UPLOAD_BUCKET = process.env.UPLOADS_BUCKET || process.env.BORROWER_UPLOADS_BUCKET
const UPLOAD_PREFIX = process.env.UPLOADS_PREFIX || 'borrower-uploads'
const ANALYSIS_QUEUE_URL = process.env.DOCUMENT_ANALYSIS_QUEUE_URL || process.env.QUEUE_URL
const SIGNED_URL_TTL = Number(process.env.UPLOADS_SIGNED_TTL || 300)
// Keep in sync with apps/portal/src/services/tasks.js MAX_UPLOAD_BYTES (10MB limit).
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024
const presignLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many upload requests. Please try again later.' }
})

const s3 = new S3Client({
  region: process.env.CLOUD_AWS_REGION || process.env.AWS_REGION || 'us-east-1'
})
const sqs = new SQSClient({
  region: process.env.CLOUD_AWS_REGION || process.env.AWS_REGION || 'us-east-1'
})

function sanitizeFileName(name) {
  if (!name) return 'upload'
  const nameWithoutExt = name.replace(/\.[^.]+$/, '')
  const sanitized = nameWithoutExt
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/_{2,}/g, '_')
    .replace(/^_|_$/g, '')
  const maxLength = 50
  return sanitized.substring(0, maxLength) || 'upload'
}

function formatDateYYMMDD(date) {
  const d = new Date(date)
  const yy = String(d.getFullYear()).slice(-2)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yy}-${mm}-${dd}`
}

async function getNextIndex(prefix) {
  const response = await s3.send(new ListObjectsV2Command({
    Bucket: UPLOAD_BUCKET,
    Prefix: prefix
  }))
  const count = (response.Contents || []).length
  return String(count + 1).padStart(3, '0')
}

async function buildObjectKey({ userId, dealId, docType, fileName, uploadDate }) {
  const safeUser = userId || 'anonymous'
  const safeDeal = dealId || 'unknown'
  const safeDocType = docType || 'other'
  const safeName = sanitizeFileName(fileName)
  const ext = (fileName?.split('.').pop() || 'bin').toLowerCase()
  const dateStr = formatDateYYMMDD(uploadDate)
  const prefix = `${UPLOAD_PREFIX}/${safeUser}/${safeDeal}/${safeDocType}_${dateStr}_${safeName}_`
  const index = await getNextIndex(prefix)
  return `${prefix}${index}.${ext}`
}

export function registerUploadRoutes(server) {
  if (!UPLOAD_BUCKET) {
    console.warn('UPLOADS_BUCKET is not configured. Upload routes will reject requests.')
  }

  server.middlewares.use('/api/uploads/presign', presignLimiter, optionalCognitoAuth, async (req, res) => {
    if (req.method !== 'POST') {
      sendJson(res, 405, { success: false, message: 'Method not allowed' })
      return
    }

    if (!UPLOAD_BUCKET) {
      sendJson(res, 500, { success: false, message: 'Uploads bucket not configured.' })
      return
    }

    try {
      const payload = await parseJsonBody(req)
      const { fileName, contentType, size, dealId, taskId } = payload

      if (!fileName || !contentType) {
        sendJson(res, 400, { success: false, message: 'fileName and contentType required.' })
        return
      }
      const parsedSize = Number(size)
      if (!Number.isFinite(parsedSize) || parsedSize <= 0) {
        sendJson(res, 400, { success: false, message: 'size must be a positive number.' })
        return
      }
      if (parsedSize > MAX_UPLOAD_BYTES) {
        sendJson(res, 400, { success: false, message: 'File exceeds 10MB limit.' })
        return
      }

      const objectKey = await buildObjectKey({
        userId: req.user?.sub,
        dealId,
        docType: taskId,
        fileName,
        uploadDate: new Date()
      })
      const command = new PutObjectCommand({
        Bucket: UPLOAD_BUCKET,
        Key: objectKey,
        ContentType: contentType,
        ContentLength: parsedSize
      })

      const uploadUrl = await getSignedUrl(s3, command, { expiresIn: SIGNED_URL_TTL })
      sendJson(res, 200, {
        success: true,
        data: {
          uploadUrl,
          key: objectKey,
          bucket: UPLOAD_BUCKET,
          expiresIn: SIGNED_URL_TTL
        }
      })
    } catch (error) {
      console.error('Presign failed:', error)
      sendJson(res, 500, { success: false, message: error.message || 'Unable to create upload URL' })
    }
  })

  server.middlewares.use('/api/uploads/complete', optionalCognitoAuth, async (req, res) => {
    if (req.method !== 'POST') {
      sendJson(res, 405, { success: false, message: 'Method not allowed' })
      return
    }

    if (!UPLOAD_BUCKET) {
      sendJson(res, 500, { success: false, message: 'Uploads bucket not configured.' })
      return
    }

    if (!ANALYSIS_QUEUE_URL) {
      sendJson(res, 500, { success: false, message: 'Document analysis queue not configured.' })
      return
    }

    try {
      const payload = await parseJsonBody(req)
      const { key, dealId, fileName, fileType, size, taskId } = payload

      if (!key || !dealId || !fileName || !fileType || !taskId) {
        sendJson(res, 400, { success: false, message: 'Missing key, dealId, fileName, fileType, or taskId.' })
        return
      }

      const message = {
        bucket: UPLOAD_BUCKET,
        key,
        fileName,
        originalFileName: fileName,
        contentType: fileType,
        size,
        dealId,
        taskId,
        userId: req.user?.sub,
        uploadedAt: new Date().toISOString()
      }

      const command = new SendMessageCommand({
        QueueUrl: ANALYSIS_QUEUE_URL,
        MessageBody: JSON.stringify(message)
      })

      const result = await sqs.send(command)

      sendJson(res, 202, {
        success: true,
        data: {
          queued: true,
          messageId: result.MessageId
        }
      })
    } catch (error) {
      console.error('Upload completion failed:', error)
      sendJson(res, 500, { success: false, message: error.message || 'Unable to finalize upload' })
    }
  })
}
