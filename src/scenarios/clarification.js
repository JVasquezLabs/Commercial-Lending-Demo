// Scenario 2 — seasonal business that needs clarification and documents.
// Every person, business, bank and lender here is fictional.

const months = ['2025-12', '2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11']
const deposits = [52400, 41300, 47900, 96200, 148600, 176100, 182400, 171300, 164800, 139500, 104200, 70900]
const balances = [38200, 21400, 9600, 24800, 47300, 71200, 88400, 96100, 104300, 98200, 82500, 61300]

export default {
  id: 'clarification',
  order: 2,
  label: 'Needs clarification',
  summary: 'Seasonal landscaper with an existing lender and books that don’t match deposits.',
  expect: ['Two adaptive questions', 'Two documents + a discrepancy to resolve', 'Prequalified with conditions'],
  accent: 'amber',

  applicant: {
    firstName: 'Marcus',
    lastName: 'Reed',
    phone: '5550104419',
    email: 'marcus@summitridge.example',
    dobDisplay: '•• / •• / 1979',
    address: '4870 W 38th Ave, Denver, CO 80212',
    ssnLast4: '9021',
    ownershipPct: 100,
    title: 'Owner & President',
  },

  business: {
    legalName: 'Summit Ridge Landscaping Inc.',
    dba: 'Summit Ridge Outdoor',
    ein: '84-2950731',
    entityType: 'S Corporation',
    taxForm: '1120-S',
    stateOfFormation: 'Colorado',
    established: '2016-05-02',
    status: 'Active — good standing',
    address: '7300 Pecos St, Unit B, Denver, CO 80221',
    industry: 'Landscaping services',
    naics: '561730 · Landscaping Services',
    employees: 22,
    website: 'summitridge.example',
    owners: [{ name: 'Marcus Reed', pct: 100 }],
    lookalike: { name: 'Summit Ridge Property Group', location: 'Boulder, CO', established: '2021' },
  },

  needs: { amount: 150000, purpose: 'working_capital', timeline: '30_days', structure: 'unsure' },

  credit: { score: 701, bureau: 'Synthetic bureau', utilization: 0.41, derogatories: 0, inquiries6mo: 3, businessScore: 68 },

  // Plaid Sandbox custom test user (create once in the Plaid Dashboard; see plaid/README.md)
  plaidUsername: 'cld_summitridge',

  banking: {
    institution: { id: 'summit-national', name: 'Summit National Bank' },
    accounts: [{ id: 'chk', name: 'Operating Checking', mask: '7730', type: 'checking', balance: 58740 }],
    priorBalance: 44100,
    months: months.map((m, i) => ({ month: m, deposits: deposits[i], endBalance: balances[i] })),
    opex: { fixed: 32000, ratio: 0.56 },
    transactionCount: 1913,
    recurring: [
      {
        id: 'northgate',
        merchant: 'NORTHGATE CAPITAL ACH DEBIT',
        displayName: 'Northgate Capital',
        category: 'lender',
        ambiguous: true,
        cadence: 'weekly',
        amount: 1850,
        firstSeen: '2026-05-04',
        payments: 33,
      },
      {
        id: 'alpine',
        merchant: 'ALPINE TRUCK FINANCE',
        displayName: 'Alpine Truck Finance',
        category: 'lender',
        ambiguous: false,
        kind: 'equipment',
        cadence: 'monthly',
        amount: 1240,
        firstSeen: '2024-09-01',
        payments: 27,
      },
      { id: 'payroll', merchant: 'ADP PAYROLL', category: 'payroll', cadence: 'biweekly', amount: 18400 },
      { id: 'supplier', merchant: 'FRONT RANGE NURSERY SUPPLY', category: 'supplier', cadence: 'monthly', amount: 9800 },
    ],
    nsf: {
      count90d: 1,
      fees: 36,
      events: [{ date: '2026-11-14', desc: 'OVERDRAFT ITEM FEE', amount: -36 }],
    },
    transactions: [
      { date: '2026-12-16', desc: 'ACH CREDIT — CHERRY CREEK HOA', amount: 6200, category: 'Customer payment' },
      { date: '2026-12-15', desc: 'NORTHGATE CAPITAL ACH DEBIT', amount: -1850, category: 'Loan payment', flag: 'lender' },
      { date: '2026-12-12', desc: 'ADP PAYROLL', amount: -18400, category: 'Payroll' },
      { date: '2026-12-10', desc: 'SQUARE DEPOSIT', amount: 3912.4, category: 'Card sales' },
      { date: '2026-12-08', desc: 'NORTHGATE CAPITAL ACH DEBIT', amount: -1850, category: 'Loan payment', flag: 'lender' },
      { date: '2026-12-05', desc: 'MOBILE DEPOSIT', amount: 4480, category: 'Customer payment' },
      { date: '2026-12-01', desc: 'ALPINE TRUCK FINANCE', amount: -1240, category: 'Equipment loan' },
      { date: '2026-12-01', desc: 'NORTHGATE CAPITAL ACH DEBIT', amount: -1850, category: 'Loan payment', flag: 'lender' },
      { date: '2026-11-14', desc: 'OVERDRAFT ITEM FEE', amount: -36, category: 'Bank fee', flag: 'nsf' },
    ],
  },

  documents: [
    {
      id: 'c-debt',
      fileName: 'SummitRidge_Debt_Schedule.xlsx',
      title: 'Business debt schedule',
      pages: 1,
      size: '48 KB',
      type: 'debt_schedule',
      classification: { label: 'Business debt schedule', detail: '2 obligations listed · prepared Dec 2026', confidence: 0.94 },
      fields: [
        { key: 'northgate', label: 'Northgate Capital — balance', value: 38400, format: 'money', ref: 'Row 1 · term loan, matures May 2027' },
        { key: 'northgatePmt', label: 'Northgate Capital — payment', value: '$1,850 weekly', ref: 'Row 1' },
        { key: 'alpine', label: 'Alpine Truck Finance — balance', value: 22900, format: 'money', ref: 'Row 2 · vehicle loan, matures Aug 2028' },
        { key: 'alpinePmt', label: 'Alpine Truck Finance — payment', value: '$1,240 monthly', ref: 'Row 2' },
      ],
      validations: [
        { status: 'pass', label: 'Payments match recurring debits found in your bank data', detail: 'Northgate $1,850 weekly · Alpine $1,240 monthly' },
        { status: 'pass', label: 'No undisclosed lender payments detected' },
      ],
      discrepancies: [],
      fills: [
        { label: 'Existing debt balance', value: 61300, format: 'money' },
        { label: 'Existing debt service', value: 9257, format: 'money', suffix: '/mo' },
      ],
    },
    {
      id: 'c-pnl',
      fileName: 'SummitRidge_PnL_Jan-Nov_2026.pdf',
      title: 'Profit & loss, Jan–Nov 2026',
      pages: 4,
      size: '420 KB',
      type: 'pnl',
      classification: { label: 'Profit & loss statement', detail: 'Jan 1 – Nov 30, 2026 · accrual basis', confidence: 0.97 },
      fields: [
        { key: 'revenue', label: 'Revenue (YTD)', value: 1430800, format: 'money', ref: 'p.1, Total income' },
        { key: 'cogs', label: 'Cost of services', value: 702400, format: 'money', ref: 'p.1' },
        { key: 'netIncome', label: 'Net income (YTD)', value: 176300, format: 'money', ref: 'p.3, Net income' },
        { key: 'peak', label: 'Peak month', value: 'June — $191,200', ref: 'p.4, monthly detail' },
      ],
      validations: [
        { status: 'pass', label: 'Business name and period match application' },
        { status: 'pass', label: 'Seasonal pattern matches bank deposits (peak Apr–Aug)' },
        { status: 'warn', label: 'Revenue is 6.5% higher than deposits into your connected account' },
      ],
      discrepancies: [
        {
          id: 'revenue-gap',
          title: 'Revenue doesn’t match your deposits',
          detail: 'Your P&L reports $87,600 more revenue than was deposited into your connected account for the same period.',
          compare: [
            { label: 'P&L revenue, Jan–Nov', value: 1430800, source: 'extracted', via: 'P&L, p.1' },
            { label: 'Bank deposits, Jan–Nov', value: 1343200, source: 'verified', via: 'Bank connection' },
          ],
          question: 'What explains the difference?',
          options: [
            { value: 'accrual', label: 'Revenue is booked when invoiced, not when paid', effect: 'We’ll size your offer on bank-verified deposits.' },
            { value: 'second_account', label: 'Some customers pay into another account', effect: 'We’ll ask to verify the second account before funding.' },
            { value: 'unsure', label: 'Not sure — I’ll check with my accountant', effect: 'We’ll add an accountant reconciliation to your conditions.' },
          ],
        },
      ],
      fills: [
        { label: 'Revenue YTD 2026 (books)', value: 1430800, format: 'money' },
        { label: 'Net income YTD 2026', value: 176300, format: 'money' },
      ],
    },
    {
      id: 'c-1040',
      fileName: 'Reed_2025_Form1040.pdf',
      title: '2025 Personal tax return (Form 1040)',
      pages: 18,
      size: '1.6 MB',
      type: 'tax_return_personal',
      classification: { label: 'IRS Form 1040 — U.S. Individual Income Tax Return', detail: 'Tax year 2025 · personal return', confidence: 0.99 },
      fields: [],
      validations: [],
      discrepancies: [],
      fills: [],
    },
    {
      id: 'c-1120s',
      fileName: 'SummitRidge_2025_Form1120S.pdf',
      title: '2025 Business tax return (Form 1120-S)',
      pages: 26,
      size: '2.1 MB',
      type: 'tax_return_business',
      classification: { label: 'IRS Form 1120-S — U.S. Income Tax Return for an S Corporation', detail: 'Tax year 2025', confidence: 0.98 },
      fields: [
        { key: 'grossReceipts', label: 'Gross receipts (2025)', value: 1372500, format: 'money', ref: 'Form 1120-S, line 1c' },
        { key: 'netIncome', label: 'Ordinary business income', value: 158200, format: 'money', ref: 'Form 1120-S, line 21' },
      ],
      validations: [
        { status: 'pass', label: 'EIN matches IRS-verified business record' },
        { status: 'pass', label: 'Revenue consistent with bank deposits' },
      ],
      discrepancies: [],
      fills: [{ label: 'Annual revenue (2025, filed)', value: 1372500, format: 'money' }],
    },
  ],

  defaultAnswers: { 'lender-northgate': 'term_loan', seasonal: 'yes', 'revenue-gap': 'accrual' },
}
