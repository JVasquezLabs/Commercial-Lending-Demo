// Scenario 3 — young business that doesn't meet the simulated eligibility criteria.
// Every person, business, bank and lender here is fictional.

const months = ['2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11']
const deposits = [9800, 16200, 19400, 17100, 15900, 14200, 13600, 12900]
const balances = [8200, 6100, 5400, 3900, 2100, 1400, 620, 910]

export default {
  id: 'ineligible',
  order: 3,
  label: 'Not eligible yet',
  summary: 'Eight-month-old boutique with declining sales, returned items and a daily cash advance.',
  expect: ['Questions about a cash advance and returned items', 'No documents requested', 'Clear decline with a path forward'],
  accent: 'rose',

  applicant: {
    firstName: 'Jordan',
    lastName: 'Ellis',
    phone: '5550107763',
    email: 'jordan@bloomandivy.example',
    dobDisplay: '•• / •• / 1994',
    address: '1608 Kenwood Ave, Austin, TX 78704',
    ssnLast4: '3358',
    ownershipPct: 100,
    title: 'Founder',
  },

  business: {
    legalName: 'Bloom & Ivy Boutique LLC',
    dba: 'Bloom & Ivy',
    ein: '88-6120473',
    entityType: 'Limited Liability Company (single-member)',
    taxForm: 'Schedule C',
    stateOfFormation: 'Texas',
    established: '2026-04-06',
    status: 'Active — good standing',
    address: '1415 S Congress Ave, Suite 120, Austin, TX 78704',
    industry: 'Clothing & accessories retail',
    naics: '448150 · Clothing Accessories Stores',
    employees: 3,
    website: 'bloomandivy.example',
    owners: [{ name: 'Jordan Ellis', pct: 100 }],
    lookalike: { name: 'Bloom & Ivy Florals', location: 'San Antonio, TX', established: '2015' },
  },

  needs: { amount: 75000, purpose: 'inventory', timeline: 'asap', structure: 'unsure' },

  credit: { score: 596, bureau: 'Synthetic bureau', utilization: 0.87, derogatories: 1, inquiries6mo: 6, businessScore: null },

  // Plaid Sandbox custom test user (create once in the Plaid Dashboard; see plaid/README.md)
  plaidUsername: 'cld_bloomivy',

  banking: {
    institution: { id: 'lone-star', name: 'Lone Star Community Bank' },
    accounts: [{ id: 'chk', name: 'Business Checking', mask: '2209', type: 'checking', balance: 1184 }],
    priorBalance: 3000,
    months: months.map((m, i) => ({ month: m, deposits: deposits[i], endBalance: balances[i] })),
    opex: { fixed: 6500, ratio: 0.75 },
    transactionCount: 1127,
    recurring: [
      {
        id: 'rapidline',
        merchant: 'RAPIDLINE ADVANCE DAILY DEBIT',
        displayName: 'Rapidline Advance',
        category: 'lender',
        ambiguous: true,
        cadence: 'daily',
        amount: 145,
        firstSeen: '2026-08-10',
        payments: 92,
      },
      { id: 'rent', merchant: 'SOCO RETAIL PARTNERS', category: 'rent', cadence: 'monthly', amount: 4200 },
      { id: 'supplier', merchant: 'LAUREL APPAREL WHOLESALE', category: 'supplier', cadence: 'monthly', amount: 5100 },
    ],
    nsf: {
      count90d: 5,
      fees: 175,
      events: [
        { date: '2026-12-09', desc: 'RETURNED ITEM FEE — RAPIDLINE ADVANCE', amount: -35 },
        { date: '2026-11-24', desc: 'NSF FEE', amount: -35 },
        { date: '2026-11-03', desc: 'OVERDRAFT ITEM FEE', amount: -35 },
        { date: '2026-10-17', desc: 'RETURNED ITEM FEE — LAUREL APPAREL', amount: -35 },
        { date: '2026-09-29', desc: 'NSF FEE', amount: -35 },
      ],
    },
    transactions: [
      { date: '2026-12-17', desc: 'RAPIDLINE ADVANCE DAILY DEBIT', amount: -145, category: 'Cash advance', flag: 'lender' },
      { date: '2026-12-16', desc: 'SQUARE DEPOSIT', amount: 612.4, category: 'Card sales' },
      { date: '2026-12-16', desc: 'RAPIDLINE ADVANCE DAILY DEBIT', amount: -145, category: 'Cash advance', flag: 'lender' },
      { date: '2026-12-15', desc: 'ZELLE FROM J ELLIS', amount: 1500, category: 'Owner transfer' },
      { date: '2026-12-11', desc: 'SQUARE DEPOSIT', amount: 488.15, category: 'Card sales' },
      { date: '2026-12-09', desc: 'RETURNED ITEM FEE — RAPIDLINE ADVANCE', amount: -35, category: 'Bank fee', flag: 'nsf' },
      { date: '2026-12-01', desc: 'SOCO RETAIL PARTNERS', amount: -4200, category: 'Rent' },
    ],
  },

  documents: [],

  defaultAnswers: { 'lender-rapidline': 'mca', nsf: 'slow_sales' },
}
