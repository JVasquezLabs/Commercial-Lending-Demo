import crypto from 'crypto'
import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs'
import { S3Client, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3'
import { extractText } from './textExtraction.js'
import { classifyAndAnalyze } from './analysisPrompts.js'
import {
  acquireProcessingLock,
  resumeProcessingLock,
  markTextractInProgress,
  markCompleted,
  markFailed,
  updateAnalysisHubSpotRefs,
  getAnalysesForDeal,
  updateSummary
} from './dynamoAnalysis.js'
import { uploadFileAndCreateNote, updateDealProperties, fetchDealForUnderwriting } from './hubspotAnalysis.js'
import { requestPreapprovalAmount } from './underwriterService.js'

const s3 = new S3Client({ region: process.env.CLOUD_AWS_REGION || 'us-east-1' })
const sqs = new SQSClient({ region: process.env.CLOUD_AWS_REGION || 'us-east-1' })
const QUEUE_URL = process.env.QUEUE_URL || process.env.DOCUMENT_ANALYSIS_QUEUE_URL
const TEXTRACT_HARD_DEADLINE_MS = 5 * 60 * 1000

export async function handler(event) {
  console.log('Analysis Lambda invoked', { recordCount: event.Records.length })

  for (const record of event.Records) {
    const message = JSON.parse(record.body)

    try {
      await analyzeDocument(message)
    } catch (error) {
      console.error('Document analysis failed', { error: error.message })
      throw error
    }
  }

  return { statusCode: 200 }
}

function generateIdempotentDocumentId(s3Key, dealId) {
  const hash = crypto
    .createHash('sha256')
    .update(`${dealId}:${s3Key}`)
    .digest('hex')
    .substring(0, 16)

  return `doc_${hash}`
}

async function analyzeDocument(message) {
  const { bucket, key, dealId, taskId, userId, fileName, originalFileName, contentType } = message

  const documentId = generateIdempotentDocumentId(key, dealId)
  let noteCreated = false

  const lockResult = message._textractJobId
    ? await resumeProcessingLock(dealId, documentId, message._textractJobId)
    : await acquireProcessingLock(dealId, documentId, {
        fileName: originalFileName || fileName,
        s3Key: key,
        s3Bucket: bucket,
        docType: taskId,
        userId,
        uploadedAt: message.uploadedAt || new Date().toISOString()
      })

  if (!lockResult.ok) {
    console.log('Lock acquisition failed', {
      action: lockResult.action,
      documentId
    })
    return { documentId, skipped: lockResult.action }
  }

  console.log('Processing lock acquired', { documentId, action: lockResult.action })

  const startTime = Date.now()

  try {
    const fileBuffer = await downloadFile(bucket, key)

    const extraction = await extractText(
      fileBuffer,
      contentType,
      bucket,
      key,
      startTime,
      TEXTRACT_HARD_DEADLINE_MS,
      message._textractJobId || null,
      message._textractStartTime || null
    )

    if (extraction.requiresRequeue) {
      await markTextractInProgress(dealId, documentId, extraction.textractJobId, extraction.textractStartTime)

      console.log('Textract still running, requeueing message', {
        documentId,
        textractJobId: extraction.textractJobId,
        elapsed: Date.now() - startTime
      })

      await requeueMessage({
        ...message,
        _textractJobId: extraction.textractJobId,
        _textractStartTime: extraction.textractStartTime,
        _retryCount: (message._retryCount || 0) + 1
      })

      return { documentId, requeued: true }
    }

    console.log('Text extracted', {
      method: extraction.method,
      pages: extraction.pages,
      textLength: extraction.text.length
    })

    const analysis = await classifyAndAnalyze(extraction.text, taskId, fileName)

    const isImageUpload = contentType?.startsWith('image/')
    if (analysis.classification?.docType === 'other' && taskId === 'additional-documents' && isImageUpload) {
      analysis.classification.docType = 'invalid_document'
      analysis.classification.confidence = 0
      analysis.summary = `${fileName || 'This document'} is not a valid document type. Upload a bank statement, ID, or other required document.`
      analysis.extractedData = {}
      analysis.metrics = {}
      analysis.redFlags = []
      analysis.confidence = 0
    }

    // Log the raw analysis output for debugging
    console.log('Raw AI Analysis Output', JSON.stringify(analysis, null, 2))

    const classificationConfidence = analysis.classification?.confidence ?? 0
    const canonicalDocType = classificationConfidence > 0.5 && analysis.classification?.docType
      ? analysis.classification.docType
      : taskId

    const analysisRecord = {
      method: extraction.method,
      pages: extraction.pages,
      detectedDocType: analysis.classification.docType,
      classificationConfidence: analysis.classification.confidence,
      extractedData: analysis.extractedData,
      metrics: analysis.metrics,
      redFlags: analysis.redFlags,
      confidence: analysis.confidence,
      summary: analysis.summary,
      usage: analysis.usage,
      classification: analysis.classification
    }

    await markCompleted(dealId, documentId, analysisRecord, canonicalDocType)

    const hubspotRefs = await uploadFileAndCreateNote({
      dealId,
      documentId,
      fileName,
      contentType,
      s3Bucket: bucket,
      s3Key: key,
      analysis
    })

    noteCreated = true

    await updateAnalysisHubSpotRefs(dealId, documentId, hubspotRefs)

    const allDocs = await getAnalysesForDeal(dealId)
    const summary = calculateSummary(allDocs)

    try {
      const dealDetails = await fetchDealForUnderwriting(dealId)
      const preapprovalAmount = await requestPreapprovalAmount({
        dealId,
        verifiedRev: summary.verifiedRev,
        statedRev: dealDetails?.statedRev,
        timeInBusinessMonths: dealDetails?.timeInBusinessMonths,
        requestedAmount: dealDetails?.amount
      })
      if (preapprovalAmount != null) {
        summary.preapprovalAmount = preapprovalAmount
      }
    } catch (error) {
      console.error('Underwriter call failed', { dealId, error: error.message })
    }

    await updateSummary(dealId, summary)
    await updateDealProperties(dealId, summary)

    console.log('Deleting file from S3', { key })
    await deleteFile(bucket, key)

    const duration = Date.now() - startTime
    console.log('Analysis complete', { documentId, duration })

    return { documentId, duration }
  } catch (error) {
    console.error('Analysis failed', { documentId, error })

    await markFailed(dealId, documentId, error.message)
      .catch(err => console.error('Failed to store error state', { err }))

    if (!noteCreated) {
      try {
        const fallbackAnalysis = buildFailureAnalysis(
          taskId,
          error.message,
          originalFileName || fileName || 'this document',
          contentType
        )
        const hubspotRefs = await uploadFileAndCreateNote({
          dealId,
          documentId,
          fileName: originalFileName || fileName || 'upload',
          contentType,
          s3Bucket: bucket,
          s3Key: key,
          analysis: fallbackAnalysis
        })

        await updateAnalysisHubSpotRefs(dealId, documentId, hubspotRefs)
        console.log('Fallback note created in HubSpot', { documentId, dealId })

        console.log('Deleting file from S3 after fallback note', { key })
        await deleteFile(bucket, key)
      } catch (fallbackError) {
        console.error('Fallback HubSpot upload failed', { documentId, error: fallbackError.message })
      }
    }

    return { documentId, failed: true }
  }
}

function buildFailureAnalysis(taskId, errorMessage, fileName, contentType) {
  const safeTask = taskId || 'other'
  const isImageUpload = contentType?.startsWith('image/')
  const docType = isImageUpload ? 'invalid_document' : safeTask
  const summary = isImageUpload
    ? `${fileName} is not a valid document type. Upload a bank statement, ID, or other required document.`
    : `Upload received, but automated analysis failed: ${errorMessage}`
  return {
    classification: {
      docType,
      confidence: 0
    },
    extractedData: {},
    metrics: {},
    redFlags: [],
    confidence: 0,
    summary
  }
}

async function requeueMessage(message) {
  if (!QUEUE_URL) {
    throw new Error('QUEUE_URL is not configured')
  }

  const command = new SendMessageCommand({
    QueueUrl: QUEUE_URL,
    MessageBody: JSON.stringify(message),
    DelaySeconds: 10
  })

  await sqs.send(command)
  console.log('Message requeued', { retryCount: message._retryCount })
}

async function downloadFile(bucket, key) {
  const command = new GetObjectCommand({ Bucket: bucket, Key: key })
  const response = await s3.send(command)
  const chunks = []
  for await (const chunk of response.Body) {
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

async function deleteFile(bucket, key) {
  const command = new DeleteObjectCommand({ Bucket: bucket, Key: key })
  await s3.send(command)
}

function calculateSummary(documents) {
  const docs = documents.filter(d => d.documentId !== 'SUMMARY')

  const byType = {}
  docs.forEach(doc => {
    const type = doc.docType || doc.analysis?.detectedDocType
    if (!type) return
    if (!byType[type]) byType[type] = []
    byType[type].push(doc)
  })

  const bankStatements = byType.bank_statement || []

  let aggregatedAnalysis = {
    totalDocuments: docs.length,
    documentTypes: Object.keys(byType).reduce((acc, type) => {
      acc[type] = byType[type].length
      return acc
    }, {}),
    lastUpdated: new Date().toISOString()
  }

  if (bankStatements.length > 0) {
    const incomes = bankStatements
      .map(d => d.analysis?.metrics?.avgMonthlyIncome)
      .filter(v => v != null)
    const verifiedRev = calculateVerifiedRevenue(bankStatements)

    const riskScores = bankStatements
      .map(d => d.analysis?.metrics?.riskScore)
      .filter(v => v != null)

    const allRedFlags = bankStatements.flatMap(d => ({
      docId: d.documentId,
      flags: d.analysis?.redFlags || []
    }))

    aggregatedAnalysis = {
      ...aggregatedAnalysis,
      avgMonthlyIncome: incomes.length > 0 ? Math.round(incomes.reduce((a, b) => a + b, 0) / incomes.length) : null,
      verifiedRev,
      overallRiskScore: riskScores.length > 0 ? Math.round(riskScores.reduce((a, b) => a + b, 0) / riskScores.length) : null,
      allRedFlags: allRedFlags.filter(r => r.flags.length > 0),
      trend: calculateTrend(bankStatements)
    }
  }

  return aggregatedAnalysis
}

function calculateVerifiedRevenue(bankStatements) {
  const sorted = [...bankStatements].sort((a, b) => getStatementSortDate(b) - getStatementSortDate(a))
  const values = []
  for (const statement of sorted) {
    const value = statement.analysis?.metrics?.avgMonthlyIncome
    if (value != null) {
      values.push(value)
    }
    if (values.length === 3) break
  }

  if (values.length === 0) return null
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length)
}

function getStatementSortDate(statement) {
  const period = statement.analysis?.extractedData?.statementPeriod
  if (period && typeof period === 'string') {
    const endDate = period.includes(' to ') ? period.split(' to ')[1].trim() : period.trim()
    const parsed = Date.parse(endDate)
    if (!Number.isNaN(parsed)) {
      return new Date(parsed)
    }
  }
  const uploaded = Date.parse(statement.uploadedAt)
  return Number.isNaN(uploaded) ? new Date(0) : new Date(uploaded)
}


function calculateTrend(bankStatements) {
  if (bankStatements.length < 2) return 'insufficient_data'

  const sorted = [...bankStatements].sort((a, b) => {
    const periodA = a.analysis?.extractedData?.statementPeriod
    const periodB = b.analysis?.extractedData?.statementPeriod

    if (typeof periodA === 'string' && typeof periodB === 'string') {
      const endDateA = periodA.includes(' to ') ? periodA.split(' to ')[1] : periodA
      const endDateB = periodB.includes(' to ') ? periodB.split(' to ')[1] : periodB
      return new Date(endDateA) - new Date(endDateB)
    }

    return new Date(a.uploadedAt) - new Date(b.uploadedAt)
  })

  const first = sorted[0].analysis?.metrics?.avgMonthlyIncome
  const last = sorted[sorted.length - 1].analysis?.metrics?.avgMonthlyIncome

  if (!first || !last) return 'insufficient_data'

  const change = (last - first) / first

  if (change > 0.1) return 'improving'
  if (change < -0.1) return 'declining'
  return 'stable'
}
