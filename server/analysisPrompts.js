import Anthropic from '@anthropic-ai/sdk'
import { getSecret } from './secretsManager.js'

let anthropicClient = null

async function getAnthropicClient() {
  if (!anthropicClient) {
    const apiKey = await getSecret('commercial-lending/anthropic-api-key')
    anthropicClient = new Anthropic({ apiKey: apiKey.ANTHROPIC_API_KEY })
  }
  return anthropicClient
}

function estimateTokens(text) {
  return Math.ceil(text.length / 4)
}

function truncateText(text, maxTokens = 100000) {
  const estimatedTokens = estimateTokens(text)
  if (estimatedTokens <= maxTokens) {
    return text
  }

  console.warn('Text too long, truncating', { estimatedTokens, maxTokens })
  const maxChars = maxTokens * 4
  return text.substring(0, maxChars) + '\n\n[... truncated due to length ...]'
}

export async function classifyAndAnalyze(text, taskId, fileName) {
  const client = await getAnthropicClient()

  const truncatedText = truncateText(text, 100000)
  const classification = await classifyDocument(client, truncatedText, taskId)
  const analysis = await analyzeByType(client, truncatedText, classification.docType, fileName)

  return {
    classification,
    ...analysis
  }
}

async function classifyDocument(client, text, expectedTaskId) {
  const prompt = `You are a strict document classifier for a business-loan underwriting workflow.

You must choose ONE primary document type from:
- bank_statement
- incorporation_doc
- government_id
- loan_statement
- tax_return
- invalid_document
- other

Upload context suggests (weak prior; may be wrong): ${expectedTaskId}
RULE: Use the prior only if the document evidence supports it.
If evidence contradicts the prior, ignore the prior.

Classification rubric (look for strong indicators):
- bank_statement:
  bank name/logo text, "statement period", beginning/ending balance,
  deposits/withdrawals, transaction list, routing/account patterns
- loan_statement:
  lender name + "payment due", interest rate, principal/interest breakdown,
  current balance, minimum payment, payment coupon language
- tax_return:
  form names (1040, 1120, 1065, Schedule C), "tax year",
  IRS language, taxable income, EIN/SSN context
- incorporation_doc:
  "Articles of Incorporation/Organization", LLC/Corp formation,
  state filing, registered agent, filing number, effective date
- government_id:
  driver license/passport/state ID terms, DOB, issue/expiration date,
  ID number, issuing state/country
- invalid_document:
  photos, screenshots, or generic tables/spreadsheets without document identifiers
- other:
  none of the above have strong evidence but not clearly invalid

Document text (first 2000 chars):
${text.substring(0, 2000)}

Hard rule: Only use evidence present in the provided text. Do not hallucinate.

Return ONLY valid JSON (no markdown, no trailing commas):
{
  "docType": "<one of the allowed types>",
  "confidence": 0.00-1.00,
  "candidates": [
    {"docType": "<type>", "confidence": 0.00-1.00},
    {"docType": "<type>", "confidence": 0.00-1.00}
  ],
  "evidence": [
    {"signal": "what you found", "snippet": "a short exact quote from the document text"},
    {"signal": "what you found", "snippet": "a short exact quote from the document text"}
  ],
  "reasoning": "One sentence only. Mention the strongest signal."
}

Confidence calibration:
- 0.90–1.00: multiple strong indicators present
- 0.70–0.89: one strong + supporting indicators
- 0.40–0.69: weak/partial indicators
- 0.00–0.39: no reliable indicators (likely other)

Conflict rule:
- If strong indicators conflict across multiple types, prefer "other" and set confidence <= 0.60.
- If there are no strong indicators and the text looks like a generic table or screenshot,
  choose "invalid_document" with confidence <= 0.55.

Evidence rule:
- If you cannot quote at least 2 evidence snippets, set confidence <= 0.55.
- If the text is mostly OCR noise or too short to classify, return docType "other" with confidence <= 0.40.
`

  const response = await client.messages.create({
    model: 'claude-3-5-haiku-20241022',
    max_tokens: 500,
    temperature: 0,
    messages: [{ role: 'user', content: prompt }]
  })

  let result
  try {
    result = JSON.parse(response.content[0].text)
  } catch (error) {
    console.error('Failed to parse classification response', { error: error.message })
    throw new Error('LLM returned invalid JSON for classification')
  }

  if (result.docType !== expectedTaskId) {
    console.warn('Document type mismatch', {
      expected: expectedTaskId,
      detected: result.docType,
      confidence: result.confidence,
      candidates: result.candidates
    })
  }

  return result
}

async function analyzeByType(client, text, docType, fileName) {
  const prompts = {
    bank_statement: getBankStatementPrompt,
    incorporation_doc: getIncorporationDocPrompt,
    government_id: getGovernmentIdPrompt,
    loan_statement: getLoanStatementPrompt,
    tax_return: getTaxReturnPrompt,
    invalid_document: getInvalidDocumentPrompt,
    other: getGenericDocumentPrompt
  }

  const promptFn = prompts[docType] || prompts.other
  if (docType === 'invalid_document') {
    return {
      extractedData: {},
      metrics: {},
      redFlags: [],
      confidence: 0,
      summary: `${fileName} is not a valid document type. Upload a bank statement, ID, or other required document.`
    }
  }
  const prompt = promptFn(text, fileName)

  const startTime = Date.now()

  const response = await client.messages.create({
    model: 'claude-3-5-haiku-20241022',
    max_tokens: 4096,
    temperature: 0,
    messages: [{ role: 'user', content: prompt }]
  })

  const duration = Date.now() - startTime

  console.log('Claude API usage', {
    inputTokens: response.usage.input_tokens,
    outputTokens: response.usage.output_tokens,
    durationMs: duration,
    estimatedCost: (
      response.usage.input_tokens * 0.80 / 1000000 +
      response.usage.output_tokens * 4.00 / 1000000
    ).toFixed(4)
  })

  const validated = await validateAndRepairLLMOutput(
    response.content[0].text,
    docType,
    client,
    prompt
  )

  return {
    extractedData: validated.extractedData || {},
    metrics: validated.metrics || {},
    redFlags: validated.redFlags || [],
    confidence: validated.confidence || 0,
    summary: validated.summary || '',
    usage: {
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
      durationMs: duration
    }
  }
}

function getInvalidDocumentPrompt() {
  return ''
}

function getBankStatementPrompt(text, fileName) {
  return `You are a senior credit + cashflow analyst underwriting a business loan.

NON-NEGOTIABLE RULES
- Only use evidence present in the provided text. Do not guess or hallucinate.
- If a field is missing/unclear, set it to null.
- Every red flag MUST include evidence: date + description + amount (verbatim when possible).
- Return ONLY valid JSON (no markdown, no extra text).
- Numbers must be JSON numbers, dates must be YYYY-MM-DD when possible.
- If you cannot provide evidence for at least 2–3 key fields, set confidence <= 0.55.

UNDERWRITING FOCUS
- This business may earn revenue primarily via referral/commission payments.
- Identify deposit sources and concentration.
- Detect cashflow stress: overdraft/NSF/returned items, negative balances.
- Detect commingling. ALWAYS flag HOA/Association dues and Real-estate/mortgage/servicer payments found in the business account.

PATTERN LIBRARY (use these to tag transactions and generate red flags)
HOA / Association (ALWAYS commingling):
- HOA, ASSN DUES, ASSOCIATION, HOMEOWNERS, CONDO ASSOC, COA

Real estate / housing (ALWAYS flag even if unsure):
- MORTGAGE, ESCROW, TITLE, CLOSING, REALTOR, MLS, PROPERTY MGMT, APARTMENTS, CONDO, RENT, LEASE,
  and known servicer names such as SELENE, SPS, SELECT PORTFOLIO (and similar)

Overdraft / NSF / Returned (ALWAYS flag):
- OVERDRAFT FEE, NSF, INSUFFICIENT, RETURNED ITEM, RETURNED PAYMENT, UNPAID ITEM

Personal/commingling suspects:
- VENMO, CASH APP, ZELLE, consumer utilities/phone/streaming, consumer credit cards, owner-name transactions

YOU MUST DETECT + FLAG (with evidence)
1) Overdraft/NSF/returned items: count, total fees, evidence lines
2) Negative balances / cashflow stress patterns (if present)
3) Commingling:
   - HOA/association dues => COMMINGLING_PERSONAL_EXPENSE
   - real estate/mortgage/servicer => REAL_ESTATE_PAYMENT_FROM_BUSINESS_ACCOUNT
4) Revenue quality:
   - deposit concentration (top payer %)
   - volatility / clustered deposits followed by fees
   - non-operating credits (transfers/refunds/advances) if indicated

METRICS (only compute if inputs exist)
- netCashFlow = totalDeposits - totalWithdrawals
- incomeConcentrationTopPayerPct = (topPayerTotal / totalDeposits) * 100
- overdraftOrNSFFeeCount, overdraftOrNSFFeesTotal from keyword matches
- realEstatePaymentsTotal, hoaPaymentsTotal from flagged transactions

RISK SCORE (0-100, higher = riskier)
Start at 0:
+25 if any overdraft/NSF detected
+15 if negative balances detected
+20 if HOA detected
+20 if real estate/mortgage detected
+10 if incomeConcentrationTopPayerPct >= 80
+10 if volatility pattern is evident
Cap at 100.
If you cannot evaluate key drivers due to missing data, set riskScore = null and add missing_data red flag.

OUTPUT JSON SCHEMA (respond ONLY with JSON):
{
  "extractedData": {
    "bankName": null,
    "accountNumber": null,
    "accountType": null,
    "statementPeriod": null,
    "beginningBalance": null,
    "endingBalance": null,
    "totalDeposits": null,
    "totalWithdrawals": null,

    "transactionsSample": [
      {
        "date": null,
        "description": null,
        "amount": null,
        "direction": "credit|debit",
        "category": "income|payroll|debt_service|real_estate|hoa|utilities|credit_card|transfer|tax|cash|other",
        "flags": []
      }
    ],

    "incomeSources": [
      {
        "payer": null,
        "totalAmount": null,
        "count": null,
        "percentOfTotalDeposits": null,
        "notes": null
      }
    ],

    "realEstateOrHOAFindings": [
      {
        "type": "hoa|real_estate",
        "whyFlagged": null,
        "evidence": [{ "date": null, "description": null, "amount": null }]
      }
    ],

    "comminglingAssessment": {
      "comminglingDetected": null,
      "comminglingSeverity": "low|medium|high|null",
      "notes": null,
      "evidence": [{ "date": null, "description": null, "amount": null }]
    }
  },

  "metrics": {
    "depositCount": null,
    "withdrawalCount": null,
    "netCashFlow": null,
    "avgMonthlyIncome": null,
    "avgMonthlyExpenses": null,
    "overdraftOrNSFFeeCount": null,
    "overdraftOrNSFFeesTotal": null,
    "incomeConcentrationTopPayerPct": null,
    "largestDeposit": null,
    "largestWithdrawal": null,
    "realEstatePaymentsTotal": null,
    "hoaPaymentsTotal": null,
    "riskScore": null
  },

  "redFlags": [
    {
      "flagType": null,
      "severity": "low|medium|high",
      "description": null,
      "evidence": [{ "date": null, "description": null, "amount": null }],
      "whyItMatters": null
    }
  ],

  "confidence": null,
  "summary": null,

  "evidence": {
    "statementPeriod": null,
    "endingBalance": null,
    "totalDeposits": null,
    "totalWithdrawals": null,
    "overdraftFees": null
  }
}

File: ${fileName}

DOCUMENT TEXT:
<<BEGIN>>
${text}
<<END>>`
}

function getIncorporationDocPrompt(text, fileName) {
  return `You are a compliance analyst. Extract key details from this incorporation document.

File: ${fileName}

${text}

Respond with ONLY JSON:
{
  "extractedData": {
    "legalName": "Registered legal entity name",
    "entityType": "LLC|Corporation|Partnership|Sole Proprietorship|Other",
    "stateOfIncorporation": "State or jurisdiction",
    "incorporationDate": "YYYY-MM-DD",
    "registrationNumber": "State registration number",
    "registeredAgent": "Registered agent name",
    "businessAddress": "Primary business address"
  },
  "metrics": {},
  "redFlags": [],
  "confidence": 0.95,
  "summary": "2-3 sentence summary"
}
`
}

function getGovernmentIdPrompt(text, fileName) {
  return `You are a KYC analyst. Extract key details from this government ID.

File: ${fileName}

${text}

Respond with ONLY JSON:
{
  "extractedData": {
    "fullName": "Full name on ID",
    "idType": "driver_license|passport|state_id|other",
    "idNumber": "Redacted or masked number",
    "issuingStateOrCountry": "Issuing state or country",
    "issueDate": "YYYY-MM-DD",
    "expirationDate": "YYYY-MM-DD",
    "dateOfBirth": "YYYY-MM-DD"
  },
  "metrics": {},
  "redFlags": [],
  "confidence": 0.95,
  "summary": "2-3 sentence summary"
}
`
}

function getLoanStatementPrompt(text, fileName) {
  return `You are a credit analyst extracting loan statement data for business-loan underwriting.

NON-NEGOTIABLE RULES
- Only use evidence present in the provided text. Do not guess.
- If a field is missing/unclear, set it to null.
- Every red flag must include evidence (snippet of relevant line).
- Return ONLY valid JSON.

YOU MUST DETECT + FLAG (with evidence)
- past due amounts, delinquency status, days past due
- late fees and payment behavior (missed/returned payments if indicated)
- maturity/balloon terms if present
- recent payment activity and payment timeliness

OUTPUT JSON (respond ONLY with JSON):
{
  "extractedData": {
    "lenderName": null,
    "accountNumber": null,
    "loanType": null,
    "statementDateOrPeriod": null,
    "interestRate": null,
    "currentBalance": null,
    "paymentDue": null,
    "dueDate": null,
    "pastDueAmount": null,
    "daysPastDue": null,
    "lateFeesTotal": null,
    "lastPaymentDate": null,
    "lastPaymentAmount": null,
    "maturityDate": null
  },
  "metrics": {
    "paymentStatus": "current|past_due|unknown",
    "riskScore": null
  },
  "redFlags": [
    {
      "flagType": null,
      "severity": "low|medium|high",
      "description": null,
      "evidence": [{ "description": null }]
    }
  ],
  "confidence": null,
  "summary": null,
  "evidence": {
    "paymentDue": null,
    "pastDueAmount": null,
    "currentBalance": null
  }
}

File: ${fileName}

DOCUMENT TEXT:
<<BEGIN>>
${text}
<<END>>`
}

function getTaxReturnPrompt(text, fileName) {
  return `You are a tax analyst. Extract key details from this tax return.

File: ${fileName}

${text}

Respond with ONLY JSON:
{
  "extractedData": {
    "taxYear": "YYYY",
    "filingStatus": "single|married_joint|married_separate|head_of_household|other",
    "entityType": "individual|business|other",
    "totalIncome": 0.0,
    "taxableIncome": 0.0,
    "totalTax": 0.0,
    "refundOrAmountOwed": 0.0
  },
  "metrics": {},
  "redFlags": [],
  "confidence": 0.95,
  "summary": "2-3 sentence summary"
}
`
}

function getGenericDocumentPrompt(text, fileName) {
  return `You are a document analyst. Extract any identifiable fields relevant to lending review.

File: ${fileName}

${text}

Respond with ONLY JSON:
{
  "extractedData": {},
  "metrics": {},
  "redFlags": [],
  "confidence": 0.7,
  "summary": "2-3 sentence summary"
}
`
}

async function validateAndRepairLLMOutput(rawText, docType, client) {
  let parsed
  try {
    parsed = JSON.parse(rawText)
  } catch (parseError) {
    console.warn('Initial parse failed, attempting repair', { error: parseError.message })

    const repairResponse = await client.messages.create({
      model: 'claude-3-5-haiku-20241022',
      max_tokens: 4096,
      temperature: 0,
      messages: [{
        role: 'user',
        content: `The following text should be valid JSON but has syntax errors. Please output ONLY the corrected JSON, with no explanation:

${rawText}`
      }]
    })

    try {
      parsed = JSON.parse(repairResponse.content[0].text)
      console.log('JSON repair successful')
    } catch (repairParseError) {
      throw new Error(`LLM output invalid JSON even after repair attempt: ${repairParseError.message}`)
    }
  }

  // Ensure all required fields exist with safe defaults
  if (!parsed.extractedData || typeof parsed.extractedData !== 'object') {
    parsed.extractedData = {}
  }

  if (!Array.isArray(parsed.redFlags)) {
    parsed.redFlags = []
  }

  if (typeof parsed.confidence !== 'number') {
    parsed.confidence = 0
  }

  if (typeof parsed.summary !== 'string') {
    parsed.summary = ''
  }

  // Ensure metrics exists for bank statements
  if (docType === 'bank_statement') {
    if (!parsed.metrics || typeof parsed.metrics !== 'object') {
      parsed.metrics = {}
    }
  }

  return parsed
}
