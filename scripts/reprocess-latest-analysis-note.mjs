#!/usr/bin/env node

import { recreateAnalysisNote } from '../server/hubspotAnalysis.js'
import { getAnalysesForDeal, updateAnalysisHubSpotRefs } from '../server/dynamoAnalysis.js'

function pickLatestAnalysis(items) {
  return items.reduce((latest, item) => {
    const currentTs = item.updatedAt ?? item.analyzedAt ?? item.processingStartedAt ?? 0
    if (!latest) return item
    const latestTs = latest.updatedAt ?? latest.analyzedAt ?? latest.processingStartedAt ?? 0
    return currentTs > latestTs ? item : latest
  }, null)
}

async function main() {
  const dealId = process.argv[2] || process.env.DEAL_ID
  if (!dealId) {
    console.error('Usage: DEAL_ID=123 node scripts/reprocess-latest-analysis-note.mjs [dealId]')
    process.exit(1)
  }

  const analyses = await getAnalysesForDeal(dealId)
  const documents = analyses.filter(item => item.documentId && item.documentId !== 'SUMMARY')

  if (documents.length === 0) {
    console.error('No analysis records found for deal', dealId)
    process.exit(1)
  }

  const latest = pickLatestAnalysis(documents)
  const hubspotRefs = latest.hubspot || {}
  const fileIds = [hubspotRefs.fileId, hubspotRefs.analysisFileId].filter(Boolean)

  if (!fileIds.length) {
    console.error('Latest analysis has no HubSpot file references; cannot recreate note')
    process.exit(1)
  }

  const fileName = latest.fileName || latest.originalFileName || 'Document'
  const noteId = await recreateAnalysisNote({
    dealId,
    fileIds,
    fileName,
    analysis: latest.analysis
  })

  console.log('Recreated analysis note', { dealId, documentId: latest.documentId, noteId })

  await updateAnalysisHubSpotRefs(dealId, latest.documentId, {
    ...hubspotRefs,
    noteId
  })
}

main().catch(error => {
  console.error('Reprocess failed', { message: error.message })
  process.exit(1)
})
