import { tenureLabel, monthsBetween, formatDate, formatPhone } from '@/lib/format'

// Every value in the application carries where it came from.
//   verified  — retrieved from a third-party source of record
//   extracted — read from a document by AI
//   provided  — entered or corrected by the borrower
export const src = (value, source, via) => ({ value, source, via })

export function identityFields(s) {
  const a = s.applicant
  return {
    firstName: src(a.firstName, 'verified', 'Prove (simulated)'),
    lastName: src(a.lastName, 'verified', 'Prove (simulated)'),
    dob: src(a.dobDisplay, 'verified', 'Prove (simulated)'),
    address: src(a.address, 'verified', 'Prove (simulated)'),
    email: src(a.email, 'verified', 'Prove (simulated)'),
    phone: src(formatPhone(a.phone), 'verified', 'SMS code'),
  }
}

export function businessFields(s) {
  const b = s.business
  const tib = monthsBetween(b.established)
  return {
    legalName: src(b.legalName, 'verified', 'Secretary of State'),
    dba: src(b.dba, 'verified', 'County DBA filing'),
    ein: src(b.ein, 'verified', 'IRS EIN match'),
    entityType: src(b.entityType, 'verified', 'Secretary of State'),
    stateOfFormation: src(b.stateOfFormation, 'verified', 'Secretary of State'),
    established: src(`${formatDate(b.established)} · ${tenureLabel(tib)}`, 'verified', 'Secretary of State'),
    status: src(b.status, 'verified', 'Secretary of State'),
    address: src(b.address, 'verified', 'Secretary of State'),
    industry: src(b.industry, 'verified', 'Business data provider'),
    naics: src(b.naics, 'verified', 'Business data provider'),
    employees: src(String(b.employees), 'verified', 'Business data provider'),
    owners: src(b.owners.map((o) => `${o.name} (${o.pct}%)`).join(' · '), 'verified', 'Ownership registry'),
  }
}

export const IDENTITY_LABELS = {
  firstName: 'First name',
  lastName: 'Last name',
  dob: 'Date of birth',
  address: 'Home address',
  email: 'Email',
  phone: 'Mobile',
}

export const BUSINESS_LABELS = {
  legalName: 'Legal name',
  dba: 'Doing business as',
  ein: 'EIN',
  entityType: 'Entity type',
  stateOfFormation: 'State of formation',
  established: 'Established',
  status: 'Registration status',
  address: 'Business address',
  industry: 'Industry',
  naics: 'NAICS code',
  employees: 'Employees',
  owners: 'Owners',
}

export const PURPOSES = [
  { value: 'working_capital', label: 'Working capital' },
  { value: 'equipment', label: 'Equipment' },
  { value: 'expansion', label: 'Expansion' },
  { value: 'inventory', label: 'Inventory' },
  { value: 'hiring', label: 'Hiring' },
  { value: 'refinance', label: 'Refinance debt' },
]

export const TIMELINES = [
  { value: 'asap', label: 'As soon as possible' },
  { value: '30_days', label: 'Within 30 days' },
  { value: '90_days', label: 'In 1–3 months' },
  { value: 'exploring', label: 'Just exploring' },
]

export const STRUCTURES = [
  { value: 'term', label: 'Term loan', hint: 'Lump sum, fixed payments' },
  { value: 'loc', label: 'Line of credit', hint: 'Draw as needed' },
  { value: 'unsure', label: 'Not sure', hint: 'Recommend one for me' },
]

export const labelOf = (list, v) => list.find((x) => x.value === v)?.label ?? v
