import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  QueryCommand,
  UpdateCommand
} from '@aws-sdk/lib-dynamodb'

const client = new DynamoDBClient({ region: process.env.CLOUD_AWS_REGION || 'us-east-1' })
const docClient = DynamoDBDocumentClient.from(client)

const TABLE_NAME = process.env.DYNAMODB_TABLE || 'commercial-lending-analysis-results'
const STALE_LOCK_MS = 15 * 60 * 1000

export async function acquireProcessingLock(dealId, documentId, baseItem) {
  const now = Date.now()

  try {
    await docClient.send(new PutCommand({
      TableName: TABLE_NAME,
      Item: {
        dealId,
        documentId,
        ...baseItem,
        status: 'processing',
        processingStartedAt: now,
        updatedAt: now,
        ttl: Math.floor(Date.now() / 1000) + (90 * 24 * 60 * 60)
      },
      ConditionExpression: 'attribute_not_exists(dealId) AND attribute_not_exists(documentId)'
    }))

    return { ok: true, action: 'LOCK_ACQUIRED' }
  } catch (error) {
    if (error.name !== 'ConditionalCheckFailedException') {
      throw error
    }
  }

  return evaluateExistingLock(dealId, documentId, now)
}

export async function resumeProcessingLock(dealId, documentId, textractJobId) {
  const now = Date.now()
  const existing = await docClient.send(new GetCommand({
    TableName: TABLE_NAME,
    Key: { dealId, documentId }
  }))

  const item = existing?.Item

  if (!item) {
    return { ok: false, action: 'RETRY_ONCE' }
  }

  if (item.status === 'completed') {
    return { ok: false, action: 'ALREADY_COMPLETED' }
  }

  const startedAt = item.processingStartedAt || 0
  const isStale = (now - startedAt) > STALE_LOCK_MS

  if (isStale) {
    return takeOverStaleLock(dealId, documentId, startedAt, now)
  }

  if (item.status === 'processing' && item.textractJobId === textractJobId) {
    try {
      await docClient.send(new UpdateCommand({
        TableName: TABLE_NAME,
        Key: { dealId, documentId },
        UpdateExpression: 'SET processingStartedAt = :now, updatedAt = :now',
        ConditionExpression: '#status = :processing AND processingStartedAt = :old AND textractJobId = :jobId',
        ExpressionAttributeNames: { '#status': 'status' },
        ExpressionAttributeValues: {
          ':processing': 'processing',
          ':now': now,
          ':old': startedAt,
          ':jobId': textractJobId
        }
      }))

      return { ok: true, action: 'LOCK_RESUMED' }
    } catch (error) {
      if (error.name === 'ConditionalCheckFailedException') {
        return { ok: false, action: 'LOCK_CHANGED_DURING_CHECK' }
      }
      throw error
    }
  }

  return { ok: false, action: 'IN_PROGRESS_ELSEWHERE' }
}

async function evaluateExistingLock(dealId, documentId, now) {
  const existing = await docClient.send(new GetCommand({
    TableName: TABLE_NAME,
    Key: { dealId, documentId }
  }))

  const item = existing?.Item

  if (!item) {
    return { ok: false, action: 'RETRY_ONCE' }
  }

  if (item.status === 'completed') {
    return { ok: false, action: 'ALREADY_COMPLETED' }
  }

  const startedAt = item.processingStartedAt || 0
  const isStale = (now - startedAt) > STALE_LOCK_MS

  if (!isStale) {
    return { ok: false, action: 'IN_PROGRESS_ELSEWHERE' }
  }

  return takeOverStaleLock(dealId, documentId, startedAt, now)
}

async function takeOverStaleLock(dealId, documentId, startedAt, now) {
  try {
    await docClient.send(new UpdateCommand({
      TableName: TABLE_NAME,
      Key: { dealId, documentId },
      UpdateExpression: 'SET processingStartedAt = :now, updatedAt = :now, lastError = :le, lastErrorAt = :now',
      ConditionExpression: '#status = :processing AND processingStartedAt = :old',
      ExpressionAttributeNames: { '#status': 'status' },
      ExpressionAttributeValues: {
        ':processing': 'processing',
        ':now': now,
        ':old': startedAt,
        ':le': 'Stale lock takeover'
      }
    }))

    return { ok: true, action: 'LOCK_TAKEN_OVER' }
  } catch (error) {
    if (error.name === 'ConditionalCheckFailedException') {
      return { ok: false, action: 'LOCK_CHANGED_DURING_CHECK' }
    }
    throw error
  }
}

export async function markTextractInProgress(dealId, documentId, textractJobId, textractStartTime) {
  const now = Date.now()

  await docClient.send(new UpdateCommand({
    TableName: TABLE_NAME,
    Key: { dealId, documentId },
    UpdateExpression: 'SET textractJobId = :jobId, textractStartTime = :start, updatedAt = :now',
    ExpressionAttributeValues: {
      ':jobId': textractJobId,
      ':start': textractStartTime,
      ':now': now
    }
  }))
}

export async function markCompleted(dealId, documentId, analysis, docType) {
  const now = Date.now()

  await docClient.send(new UpdateCommand({
    TableName: TABLE_NAME,
    Key: { dealId, documentId },
    UpdateExpression: 'SET #status = :completed, analysis = :analysis, docType = :docType, analyzedAt = :now, updatedAt = :now REMOVE lastError, lastErrorAt',
    ExpressionAttributeNames: { '#status': 'status' },
    ExpressionAttributeValues: {
      ':completed': 'completed',
      ':analysis': analysis,
      ':docType': docType,
      ':now': now
    }
  }))

  console.log('Marked analysis completed', { dealId, documentId })
}

export async function markFailed(dealId, documentId, errorMessage) {
  const now = Date.now()

  await docClient.send(new UpdateCommand({
    TableName: TABLE_NAME,
    Key: { dealId, documentId },
    UpdateExpression: 'SET #status = :failed, lastError = :error, lastErrorAt = :now, updatedAt = :now ADD retryCount :one',
    ExpressionAttributeNames: { '#status': 'status' },
    ExpressionAttributeValues: {
      ':failed': 'failed',
      ':error': errorMessage,
      ':now': now,
      ':one': 1
    }
  }))

  console.log('Marked analysis failed', { dealId, documentId, errorMessage })
}

export async function updateAnalysisHubSpotRefs(dealId, documentId, hubspotRefs) {
  const now = Date.now()

  await docClient.send(new UpdateCommand({
    TableName: TABLE_NAME,
    Key: { dealId, documentId },
    UpdateExpression: 'SET hubspot = :hubspot, updatedAt = :now',
    ExpressionAttributeValues: {
      ':hubspot': hubspotRefs,
      ':now': now
    }
  }))

  console.log('Updated HubSpot refs in DynamoDB', { dealId, documentId })
}

export async function getAnalysesForDeal(dealId) {
  const command = new QueryCommand({
    TableName: TABLE_NAME,
    KeyConditionExpression: 'dealId = :dealId',
    ExpressionAttributeValues: {
      ':dealId': dealId
    }
  })

  const response = await docClient.send(command)
  return response.Items || []
}

export async function updateSummary(dealId, aggregatedAnalysis) {
  const command = new PutCommand({
    TableName: TABLE_NAME,
    Item: {
      dealId,
      documentId: 'SUMMARY',
      aggregatedAnalysis,
      lastUpdated: new Date().toISOString(),
      ttl: Math.floor(Date.now() / 1000) + (90 * 24 * 60 * 60)
    }
  })

  await docClient.send(command)
  console.log('Updated summary in DynamoDB', { dealId })
}
