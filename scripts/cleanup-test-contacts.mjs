#!/usr/bin/env node
import path from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'
import {
  searchContactsByEmail,
  fetchAllContacts,
  fetchAssociatedDeals,
  fetchAssociatedCompanies,
  deleteDealById,
  deleteCompanyById,
  deleteContactById
} from '../server/hubspotClient.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
dotenv.config({ path: path.resolve(__dirname, '../.env.local') })
dotenv.config()

const emails = process.argv.slice(2)

const targets = emails.filter(Boolean)
const stats = {
  deletedContacts: 0,
  deletedCompanies: 0,
  deletedDeals: 0,
  notFound: 0
}

async function deleteAssociatedObjects(contactId) {
  const deals = await fetchAssociatedDeals(contactId)
  for (const assoc of deals) {
    const deleted = await deleteDealById(assoc.toObjectId)
    if (deleted) stats.deletedDeals += 1
  }

  const companies = await fetchAssociatedCompanies(contactId)
  for (const assoc of companies) {
    const deleted = await deleteCompanyById(assoc.toObjectId)
    if (deleted) stats.deletedCompanies += 1
  }
}

async function deleteContactAndAssociations(contact) {
  await deleteAssociatedObjects(contact.id)
  const deleted = await deleteContactById(contact.id)
  if (deleted) stats.deletedContacts += 1
  return deleted
}

console.log(`🧹 Cleaning up ${targets.length} contact(s) and associated companies/deals...`)

for (const email of targets) {
  try {
    const results = await searchContactsByEmail(email)
    if (!results.length) {
      console.log(`  ⊘ Not found: ${email}`)
      stats.notFound += 1
      continue
    }

    for (const contact of results) {
      const name = `${contact.properties?.firstname || ''} ${contact.properties?.lastname || ''}`.trim() || email
      await deleteContactAndAssociations(contact)
      console.log(`  ✓ Deleted contact: ${name}`)
    }
  } catch (error) {
    console.error(`  ✗ Error deleting ${email}:`, error.message)
  }
}

console.log('\n🔍 Fetching all contacts to find test patterns...')
try {
  const allContacts = await fetchAllContacts(['email', 'firstname', 'lastname'])
  console.log(`Fetched ${allContacts.length} total contacts`)

  // Filter for test patterns: email contains "qa+upload" OR firstname/lastname contains "delete"
  const testContacts = allContacts.filter((contact) => {
    const email = contact.properties?.email || ''
    const firstname = (contact.properties?.firstname || '').toLowerCase()
    const lastname = (contact.properties?.lastname || '').toLowerCase()

    return (
      email.includes('qa+upload') ||
      firstname.includes('delete') ||
      lastname.includes('delete')
    )
  })

  console.log(`Found ${testContacts.length} test contacts to delete\n`)

  for (const contact of testContacts) {
    const name = `${contact.properties?.firstname || ''} ${contact.properties?.lastname || ''}`.trim() || contact.properties?.email
    const deleted = await deleteContactAndAssociations(contact)
    if (deleted) {
      console.log(`  ✓ Deleted test contact: ${name} (${contact.properties?.email || 'unknown'})`)
    } else {
      console.error(`  ✗ Failed to delete: ${name} (${contact.properties?.email || 'unknown'})`)
    }
  }
} catch (error) {
  console.error('  ✗ Error fetching/filtering contacts:', error.message)
}

console.log(`\n✅ Cleanup complete:`)
console.log(`   Contacts deleted: ${stats.deletedContacts}`)
console.log(`   Companies deleted: ${stats.deletedCompanies}`)
console.log(`   Deals deleted: ${stats.deletedDeals}`)
console.log(`   Not found: ${stats.notFound}`)
