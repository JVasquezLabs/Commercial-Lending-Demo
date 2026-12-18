import fetch from 'node-fetch';
import FormData from 'form-data';
import { requestPreapprovalAmount } from './underwriterService.js';

const HUBSPOT_BASE_URL = 'https://api.hubapi.com';
const BORROWER_PIPELINE_ID = process.env.HUBSPOT_BORROWER_PIPELINE_ID || '847949121';
const BORROWER_BRAND_ID = process.env.HUBSPOT_BORROWER_BRAND_ID || '2759234';
const BORROWER_DEAL_TYPE = process.env.HUBSPOT_BORROWER_DEAL_TYPE || 'Existing Customer - Upgrade';
const BORROWER_STAGE_LABELS = [
  'Application Received',
  'Collecting Documents',
  'Reviewing Offers',
  'Offer accepted'
];
const PIPELINE_CACHE_TTL_MS = 5 * 60 * 1000;
const DEALTYPE_CACHE_TTL_MS = 5 * 60 * 1000;
let borrowerPipelineCache = { fetchedAt: 0, data: null };
let dealTypeCache = { fetchedAt: 0, options: null };

const normalizeStageLabel = (label) => String(label || '').trim().toLowerCase();
const BORROWER_STAGE_PHRASES = BORROWER_STAGE_LABELS.map(normalizeStageLabel);
const isBorrowerStageLabel = (label) => {
  const normalized = normalizeStageLabel(label);
  if (!normalized) return false;
  return BORROWER_STAGE_PHRASES.some((phrase) => normalized.includes(phrase));
};

async function hubspotRequest(path, options = {}) {
  const token = process.env.HUBSPOT_ACCESS_TOKEN;

  if (!token) {
    throw new Error('HubSpot access token is not configured.');
  }

  const response = await fetch(`${HUBSPOT_BASE_URL}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    ...options
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message = data?.message || data?.errors?.[0]?.message || 'HubSpot request failed.';
    throw new Error(message);
  }

  return data;
}

async function hubspotGet(path, query = '') {
  const token = process.env.HUBSPOT_ACCESS_TOKEN;
  if (!token) throw new Error('HubSpot access token is not configured.');

  const response = await fetch(`${HUBSPOT_BASE_URL}${path}${query}`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  const data = await response.json();
  if (!response.ok) {
    const message = data?.message || data?.errors?.[0]?.message || 'HubSpot request failed.';
    throw new Error(message);
  }

  return data;
}

async function getBorrowerPipelineConfig() {
  const now = Date.now();
  if (borrowerPipelineCache.data && now - borrowerPipelineCache.fetchedAt < PIPELINE_CACHE_TTL_MS) {
    return borrowerPipelineCache.data;
  }

  try {
    const pipeline = await hubspotGet(`/crm/v3/pipelines/deals/${BORROWER_PIPELINE_ID}`);
    const stages = pipeline?.stages || [];
    const stageByLabel = {};
    const stageLabelById = {};
    const allowedStageIds = [];

    stages.forEach((stage) => {
      const normalized = normalizeStageLabel(stage.label);
      if (!normalized) return;
      stageByLabel[normalized] = stage.id;
      stageLabelById[stage.id] = stage.label;
      if (isBorrowerStageLabel(stage.label)) {
        allowedStageIds.push(stage.id);
      }
    });

    const data = {
      pipelineId: BORROWER_PIPELINE_ID,
      stageByLabel,
      stageLabelById,
      allowedStageIds
    };
    borrowerPipelineCache = { fetchedAt: now, data };
    return data;
  } catch (error) {
    console.warn('Failed to load borrower pipeline stages:', error.message);
    const fallback = {
      pipelineId: BORROWER_PIPELINE_ID,
      stageByLabel: {},
      stageLabelById: {},
      allowedStageIds: []
    };
    borrowerPipelineCache = { fetchedAt: now, data: fallback };
    return fallback;
  }
}

/**
 * Fetch dealtype options from HubSpot and cache them briefly to reduce API calls.
 * If the request fails, returns an empty list to allow deal creation to continue.
 * @returns {Promise<Array<{label: string, value: string}>>}
 */
async function getDealTypeOptions() {
  const now = Date.now();
  if (dealTypeCache.options && now - dealTypeCache.fetchedAt < DEALTYPE_CACHE_TTL_MS) {
    return dealTypeCache.options;
  }

  try {
    const response = await hubspotGet('/crm/v3/properties/deals/dealtype');
    const options = response?.options || [];
    dealTypeCache = { fetchedAt: now, options };
    return options;
  } catch (error) {
    console.warn('Failed to load dealtype options:', error.message);
    dealTypeCache = { fetchedAt: now, options: [] };
    return [];
  }
}

/**
 * Resolve a dealtype value if it exists in HubSpot options.
 * Returns null when no match is found to avoid failing deal creation.
 * @param {Array<{label: string, value: string}>} options
 * @param {string} desired
 * @returns {string|null}
 */
function resolveDealTypeValue(options, desired) {
  if (!desired) return null;
  const normalized = desired.trim().toLowerCase();
  const match = options.find((option) => {
    const value = String(option.value || '').trim().toLowerCase();
    const label = String(option.label || '').trim().toLowerCase();
    return value === normalized || label === normalized;
  });
  return match ? match.value : null;
}

async function associateContactToCompany(contactId, companyId) {
  if (!contactId || !companyId) return;

  try {
    await hubspotRequest('/crm/v3/associations/contacts/companies/batch/create', {
      body: JSON.stringify({
        inputs: [
          {
            from: { id: String(contactId) },
            to: { id: String(companyId) },
            type: 'contact_to_company'
          }
        ]
      })
    });
  } catch (error) {
    console.error('Failed to associate contact with company:', error);
  }
}

async function associateDeal(dealId, contactId, companyId) {
  if (dealId && contactId) {
    try {
      console.log(`[associateDeal] Attempting to associate deal ${dealId} with contact ${contactId}`);
      await hubspotRequest('/crm/v3/associations/deals/contacts/batch/create', {
        body: JSON.stringify({
          inputs: [
            {
              from: { id: String(dealId) },
              to: { id: String(contactId) },
              type: 'deal_to_contact'
            }
          ]
        })
      });
      console.log(`[associateDeal] Successfully associated deal ${dealId} with contact ${contactId}`);
    } catch (error) {
      console.error(`[associateDeal] Failed to associate deal ${dealId} with contact ${contactId}:`, error.message);
    }
  }

  if (dealId && companyId) {
    try {
      console.log(`[associateDeal] Attempting to associate deal ${dealId} with company ${companyId}`);
      await hubspotRequest('/crm/v3/associations/deals/companies/batch/create', {
        body: JSON.stringify({
          inputs: [
            {
              from: { id: String(dealId) },
              to: { id: String(companyId) },
              type: 'deal_to_company'
            }
          ]
        })
      });
      console.log(`[associateDeal] Successfully associated deal ${dealId} with company ${companyId}`);
    } catch (error) {
      console.error(`[associateDeal] Failed to associate deal ${dealId} with company ${companyId}:`, error.message);
    }
  }
}

export async function findContactByEmail(email) {
  if (!email) return null;

  try {
    const response = await hubspotRequest('/crm/v3/objects/contacts/search', {
      body: JSON.stringify({
        filterGroups: [
          {
            filters: [
              {
                propertyName: 'email',
                operator: 'EQ',
                value: email
              }
            ]
          }
        ],
        properties: ['email', 'firstname', 'lastname'],
        limit: 25
      })
    });

    return response?.results?.[0] || null;
  } catch (error) {
    console.error('Contact lookup failed:', error);
    return null;
  }
}

/**
 * Find or create a HubSpot contact by email
 * Used when users sign up via Cognito to ensure they have a HubSpot contact
 * @param {string} email - User's email address
 * @param {Object} properties - Contact properties (firstname, lastname, etc.)
 * @returns {Promise<Object>} Contact object
 */
export async function findOrCreateContactByEmail(email, properties = {}) {
  if (!email) {
    throw new Error('Email is required to find or create contact')
  }

  // Try to find existing contact
  const existingContact = await findContactByEmail(email)
  if (existingContact) {
    console.log(`Contact found for ${email}:`, existingContact.id)
    return existingContact
  }

  // Create new contact
  console.log(`Creating new contact for ${email}`)
  const contactProperties = {
    email: email.toLowerCase().trim(),
    lifecyclestage: 'lead',
    ...properties
  }

  try {
    const contact = await hubspotRequest('/crm/v3/objects/contacts', {
      body: JSON.stringify({ properties: contactProperties })
    })

    console.log(`Contact created for ${email}:`, contact.id)
    return contact
  } catch (error) {
    console.error('Failed to create contact:', error)
    throw new Error(`Failed to create HubSpot contact: ${error.message}`)
  }
}

export async function submitLoanApplicationToHubspot(formData) {
  const sanitizedPhone = (formData.phone || '').replace(/\D/g, '');
  const domainFromEmail = formData.email?.includes('@') ? formData.email.split('@')[1] : undefined;

  const existingContact = await findContactByEmail(formData.email);
  if (existingContact) {
    const newDeal = await createDeal(existingContact.id, null, formData);
    // Associate the newly created deal with the contact
    console.log(`[submitLoanApplicationToHubspot] About to associate deal ${newDeal?.id} with existing contact ${existingContact.id}`);
    try {
      await associateDeal(newDeal?.id, existingContact.id, null);
    } catch (error) {
      console.error('Association failed for existing contact, but continuing:', error.message);
    }
    return {
      contactExists: true,
      contactId: existingContact.id,
      dealId: newDeal?.id,
      email: existingContact.properties?.email || formData.email,
      firstName: existingContact.properties?.firstname,
      lastName: existingContact.properties?.lastname
    };
  }

  const contactProperties = {
    email: formData.email,
    firstname: formData.firstName,
    lastname: formData.lastName,
    lifecyclestage: 'lead'
  };

  if (sanitizedPhone) {
    contactProperties.phone = sanitizedPhone;
    contactProperties.mobilephone = sanitizedPhone;
  }

  const companyProperties = {
    name: formData.businessName,
    domain: domainFromEmail,
    industry: formData.industry,
    description: `Years in business: ${formData.yearsInBusiness || 'N/A'}. Average monthly revenue: ${formData.avgMonthlyRevenue || 'N/A'}.`
  };

  if (formData.avgMonthlyRevenue) {
    const annualRevenue = Number(formData.avgMonthlyRevenue) * 12;
    if (!Number.isNaN(annualRevenue)) {
      companyProperties.annualrevenue = String(annualRevenue);
    }
  }

  const contactPayload = { properties: contactProperties };
  const companyPayload = { properties: companyProperties };

  const contact = await hubspotRequest('/crm/v3/objects/contacts', {
    body: JSON.stringify(contactPayload)
  });

  let company = null;
  try {
    company = await hubspotRequest('/crm/v3/objects/companies', {
      body: JSON.stringify(companyPayload)
    });
  } catch (error) {
    console.error('Company creation failed but continuing:', error);
  }

  await associateContactToCompany(contact?.id, company?.id);

  const deal = await createDeal(contact?.id, company?.id, formData);

  // Associate the newly created deal with the contact and company
  console.log(`[submitLoanApplicationToHubspot] About to associate deal ${deal?.id} with contact ${contact?.id} and company ${company?.id}`);
  try {
    await associateDeal(deal?.id, contact?.id, company?.id);
  } catch (error) {
    console.error('Association failed for new contact, but continuing:', error.message);
  }

  return { contactId: contact?.id, companyId: company?.id, dealId: deal?.id };
}

/**
 * Create a HubSpot deal for the borrower application.
 * Brand and deal type are best-effort; failures there won't block deal creation.
 * @param {string} contactId
 * @param {string|null} companyId
 * @param {object} formData
 * @returns {Promise<object|null>}
 */
async function createDeal(contactId, companyId, formData) {
  if (!contactId) return null;

  const amount = Number(formData.loan_amount || formData.avgMonthlyRevenue || 0);
  const avgMonthlyRevenue = Number(formData.avgMonthlyRevenue || formData.monthly_revenue);
  const yearsInBusiness = Number(formData.yearsInBusiness);
  const pipelineConfig = await getBorrowerPipelineConfig();
  const initialStageId = pipelineConfig.stageByLabel[normalizeStageLabel('Application Received')];
  const dealTypeOptions = await getDealTypeOptions();
  const resolvedDealType = resolveDealTypeValue(dealTypeOptions, BORROWER_DEAL_TYPE);
  const parsedBrandId = Number.parseInt(BORROWER_BRAND_ID, 10);
  const resolvedBrandId = Number.isFinite(parsedBrandId) ? parsedBrandId : null;
  const properties = {
    dealname: `${formData.businessName || 'Commercial Lending Demo Application'} - ${formData.firstName || ''} ${formData.lastName || ''}`.trim(),
    amount: Number.isNaN(amount) ? undefined : amount,
    pipeline: pipelineConfig.pipelineId,
    ...(resolvedDealType ? { dealtype: resolvedDealType } : {}),
    ...(resolvedBrandId ? { hs_all_assigned_business_unit_ids: String(resolvedBrandId) } : {})
  };

  if (initialStageId) {
    properties.dealstage = initialStageId;
  }

  if (!Number.isNaN(avgMonthlyRevenue) && avgMonthlyRevenue > 0) {
    properties.stated_rev = avgMonthlyRevenue;
  }

  if (!Number.isNaN(yearsInBusiness) && yearsInBusiness >= 0) {
    properties.time_in_business_months = Math.round(yearsInBusiness * 12);
  }

  let deal = null;
  try {
    deal = await hubspotRequest('/crm/v3/objects/deals', {
      body: JSON.stringify({ properties })
    });
  } catch (error) {
    const hasOptionalProps = Boolean(properties.dealtype || properties.hs_all_assigned_business_unit_ids);
    if (!hasOptionalProps) {
      throw error;
    }
    console.warn('Deal creation failed with brand/type; retrying without optional fields:', error.message);
    const fallbackProperties = { ...properties };
    delete fallbackProperties.dealtype;
    delete fallbackProperties.hs_all_assigned_business_unit_ids;
    deal = await hubspotRequest('/crm/v3/objects/deals', {
      body: JSON.stringify({ properties: fallbackProperties })
    });
  }

  return deal;
}

async function getExistingDealId(contactId) {
  const deals = await getDealsForContact(contactId);
  return deals[0]?.id || null;
}

async function getDealsForContact(contactId, pipelineConfigOverride = null) {
  if (!contactId) return [];

  const pipelineConfig = pipelineConfigOverride || await getBorrowerPipelineConfig();
  const response = await hubspotRequest('/crm/v3/objects/deals/search', {
    body: JSON.stringify({
      filterGroups: [
        {
          filters: [
            {
              propertyName: 'associations.contact',
              operator: 'EQ',
              value: contactId
            }
          ]
        }
      ],
      properties: [
        'dealname',
        'dealstage',
        'amount',
        'pipeline',
        'hs_lastmodifieddate',
        'createdate',
        'stated_rev',
        'verified_rev',
        'preapproval_amount',
        'time_in_business_months'
      ],
      sorts: [{ propertyName: 'hs_lastmodifieddate', direction: 'DESCENDING' }],
      limit: 100
    })
  });

  const deals = (response?.results || []).map((deal) => ({
    id: deal.id,
    name: deal.properties?.dealname,
    stage: deal.properties?.dealstage,
    amount: deal.properties?.amount,
    pipeline: deal.properties?.pipeline,
    stageLabel: pipelineConfig.stageLabelById[deal.properties?.dealstage] || null,
    statedRev: deal.properties?.stated_rev,
    verifiedRev: deal.properties?.verified_rev,
    preapprovalAmount: deal.properties?.preapproval_amount,
    timeInBusinessMonths: deal.properties?.time_in_business_months,
    createdAt: deal.properties?.createdate,
    updatedAt: deal.properties?.hs_lastmodifieddate
  }));

  if (!pipelineConfig.allowedStageIds.length) {
    console.warn('Borrower pipeline stages not resolved; returning no deals.');
    return [];
  }

  const filteredDeals = deals.filter(
    (deal) =>
      deal.pipeline === pipelineConfig.pipelineId &&
      pipelineConfig.allowedStageIds.includes(deal.stage)
  );

  await updatePreapprovals(filteredDeals);
  return filteredDeals;
}

export async function fetchDealDetails(dealId) {
  if (!dealId) return null;

  try {
    const data = await hubspotGet(
      `/crm/v3/objects/deals/${dealId}`,
      '?properties=dealname,dealstage,amount,pipeline,hs_lastmodifieddate,createdate,stated_rev,verified_rev,preapproval_amount,time_in_business_months'
    );
    const pipelineConfig = await getBorrowerPipelineConfig();
    return {
      id: dealId,
      name: data.properties?.dealname,
      stage: data.properties?.dealstage,
      amount: data.properties?.amount,
      pipeline: data.properties?.pipeline,
      stageLabel: pipelineConfig.stageLabelById[data.properties?.dealstage] || null,
      statedRev: data.properties?.stated_rev,
      verifiedRev: data.properties?.verified_rev,
      preapprovalAmount: data.properties?.preapproval_amount,
      timeInBusinessMonths: data.properties?.time_in_business_months,
      createdAt: data.properties?.createdate,
      updatedAt: data.properties?.hs_lastmodifieddate
    };
  } catch (error) {
    console.error('Failed to fetch deal details:', error);
    return null;
  }
}

async function updatePreapprovals(deals) {
  for (const deal of deals) {
    try {
      const preapproval = await requestPreapprovalAmount({
        dealId: deal.id,
        verifiedRev: toNumber(deal.verifiedRev),
        statedRev: toNumber(deal.statedRev),
        timeInBusinessMonths: toNumber(deal.timeInBusinessMonths),
        requestedAmount: toNumber(deal.amount)
      });

      if (preapproval == null) {
        continue;
      }

      const current = toNumber(deal.preapprovalAmount);
      if (current === preapproval) {
        continue;
      }

      await hubspotRequest(`/crm/v3/objects/deals/${deal.id}`, {
        body: JSON.stringify({
          properties: {
            preapproval_amount: preapproval
          }
        })
      });

      deal.preapprovalAmount = preapproval;
    } catch (error) {
      console.error('Preapproval update failed', { dealId: deal.id, error: error.message });
    }
  }
}

function toNumber(value) {
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

export async function getDealsByEmail(email) {
  const contact = await findContactByEmail(email);
  if (!contact) return { contactId: null, deals: [] };

  const pipelineConfig = await getBorrowerPipelineConfig();
  const deals = await getDealsForContact(contact.id, pipelineConfig);
  return {
    contactId: contact.id,
    deals,
    pipelineResolved: pipelineConfig.allowedStageIds.length > 0,
    pipelineId: pipelineConfig.pipelineId
  };
}

async function getCompanyForContact(contactId) {
  if (!contactId) return null;

  try {
    const response = await hubspotRequest('/crm/v3/objects/contacts/search', {
      body: JSON.stringify({
        filterGroups: [
          {
            filters: [
              {
                propertyName: 'hs_object_id',
                operator: 'EQ',
                value: contactId
              }
            ]
          }
        ],
        properties: ['hs_object_id', 'firstname', 'lastname'],
        limit: 1
      })
    });

    const contact = response?.results?.[0];
    if (!contact?.id) return null;

    // Get associated companies for this contact
    const companiesResponse = await hubspotGet(
      `/crm/v4/objects/contacts/${contact.id}/associations/companies`
    );

    const firstCompany = companiesResponse?.results?.[0];
    return firstCompany?.id || null;
  } catch (error) {
    console.error('Failed to get company for contact:', error);
    return null;
  }
}

export async function createFundingRequestForEmail(email, payload) {
  const contact = await findContactByEmail(email);
  if (!contact) {
    throw new Error('Contact not found. Please submit the main application first.');
  }

  // Fetch the company associated with this contact
  const companyId = await getCompanyForContact(contact.id);

  const deal = await createDeal(contact.id, companyId, payload);

  // Associate the newly created deal with the contact and company
  await associateDeal(deal.id, contact.id, companyId);

  const details = await fetchDealDetails(deal.id);
  return details;
}

async function uploadFileToHubspot({ fileName, mimeType, buffer }) {
  const token = process.env.HUBSPOT_ACCESS_TOKEN;
  const folderPath = process.env.HUBSPOT_FILE_FOLDER_PATH || '/commercial-lending-borrower-uploads';

  const formData = new FormData();
  formData.append('file', buffer, {
    filename: fileName,
    contentType: mimeType || 'application/octet-stream'
  });
  formData.append(
    'options',
    JSON.stringify({
      access: 'PRIVATE',
      overwrite: false,
      duplicateValidationStrategy: 'NONE',
      duplicateValidationScope: 'EXACT_FOLDER'
    })
  );
  formData.append('folderPath', folderPath);

  const uploadHeaders = {
    ...formData.getHeaders(),
    Authorization: `Bearer ${token}`
  };

  const response = await fetch(`${HUBSPOT_BASE_URL}/files/v3/files`, {
    method: 'POST',
    headers: uploadHeaders,
    body: formData
  });

  const data = await response.json();
  if (!response.ok) {
    console.error('HubSpot file upload failed', response.status, data);
    throw new Error(data?.message || 'Failed to upload file to HubSpot.');
  }

  await ensureFilePrivate(data?.id);
  return data;
}

async function createNoteWithAttachment({ taskId, fileId, fileName, dealId, email }) {
  const notePayload = {
    properties: {
      hs_timestamp: new Date().toISOString(),
      hs_note_body: `Task ${taskId} document uploaded (${fileName}) by ${email || 'borrower'}.`,
      hs_attachment_ids: fileId
    },
    associations: dealId
      ? [
          {
            to: { id: String(dealId) },
            types: [
              {
                associationCategory: 'HUBSPOT_DEFINED',
                associationTypeId: 214
              }
            ]
          }
        ]
      : []
  };

  const note = await hubspotRequest('/crm/v3/objects/notes', {
    body: JSON.stringify(notePayload)
  });

  return note;
}

export { createNoteWithAttachment };

export async function uploadTaskDocumentToHubspot({
  taskId,
  fileName,
  fileType,
  dealId,
  email,
  externalUrl
}) {
  if (!dealId) {
    throw new Error('Deal ID is required to upload documents.');
  }

  console.log('[HubSpot Upload] start', { taskId, fileName, fileType, dealId, email });

  const importResult = await importFileViaUrl({
    fileName,
    mimeType: fileType,
    externalUrl
  });

  console.log('[HubSpot Upload] scheduled import', {
    taskId,
    importTaskId: importResult.taskId,
    statusUrl: importResult.statusUrl
  });

  return {
    taskId,
    importTaskId: importResult.taskId,
    statusUrl: importResult.statusUrl,
    dealId,
    fileName,
    fileType,
    email
  };
}

/**
 * Delete contacts by email addresses (for testing/cleanup)
 * Also searches for emails starting with "qa+upload" and names containing "delete"
 * Also deletes associated companies and deals
 * @param {string[]} emails - Array of email addresses to delete
 */
export async function searchContactsByEmail(email) {
  if (!email) return [];
  const response = await hubspotRequest('/crm/v3/objects/contacts/search', {
    body: JSON.stringify({
      filterGroups: [
        {
          filters: [
            {
              propertyName: 'email',
              operator: 'EQ',
              value: email
            }
          ]
        }
      ],
      properties: ['email', 'firstname', 'lastname']
    })
  });

  return response?.results || [];
}

export async function fetchAllContacts(properties = ['email', 'firstname', 'lastname']) {
  let allContacts = [];
  let after = undefined;
  let hasMore = true;
  const propertyList = properties.join(',');

  while (hasMore) {
    const query = after
      ? `?limit=100&properties=${propertyList}&after=${after}`
      : `?limit=100&properties=${propertyList}`;
    const data = await hubspotGet('/crm/v3/objects/contacts', query);

    if (data?.results) {
      allContacts = allContacts.concat(data.results);
    }

    after = data.paging?.next?.after;
    hasMore = Boolean(after);
  }

  return allContacts;
}

export async function fetchAssociatedDeals(contactId) {
  if (!contactId) return [];
  const data = await hubspotGet(`/crm/v4/objects/contacts/${contactId}/associations/deals`);
  return data?.results || [];
}

export async function fetchAssociatedCompanies(contactId) {
  if (!contactId) return [];
  const data = await hubspotGet(`/crm/v4/objects/contacts/${contactId}/associations/companies`);
  return data?.results || [];
}

export async function deleteDealById(dealId) {
  if (!dealId) return false;
  const response = await fetch(`${HUBSPOT_BASE_URL}/crm/v3/objects/deals/${dealId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${process.env.HUBSPOT_ACCESS_TOKEN}`
    }
  });
  return response.ok || response.status === 404;
}

export async function deleteCompanyById(companyId) {
  if (!companyId) return false;
  const response = await fetch(`${HUBSPOT_BASE_URL}/crm/v3/objects/companies/${companyId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${process.env.HUBSPOT_ACCESS_TOKEN}`
    }
  });
  return response.ok || response.status === 404;
}

export async function deleteContactById(contactId) {
  if (!contactId) return false;
  const response = await fetch(`${HUBSPOT_BASE_URL}/crm/v3/objects/contacts/${contactId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${process.env.HUBSPOT_ACCESS_TOKEN}`
    }
  });
  return response.ok || response.status === 404;
}

/**
 * Test endpoint to manually associate a deal with a contact/company
 * Used for debugging deal association issues
 */
export async function testAssociateDeal(dealId, contactId, companyId) {
  console.log('[testAssociateDeal] Testing association with:', { dealId, contactId, companyId });

  try {
    await associateDeal(dealId, contactId, companyId);
    return {
      success: true,
      message: `Successfully associated deal ${dealId} with contact ${contactId}${companyId ? ` and company ${companyId}` : ''}`,
      dealId,
      contactId,
      companyId
    };
  } catch (error) {
    console.error('[testAssociateDeal] Association failed:', error.message);
    throw error;
  }
}
