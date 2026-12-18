import pdfParse from 'pdf-parse'
import {
  TextractClient,
  StartDocumentTextDetectionCommand,
  GetDocumentTextDetectionCommand
} from '@aws-sdk/client-textract'

const textractClient = new TextractClient({
  region: process.env.CLOUD_AWS_REGION || 'us-east-1'
})

const MAX_PDF_PARSE_PAGES = 50

export async function extractText(
  buffer,
  contentType,
  s3Bucket,
  s3Key,
  startTime,
  hardDeadlineMs,
  existingJobId = null,
  existingJobStartTime = null
) {
  if (contentType === 'application/pdf') {
    const pdfResult = await tryPdfParse(buffer)

    if (pdfResult && !pdfResult.truncated && pdfResult.text.length > 100) {
      return pdfResult
    }

    if (pdfResult?.truncated) {
      console.log('pdf-parse truncated, forcing Textract', { pages: pdfResult.pages })
    } else {
      console.log('pdf-parse extracted little text, using Textract async')
    }

    return extractWithTextractAsync(
      s3Bucket,
      s3Key,
      startTime,
      hardDeadlineMs,
      existingJobId,
      existingJobStartTime
    )
  }

  if (contentType?.startsWith('image/')) {
    return extractWithTextractAsync(
      s3Bucket,
      s3Key,
      startTime,
      hardDeadlineMs,
      existingJobId,
      existingJobStartTime
    )
  }

  throw new Error(`Unsupported file type: ${contentType}`)
}

async function tryPdfParse(buffer) {
  try {
    const data = await pdfParse(buffer, { max: MAX_PDF_PARSE_PAGES })

    const truncated = data.numpages > MAX_PDF_PARSE_PAGES
    const avgCharsPerPage = data.text.length / data.numpages
    const suspiciouslyShort = avgCharsPerPage < 50 && data.numpages > 2

    return {
      text: data.text,
      pages: data.numpages,
      method: 'pdf-parse',
      truncated: truncated || suspiciouslyShort
    }
  } catch (error) {
    console.warn('pdf-parse failed', { error: error.message })
    return null
  }
}

async function extractWithTextractAsync(
  s3Bucket,
  s3Key,
  startTime,
  hardDeadlineMs,
  existingJobId = null,
  existingJobStartTime = null
) {
  let jobId = existingJobId
  let textractStartTime = existingJobStartTime || startTime

  if (!jobId) {
    console.log('Starting new Textract job')

    const startCommand = new StartDocumentTextDetectionCommand({
      DocumentLocation: {
        S3Object: {
          Bucket: s3Bucket,
          Name: s3Key
        }
      }
    })

    const startResponse = await textractClient.send(startCommand)
    jobId = startResponse.JobId
    textractStartTime = Date.now()

    console.log('Textract job started', { jobId })
  } else {
    console.log('Resuming Textract job', { jobId })
  }

  let jobStatus = 'IN_PROGRESS'
  let attempts = 0
  let sleepMs = 2000

  while (jobStatus === 'IN_PROGRESS') {
    const elapsed = Date.now() - startTime
    if (elapsed > hardDeadlineMs) {
      console.log('Hit hard deadline, requeueing', {
        elapsed,
        hardDeadlineMs,
        jobId
      })

      return {
        requiresRequeue: true,
        textractJobId: jobId,
        textractStartTime
      }
    }

    await sleep(sleepMs)

    if (attempts % 10 === 0) {
      console.log(`Textract still processing... (attempt ${attempts}, elapsed: ${elapsed}ms)`)
    }

    const getCommand = new GetDocumentTextDetectionCommand({ JobId: jobId })
    const getResponse = await textractClient.send(getCommand)

    jobStatus = getResponse.JobStatus

    if (jobStatus === 'SUCCEEDED') {
      let allBlocks = getResponse.Blocks || []
      let nextToken = getResponse.NextToken

      while (nextToken) {
        const nextCommand = new GetDocumentTextDetectionCommand({
          JobId: jobId,
          NextToken: nextToken
        })
        const nextResponse = await textractClient.send(nextCommand)
        allBlocks = allBlocks.concat(nextResponse.Blocks || [])
        nextToken = nextResponse.NextToken
      }

      const lines = allBlocks
        .filter(block => block.BlockType === 'LINE')
        .sort((a, b) => {
          const pageDiff = (a.Page || 1) - (b.Page || 1)
          if (pageDiff !== 0) return pageDiff

          const yDiff = a.Geometry.BoundingBox.Top - b.Geometry.BoundingBox.Top
          if (Math.abs(yDiff) > 0.01) return yDiff

          return a.Geometry.BoundingBox.Left - b.Geometry.BoundingBox.Left
        })
        .map(block => block.Text)

      const text = lines.join('\n')
      const pageBlocks = allBlocks.filter(block => block.BlockType === 'PAGE')
      const pageCount = pageBlocks.length

      const confidences = allBlocks
        .filter(block => block.Confidence != null)
        .map(block => block.Confidence)
      const avgConfidence = confidences.length > 0
        ? confidences.reduce((a, b) => a + b, 0) / confidences.length
        : 0

      return {
        text,
        pages: pageCount,
        method: 'textract-async',
        confidence: avgConfidence
      }
    }

    if (jobStatus === 'FAILED') {
      throw new Error('Textract job failed')
    }

    attempts += 1
    sleepMs = Math.min(sleepMs * 1.5, 10000)
  }

  throw new Error(`Textract job ended in unexpected status: ${jobStatus}`)
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}
