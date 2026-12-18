#!/usr/bin/env node

const DAYS = Number(process.env.DAYS || 10);
const PAGE_LIMIT = 100;
const RATE_DELAY_MS = 200;
const MAX_RETRIES = 5;

const HUBSPOT_TOKEN = process.env.HUBSPOT_ACCESS_TOKEN;

if (!HUBSPOT_TOKEN) {
  console.error('HUBSPOT_ACCESS_TOKEN is required.');
  process.exit(1);
}

const baseUrl = 'https://api.hubapi.com';
const cutoff = Date.now() - DAYS * 24 * 60 * 60 * 1000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function hubspotRequest(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    headers: {
      Authorization: `Bearer ${HUBSPOT_TOKEN}`,
      'Content-Type': 'application/json'
    },
    ...options
  });

  if (response.status === 429 && MAX_RETRIES > 0) {
    const retryAfter = Number(response.headers.get('retry-after')) || 2;
    await sleep(retryAfter * 1000);
    return hubspotRequest(path, options);
  }

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new Error(`HubSpot request failed (${response.status}): ${text}`);
  }

  return data;
}

async function fetchRecentDeals() {
  const deals = [];
  let after = null;

  while (true) {
    const payload = {
      filterGroups: [
        {
          filters: [
            {
              propertyName: 'createdate',
              operator: 'GTE',
              value: String(cutoff)
            }
          ]
        }
      ],
      properties: ['dealname', 'createdate'],
      sorts: [{ propertyName: 'createdate', direction: 'DESCENDING' }],
      limit: PAGE_LIMIT
    };

    if (after) {
      payload.after = after;
    }

    const data = await hubspotRequest('/crm/v3/objects/deals/search', {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    const results = data?.results || [];
    deals.push(...results);

    if (!data?.paging?.next?.after) {
      break;
    }

    after = data.paging.next.after;
    await sleep(RATE_DELAY_MS);
  }

  return deals;
}

async function deleteDeal(dealId) {
  await hubspotRequest(`/crm/v3/objects/deals/${dealId}`, {
    method: 'DELETE'
  });
}

async function main() {
  console.log(`Deleting deals created in the last ${DAYS} day(s)...`);
  const deals = await fetchRecentDeals();

  if (deals.length === 0) {
    console.log('No deals found.');
    return;
  }

  console.log(`Found ${deals.length} deal(s).`);

  for (const deal of deals) {
    const createdAt = deal.properties?.createdate;
    const name = deal.properties?.dealname || deal.id;
    console.log(`Deleting deal ${deal.id} (${name}) created ${createdAt}`);
    await deleteDeal(deal.id);
    await sleep(RATE_DELAY_MS);
  }

  console.log('Done.');
}

main().catch((error) => {
  console.error('Cleanup failed:', error.message);
  process.exit(1);
});
