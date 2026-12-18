#!/usr/bin/env node
import path from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'
import { pollPendingTasks } from '../server/pollUploadTasks.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
dotenv.config({ path: path.resolve(__dirname, '../.env.local') })
dotenv.config()

const HUBSPOT_TOKEN = process.env.HUBSPOT_ACCESS_TOKEN

if (!HUBSPOT_TOKEN) {
  console.error('Missing HUBSPOT_ACCESS_TOKEN')
  process.exit(1)
}

async function pollTask(task) {
  try {
    const response = await fetch(task.StatusUrl, {
      headers: {
        Authorization: `Bearer ${HUBSPOT_TOKEN}`
      }
    })

    const data = await response.json()
    if (!response.ok) {
      throw new Error(`Status fetch failed: ${JSON.stringify(data)}`)
    }

    if (data.state === 'COMPLETE') {
      const fileId = data.result?.fileId || data.result?.objectId || data.result?.id
      if (!fileId) {
        throw new Error('HubSpot import completed without a file ID')
      }

      const note = await createNoteWithAttachment({
        taskId: task.TaskId,
        fileId,
        fileName: task.FileName,
        dealId: task.DealId,
        email: task.Email
      })

      await markTaskCompleted(task.TaskId, fileId, note?.id)
      console.log(`Task ${task.TaskId} completed (note ${note?.id})`)
      return true
    }

    if (data.state === 'FAILED') {
      await markTaskFailed(task.TaskId, data.errorMessage || 'HubSpot import failed')
      console.warn(`Task ${task.TaskId} failed:`, data)
      return true
    }

    console.log(`Task ${task.TaskId} still ${data.state}`)
    return false
  } catch (error) {
    await markTaskFailed(task.TaskId, error.message)
    console.error(`Task ${task.TaskId} errored:`, error.message)
    return true
  }
}

async function main() {
  await pollPendingTasks()
}

main().catch((error) => {
  console.error('Polling failed:', error)
  process.exit(1)
})
