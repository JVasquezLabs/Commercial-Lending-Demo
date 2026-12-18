import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3'
import FormData from 'form-data'
import fetch from 'node-fetch'
import { getSecret } from './secretsManager.js'

const s3 = new S3Client({ region: process.env.CLOUD_AWS_REGION || 'us-east-1' })
const HUBSPOT_BASE_URL = 'https://api.hubapi.com'

let hubspotToken = null
let noteToDealAssociationType = null

async function getHubSpotToken() {
  if (process.env.HUBSPOT_ACCESS_TOKEN) {
    return process.env.HUBSPOT_ACCESS_TOKEN
  }

  if (!hubspotToken) {
    const secret = await getSecret('commercial-lending/hubspot-token')
    hubspotToken = secret.HUBSPOT_ACCESS_TOKEN
  }
  return hubspotToken
}

async function getNoteToDealAssociationType(token) {
  if (noteToDealAssociationType) {
    return noteToDealAssociationType
  }

  try {
    const response = await fetch(
      `${HUBSPOT_BASE_URL}/crm/v4/associations/notes/deals/labels`,
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    )

    if (!response.ok) {
      console.warn('Failed to fetch association types, using default 214')
      return 214
    }

    const data = await response.json()
    const noteToDeals = data.results.find(
      r => r.category === 'HUBSPOT_DEFINED' && r.label === 'Note to deal'
    )

    const typeId = noteToDeals?.typeId || 214
    noteToDealAssociationType = typeId
    console.log('Using HubSpot association type', { typeId })

    return typeId
  } catch (error) {
    console.error('Error fetching association types', { error: error.message })
    return 214
  }
}

export async function uploadFileAndCreateNote({
  dealId,
  documentId,
  fileName,
  contentType,
  s3Bucket,
  s3Key,
  analysis
}) {
  const token = await getHubSpotToken()

  // Upload original document
  const documentFileId = await uploadFileToHubSpot({ s3Bucket, s3Key, fileName, contentType, token })

  // Generate and upload raw analysis JSON as .txt file
  const analysisFileName = `${fileName.replace(/\.[^/.]+$/, '')}-raw-analysis.txt`
  const analysisFileId = await uploadAnalysisJsonFile({
    analysis,
    fileName: analysisFileName,
    token
  })

  // Create note with both file IDs attached (semicolon-separated)
  const associationTypeId = await getNoteToDealAssociationType(token)
  const attachmentIds = `${documentFileId};${analysisFileId}`

  const noteId = await createAnalysisNote({
    dealId,
    fileIds: attachmentIds,
    fileName,
    analysis,
    token,
    associationTypeId
  })

  return { fileId: documentFileId, analysisFileId, noteId, dealId, documentId }
}

export async function recreateAnalysisNote({ dealId, fileIds, fileName, analysis }) {
  const token = await getHubSpotToken()
  const associationTypeId = await getNoteToDealAssociationType(token)
  const normalizedFileIds = Array.isArray(fileIds)
    ? fileIds.filter(Boolean).join(';')
    : fileIds

  if (!normalizedFileIds) {
    throw new Error('At least one HubSpot file ID is required to recreate a note')
  }

  return createAnalysisNote({
    dealId,
    fileIds: normalizedFileIds,
    fileName,
    analysis,
    token,
    associationTypeId
  })
}

async function uploadFileToHubSpot({ s3Bucket, s3Key, fileName, contentType, token }) {
  const command = new GetObjectCommand({ Bucket: s3Bucket, Key: s3Key })
  const response = await s3.send(command)

  const chunks = []
  for await (const chunk of response.Body) {
    chunks.push(chunk)
  }
  const fileBuffer = Buffer.concat(chunks)

  const folderPath = process.env.HUBSPOT_FILE_FOLDER_PATH || '/commercial-lending-borrower-uploads'
  const formData = new FormData()
  formData.append('file', fileBuffer, {
    filename: fileName,
    contentType: contentType || 'application/octet-stream'
  })
  formData.append('options', JSON.stringify({
    access: 'PRIVATE',
    overwrite: false,
    duplicateValidationStrategy: 'NONE',
    duplicateValidationScope: 'EXACT_FOLDER'
  }))
  formData.append('folderPath', folderPath)

  const uploadResponse = await fetch(`${HUBSPOT_BASE_URL}/files/v3/files`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      ...formData.getHeaders()
    },
    body: formData
  })

  if (!uploadResponse.ok) {
    const error = await uploadResponse.text()
    throw new Error(`HubSpot file upload failed: ${error}`)
  }

  const result = await uploadResponse.json()
  console.log('Uploaded file to HubSpot', { fileId: result.id })

  return result.id
}

async function createAnalysisNote({ dealId, fileIds, fileName, analysis, token, associationTypeId }) {
  const noteBody = formatAnalysisNote(fileName, analysis)
  console.log('Formatted note body', { length: noteBody.length, preview: noteBody.substring(0, 200) })

  const response = await fetch(`${HUBSPOT_BASE_URL}/crm/v3/objects/notes`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      properties: {
        hs_timestamp: new Date().toISOString(),
        hs_note_body: noteBody,
        hs_attachment_ids: fileIds
      },
      associations: [{
        to: { id: dealId },
        types: [{
          associationCategory: 'HUBSPOT_DEFINED',
          associationTypeId
        }]
      }]
    })
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`HubSpot note creation failed: ${error}`)
  }

  const result = await response.json()
  console.log('Created note in HubSpot', { noteId: result.id, fileIds })

  return result.id
}

async function uploadAnalysisJsonFile({ analysis, fileName, token }) {
  // Convert analysis object to formatted JSON string
  const jsonContent = JSON.stringify(analysis, null, 2)
  const fileBuffer = Buffer.from(jsonContent, 'utf-8')

  const folderPath = process.env.HUBSPOT_FILE_FOLDER_PATH || '/commercial-lending-borrower-uploads'
  const formData = new FormData()
  formData.append('file', fileBuffer, {
    filename: fileName,
    contentType: 'text/plain'
  })
  formData.append('options', JSON.stringify({
    access: 'PRIVATE',
    overwrite: false,
    duplicateValidationStrategy: 'NONE',
    duplicateValidationScope: 'EXACT_FOLDER'
  }))
  formData.append('folderPath', folderPath)

  const uploadResponse = await fetch(`${HUBSPOT_BASE_URL}/files/v3/files`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      ...formData.getHeaders()
    },
    body: formData
  })

  if (!uploadResponse.ok) {
    const error = await uploadResponse.text()
    throw new Error(`HubSpot analysis file upload failed: ${error}`)
  }

  const result = await uploadResponse.json()
  console.log('Uploaded analysis JSON file to HubSpot', { fileId: result.id, fileName })

  return result.id
}

export function formatAnalysisNote(fileName, analysis) {
  const { classification, extractedData, metrics, redFlags, summary } = analysis

  const docType = classification?.docType ? classification.docType.replace(/_/g, ' ').toUpperCase() : 'UNKNOWN'
  const statementPeriod = formatStatementPeriod(extractedData?.statementPeriod)
  const confidence = classification?.confidence != null
    ? `${Math.round(Number(classification.confidence) * 100)}%`
    : null
  const isGovernmentId = classification?.docType === 'government_id'

  const lines = [
    `Document: ${fileName}`,
    `Type: ${docType}`
  ]

  // Add bank info if available
  if (extractedData?.bankName || extractedData?.accountNumber) {
    const bankInfo = []
    if (extractedData.bankName) {
      bankInfo.push(`Bank: ${extractedData.bankName}`)
    }
    if (extractedData.accountNumber) {
      const last4 = extractedData.accountNumber.slice(-4)
      bankInfo.push(`Account: ****${last4}`)
    }
    if (bankInfo.length > 0) {
      lines.push(bankInfo.join(' | '))
    }
  }

  if (statementPeriod) {
    lines.push(`Statement Period: ${statementPeriod}`)
  }

  if (confidence) {
    lines.push(`Confidence: ${confidence}`)
  }

  lines.push('')

  if (isGovernmentId) {
    const idDetails = buildGovernmentIdDetails(extractedData)
    if (idDetails) {
      lines.push('ID DETAILS:')
      lines.push(idDetails)
      lines.push('')
    }
  }

  let summaryText = summary || 'Analysis completed successfully.'
  if (isGovernmentId) {
    summaryText = redFlags && redFlags.length > 0
      ? 'Potential issues detected; see red flags below.'
      : 'Identity document details extracted.'
  }
  lines.push(summaryText)

  const metricsSection = buildMetricsSection({ extractedData, metrics })
  if (metricsSection) {
    lines.push('')
    lines.push('KEY METRICS:')
    lines.push(metricsSection)
  }

  const redFlagsSection = buildRedFlagsSection(redFlags)
  if (redFlagsSection) {
    lines.push('')
    lines.push('RED FLAGS:')
    lines.push(redFlagsSection)
  }

  return lines.join('\n') + '\n'
}

function buildMetricsSection({ extractedData = {}, metrics = {} }) {
  const items = []

  if (extractedData.beginningBalance != null) {
    items.push(`- Beginning Balance: ${formatCurrency(extractedData.beginningBalance)}`)
  }

  if (extractedData.endingBalance != null) {
    items.push(`- Ending Balance: ${formatCurrency(extractedData.endingBalance)}`)
  }

  if (extractedData.totalDeposits != null) {
    items.push(`- Total Deposits: ${formatCurrency(extractedData.totalDeposits)}`)
  }

  if (extractedData.totalWithdrawals != null) {
    items.push(`- Total Withdrawals: ${formatCurrency(extractedData.totalWithdrawals)}`)
  }

  if (metrics.largestDeposit != null) {
    items.push(`- Largest Deposit: ${formatCurrency(metrics.largestDeposit)}`)
  }

  if (metrics.largestWithdrawal != null) {
    items.push(`- Largest Withdrawal: ${formatCurrency(metrics.largestWithdrawal)}`)
  }

  if (metrics.netCashFlow != null) {
    items.push(`- Net Cashflow: ${formatCurrency(metrics.netCashFlow)}`)
  }

  if (metrics.avgMonthlyIncome != null) {
    items.push(`- Verified Revenue (monthly avg): ${formatCurrency(metrics.avgMonthlyIncome)}`)
  }

  if (metrics.avgMonthlyExpenses != null) {
    items.push(`- Expenses (monthly avg): ${formatCurrency(metrics.avgMonthlyExpenses)}`)
  }

  if (metrics.overdraftOrNSFFeeCount != null || metrics.overdraftOrNSFFeesTotal != null) {
    const count = metrics.overdraftOrNSFFeeCount != null ? metrics.overdraftOrNSFFeeCount : 0
    const total = metrics.overdraftOrNSFFeesTotal != null ? metrics.overdraftOrNSFFeesTotal : 0
    items.push(`- Overdraft/NSF: ${count} (${formatCurrency(total)})`)
  }

  if (metrics.riskScore != null) {
    const riskDescriptor = getRiskDescriptor(metrics.riskScore)
    items.push(`- Risk Score: ${metrics.riskScore}/100 (${riskDescriptor})`)
  }

  const commingling = extractedData.comminglingAssessment
  if (commingling?.comminglingDetected) {
    const severity = commingling.comminglingSeverity?.toUpperCase?.() || 'UNKNOWN'
    const example = commingling.evidence?.[0]
    const exampleText = example
      ? ` Example: ${example.description} (${formatCurrency(example.amount)})`
      : ''
    items.push(`- Commingling: ${severity}${exampleText}`)
  }

  return items.join('\n')
}

function buildRedFlagsSection(redFlags = []) {
  if (!redFlags || redFlags.length === 0) {
    return ''
  }

  return redFlags.map(flag => {
    const severity = flag.severity?.toUpperCase?.() || 'NOTICE'
    const description = flag.description || flag
    let flagText = `- ${severity}: ${description}`

    // Add ALL transaction evidence if available
    if (flag.evidence && Array.isArray(flag.evidence) && flag.evidence.length > 0) {
      const examples = flag.evidence.map(trans => {
        const date = trans.date ? ` (${trans.date})` : ''
        const amount = trans.amount ? ` - ${formatCurrency(trans.amount)}` : ''
        return `  • ${trans.description}${date}${amount}`
      }).join('\n')

      if (examples) {
        flagText += '\n' + examples
      }
    }

    return flagText
  }).join('\n')
}

function formatStatementPeriod(statementPeriod) {
  if (!statementPeriod) return ''

  // Handle string format
  if (typeof statementPeriod === 'string') {
    return statementPeriod
  }

  // Handle object format with start/end dates
  if (typeof statementPeriod === 'object' && statementPeriod !== null) {
    const { start, end } = statementPeriod
    if (!start && !end) return ''
    if (start && end) return `${start} to ${end}`
    return start || end || ''
  }

  return ''
}

function formatCurrency(value) {
  const number = Number(value)
  if (Number.isNaN(number)) return '$0'
  return number.toLocaleString(undefined, { style: 'currency', currency: 'USD' })
}

function getRiskDescriptor(riskScore) {
  if (riskScore >= 80) return 'Very High Risk'
  if (riskScore >= 60) return 'High Risk'
  if (riskScore >= 40) return 'Medium Risk'
  if (riskScore >= 20) return 'Low Risk'
  return 'Very Low Risk'
}

function buildGovernmentIdDetails(extractedData = {}) {
  const items = []
  if (extractedData.fullName) {
    items.push(`- Name: ${extractedData.fullName}`)
  }
  if (extractedData.idType) {
    items.push(`- ID Type: ${formatIdType(extractedData.idType)}`)
  }
  if (extractedData.idNumber) {
    items.push(`- ID Number: ${extractedData.idNumber}`)
  }
  if (extractedData.issuingStateOrCountry) {
    items.push(`- Issuing Authority: ${extractedData.issuingStateOrCountry}`)
  }
  if (extractedData.issueDate) {
    items.push(`- Issued: ${formatDate(extractedData.issueDate)}`)
  }
  if (extractedData.expirationDate) {
    items.push(`- Expires: ${formatDate(extractedData.expirationDate)}`)
  }
  if (extractedData.dateOfBirth) {
    items.push(`- Date of Birth: ${formatDate(extractedData.dateOfBirth)}`)
  }

  return items.length > 0 ? items.join('\n') : ''
}

function formatIdType(idType) {
  const normalized = idType.replace(/_/g, ' ').toLowerCase()
  if (normalized === 'driver license') return "Driver's license"
  if (normalized === 'state id') return 'State ID'
  if (normalized === 'passport') return 'Passport'
  return normalized.replace(/\b\w/g, (char) => char.toUpperCase())
}

function formatDate(value) {
  if (!value) return ''
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

export async function updateDealProperties(dealId, summary) {
  const token = await getHubSpotToken()

  const properties = {}

  if (summary.totalDocuments != null) {
    properties.ai_total_docs_analyzed = summary.totalDocuments
  }
  if (summary.avgMonthlyIncome != null) {
    properties.ai_avg_monthly_income = summary.avgMonthlyIncome
  }
  if (summary.overallRiskScore != null) {
    properties.ai_overall_risk_score = summary.overallRiskScore
  }
  if (summary.verifiedRev != null) {
    properties.verified_rev = summary.verifiedRev
  }
  if (summary.preapprovalAmount != null) {
    properties.preapproval_amount = summary.preapprovalAmount
  }

  const response = await fetch(`${HUBSPOT_BASE_URL}/crm/v3/objects/deals/${dealId}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ properties })
  })

  const bodyText = await response.text()
  if (!response.ok) {
    console.error('Failed to update HubSpot deal properties', {
      status: response.status,
      body: bodyText
    })
  } else {
    console.log('Updated HubSpot deal properties', { dealId })
  }
}

export async function fetchDealForUnderwriting(dealId) {
  const token = await getHubSpotToken()
  const response = await fetch(
    `${HUBSPOT_BASE_URL}/crm/v3/objects/deals/${dealId}?properties=amount,stated_rev,time_in_business_months`,
    {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  )

  const bodyText = await response.text()
  if (!response.ok) {
    console.error('Failed to fetch deal for underwriting', {
      status: response.status,
      body: bodyText
    })
    return null
  }

  let data
  try {
    data = JSON.parse(bodyText)
  } catch (error) {
    console.error('Invalid HubSpot deal response', { error: error.message })
    return null
  }

  const amount = Number(data.properties?.amount)
  const statedRev = Number(data.properties?.stated_rev)
  const timeInBusinessMonths = Number(data.properties?.time_in_business_months)

  return {
    amount: Number.isNaN(amount) ? null : amount,
    statedRev: Number.isNaN(statedRev) ? null : statedRev,
    timeInBusinessMonths: Number.isNaN(timeInBusinessMonths) ? null : timeInBusinessMonths
  }
}
