import { S3Client, PutObjectCommand, ListObjectsV2Command, GetObjectCommand } from '@aws-sdk/client-s3'
import { streamToString } from './utils.js'

function getBucket() {
  return process.env.UPLOADS_BUCKET || process.env.BORROWER_UPLOADS_BUCKET
}

function getTaskPrefix() {
  return process.env.UPLOAD_TASK_PREFIX || 'hubspot-upload-tasks'
}

let s3
function getS3Client() {
  if (!s3) {
    s3 = new S3Client({
      region: process.env.CLOUD_AWS_REGION || process.env.AWS_REGION || 'us-east-1'
    })
  }
  return s3
}

const taskKey = (taskId) => `${getTaskPrefix()}/${taskId}.json`

export async function storeUploadTask(task) {
  const bucket = getBucket()
  if (!bucket) {
    console.warn('UPLOADS_BUCKET is not configured. Upload-task tracking disabled.')
    return
  }

  await getS3Client().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: taskKey(task.taskId),
      Body: JSON.stringify({
        taskId: task.taskId,
        statusUrl: task.statusUrl,
        dealId: task.dealId,
        fileName: task.fileName,
        fileType: task.fileType,
        email: task.email,
        status: 'PENDING',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }),
      ContentType: 'application/json'
    })
  )
}

export async function listPendingTasks() {
  const bucket = getBucket()
  if (!bucket) {
    console.warn('UPLOADS_BUCKET is not configured. Upload-task tracking disabled.')
    return []
  }

  const response = await getS3Client().send(
    new ListObjectsV2Command({
      Bucket: bucket,
      Prefix: getTaskPrefix() + '/'
    })
  )

  const tasks = []
  for (const item of response.Contents || []) {
    const obj = await getS3Client().send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: item.Key
      })
    )
    const body = await streamToString(obj.Body)
    const record = JSON.parse(body || '{}')
    if (record.status === 'PENDING') {
      tasks.push(record)
    }
  }

  return tasks
}

export async function updateTask(taskId, updates) {
  const bucket = getBucket()
  if (!bucket) return
  const key = taskKey(taskId)
  const obj = await getS3Client().send(
    new GetObjectCommand({
      Bucket: bucket,
      Key: key
    })
  )
  const body = await streamToString(obj.Body)
  const record = JSON.parse(body || '{}')
  const merged = {
    ...record,
    ...updates,
    updatedAt: new Date().toISOString()
  }
  await getS3Client().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: JSON.stringify(merged),
      ContentType: 'application/json'
    })
  )
}

export async function markTaskCompleted(taskId, fileId, noteId) {
  if (!taskId) {
    console.warn('markTaskCompleted called without a taskId')
    return
  }
  await updateTask(taskId, {
    status: 'COMPLETED',
    fileId,
    noteId
  })
}

export async function markTaskFailed(taskId, errorMessage) {
  if (!taskId) {
    console.warn('markTaskFailed called without a taskId')
    return
  }
  await updateTask(taskId, {
    status: 'FAILED',
    errorMessage
  })
}
