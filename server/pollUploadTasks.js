import fetch from 'node-fetch'
import { createNoteWithAttachment } from './hubspotClient.js'
import { listPendingTasks, markTaskCompleted, markTaskFailed } from './hubspotUploadTaskStore.js'

function requireHubspotToken() {
  const token = process.env.HUBSPOT_ACCESS_TOKEN
  if (!token) {
    throw new Error('HUBSPOT_ACCESS_TOKEN is not configured')
  }
  return token
}

function extractTaskId(task) {
  return task?.taskId || task?.TaskId || task?.id
}

function extractStatusUrl(task) {
  return task?.statusUrl || task?.StatusUrl
}

async function pollTask(task, token) {
  const taskId = extractTaskId(task)
  const statusUrl = extractStatusUrl(task)
  if (!taskId || !statusUrl) {
    console.warn('Skipping task without id or status url', task)
    await markTaskFailed(taskId || 'unknown', 'Missing taskId or statusUrl')
    return true
  }

  try {
    const response = await fetch(statusUrl, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    })

    const data = await response.json()
    if (!response.ok) {
      throw new Error(`Status fetch failed: ${JSON.stringify(data)}`)
    }

    const state = data.state?.toUpperCase()
    if (state === 'COMPLETE') {
      const fileId = data.result?.fileId || data.result?.objectId || data.result?.id
      if (!fileId) {
        throw new Error('HubSpot import completed without a file ID')
      }

      const note = await createNoteWithAttachment({
        taskId,
        fileId,
        fileName: task.fileName || task.FileName,
        dealId: task.dealId || task.DealId,
        email: task.email || task.Email
      })

      await markTaskCompleted(taskId, fileId, note?.id)
      console.log(`Task ${taskId} completed (note ${note?.id})`)
      return true
    }

    if (state === 'FAILED') {
      await markTaskFailed(taskId, data.errorMessage || 'HubSpot import failed')
      console.warn(`Task ${taskId} failed:`, data)
      return true
    }

    console.log(`Task ${taskId} still pending (${data.state})`)
    return false
  } catch (error) {
    await markTaskFailed(taskId, error.message)
    console.error(`Task ${taskId} errored:`, error.message)
    return true
  }
}

export async function pollPendingTasks() {
  const token = requireHubspotToken()
  const tasks = await listPendingTasks()
  if (!tasks.length) {
    console.log('No pending upload tasks to poll.')
    return { total: 0, processed: 0 }
  }

  let processed = 0
  for (const task of tasks) {
    const finished = await pollTask(task, token)
    if (finished) {
      processed += 1
    }
  }

  return {
    total: tasks.length,
    processed
  }
}

export async function handler(event) {
  console.log('HubSpot upload poller invoked', event?.detail || event)
  try {
    const result = await pollPendingTasks()
    return {
      statusCode: 200,
      body: JSON.stringify(result)
    }
  } catch (error) {
    console.error('Upload poller failed:', error)
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message })
    }
  }
}
