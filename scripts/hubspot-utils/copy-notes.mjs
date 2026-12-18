#!/usr/bin/env node
import path from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
dotenv.config({ path: path.resolve(__dirname, '../../.env.local') })

const token = process.env.HUBSPOT_ACCESS_TOKEN
const baseUrl = 'https://api.hubapi.com'

async function hubspotRequest(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    ...options
  })
  if (!response.ok) {
    const text = await response.text()
    throw new Error(`HubSpot API error (${response.status}): ${text}`)
  }
  return response.json()
}

const sourceDealIds = process.argv.slice(2, -1)
const targetDealId = process.argv[process.argv.length - 1]

if (!sourceDealIds.length || !targetDealId) {
  console.error('Usage: node copy-notes.mjs <sourceDealId1> <sourceDealId2> ... <targetDealId>')
  process.exit(1)
}

console.log(`\n📋 Copying notes from ${sourceDealIds.length} deal(s) to Deal ${targetDealId}\n`)

const allNotes = []

// Fetch notes from source deals
for (const sourceDealId of sourceDealIds) {
  try {
    console.log(`Fetching notes from Deal ${sourceDealId}...`)
    const result = await hubspotRequest(`/crm/v3/objects/deals/${sourceDealId}/associations/notes`)
    const notes = result.results || []
    console.log(`  Found ${notes.length} note(s)`)
    
    for (const note of notes) {
      const noteDetails = await hubspotRequest(`/crm/v3/objects/notes/${note.id}`)
      allNotes.push({
        id: note.id,
        properties: noteDetails.properties,
        sourceDeal: sourceDealId
      })
    }
  } catch (error) {
    console.error(`  ✗ Error fetching notes from Deal ${sourceDealId}:`, error.message)
  }
}

console.log(`\n📝 Found ${allNotes.length} total note(s) to copy\n`)

// Create new notes in target deal with same content
for (const note of allNotes) {
  try {
    console.log(`Copying note ${note.id} from Deal ${note.sourceDeal}...`)
    
    const newNotePayload = {
      properties: {
        hs_note_body: note.properties?.hs_note_body || '',
        hs_timestamp: note.properties?.hs_timestamp || new Date().toISOString()
      }
    }
    
    const newNote = await hubspotRequest('/crm/v3/objects/notes', {
      method: 'POST',
      body: JSON.stringify(newNotePayload)
    })
    
    console.log(`  ✓ Created new note ${newNote.id}`)
    
    // Associate new note to target deal
    await hubspotRequest(`/crm/v4/associations/deals/notes/batch/create`, {
      method: 'POST',
      body: JSON.stringify({
        inputs: [{
          from: { id: targetDealId },
          to: { id: newNote.id },
          type: 'deal_to_note'
        }]
      })
    })
    
    console.log(`  ✓ Associated note to Deal ${targetDealId}`)
  } catch (error) {
    console.error(`  ✗ Error copying note ${note.id}:`, error.message)
  }
}

console.log(`\n✅ Note copying complete!`)
console.log(`\nTo verify, run: node scripts/hubspot-utils/check-deal-notes.mjs ${targetDealId}`)
