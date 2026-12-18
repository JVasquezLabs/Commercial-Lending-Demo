import { LambdaClient, InvokeCommand } from '@aws-sdk/client-lambda'

const lambda = new LambdaClient({ region: process.env.CLOUD_AWS_REGION || 'us-east-1' })
const UNDERWRITER_FUNCTION = process.env.UNDERWRITER_FUNCTION || 'underwriter'

export async function requestPreapprovalAmount({
  dealId,
  verifiedRev,
  statedRev,
  timeInBusinessMonths,
  requestedAmount
}) {
  try {
    const baseMonthlyRev = verifiedRev ?? statedRev
    if (baseMonthlyRev == null) {
      return null
    }

    const payload = {
      Creditscore: 800,
      EstimatedYearlyRevenue: baseMonthlyRev * 12,
      Timeinbusiness_months: timeInBusinessMonths ?? 60,
      requestedfundingamount: requestedAmount ?? 0,
      NetMonthlyProfit: null
    }

    console.log('Underwriter payload prepared', { dealId, payload })
    const initialItems = await invokeUnderwriter(payload)
    if (!initialItems || initialItems.length === 0) {
      return null
    }

    const minApproval = findMinimumApproval(initialItems)
    const adjustedAmount = minApproval != null && payload.requestedfundingamount < minApproval
      ? minApproval
      : payload.requestedfundingamount

    let items = initialItems
    if (adjustedAmount !== payload.requestedfundingamount) {
      payload.requestedfundingamount = adjustedAmount
      console.log('Underwriter payload adjusted to minimum', { dealId, payload })
      const adjustedItems = await invokeUnderwriter(payload)
      if (adjustedItems && adjustedItems.length > 0) {
        items = adjustedItems
      }
    }

    return selectBestPreapproval(items)
  } catch (error) {
    console.error('Underwriter request failed', { dealId, error: error.message })
    return null
  }
}

async function invokeUnderwriter(payload) {
  if (!UNDERWRITER_FUNCTION) {
    return null
  }

  const command = new InvokeCommand({
    FunctionName: UNDERWRITER_FUNCTION,
    InvocationType: 'RequestResponse',
    Payload: Buffer.from(JSON.stringify(payload))
  })

  const response = await lambda.send(command)
  if (!response.Payload) {
    return null
  }

  const raw = new TextDecoder().decode(response.Payload)
  console.log('Underwriter raw response', { raw })
  if (!raw) {
    return null
  }

  let data
  try {
    data = JSON.parse(raw)
  } catch (error) {
    console.error('Underwriter response JSON parse failed', { error: error.message })
    return null
  }

  if (data?.statusCode && data.statusCode !== 200) {
    console.error('Underwriter returned error', { statusCode: data.statusCode, body: data.body })
    return null
  }

  let body = data?.body
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body)
    } catch (error) {
      console.error('Underwriter body parse failed', { error: error.message })
      return null
    }
  }

  if (!Array.isArray(body)) {
    return null
  }

  return body
}

function findMinimumApproval(items) {
  const values = items
    .map(item => Number(item?.MinApprovalCashRange))
    .filter(value => !Number.isNaN(value) && value > 0)
  if (values.length === 0) return null
  return Math.min(...values)
}

function selectBestPreapproval(items) {
  const qualified = items.filter(item => item?.qualified)
  if (qualified.length === 0) {
    return null
  }

  const best = qualified.reduce((max, item) => {
    const rangeMax = Number(item?.MaxApprovalCashRange)
    if (Number.isNaN(rangeMax)) return max
    return rangeMax > max ? rangeMax : max
  }, 0)

  return best > 0 ? Math.round(best) : null
}
