// Scenario 1 — financially healthy business, straightforward prequalification.
// Every person, business, bank and lender here is fictional.

const months = ['2025-12', '2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11']
const deposits = [188200, 182600, 191400, 196800, 199100, 204700, 201300, 207900, 210400, 206200, 212800, 218500]
const balances = [148300, 141200, 152600, 158100, 161900, 169400, 166200, 172800, 178500, 175100, 183600, 191200]

export default {
  id: 'healthy',
  order: 1,
  label: 'Straightforward approval',
  summary: 'Established coffee roaster with steady growth and clean banking.',
  expect: ['No follow-up questions', 'One document (requests over $150K)', 'Approved with three offers'],
  accent: 'emerald',

  applicant: {
    firstName: 'Maya',
    lastName: 'Chen',
    phone: '5550102847',
    email: 'maya@harborline.example',
    dobDisplay: '•• / •• / 1986',
    address: '2214 SE Alder St, Portland, OR 97214',
    ssnLast4: '4417',
    ownershipPct: 60,
    title: 'Co-founder & CEO',
  },

  business: {
    legalName: 'Harborline Coffee Roasters LLC',
    dba: 'Harborline Coffee',
    ein: '93-4718206',
    entityType: 'Limited Liability Company (multi-member)',
    taxForm: '1065',
    stateOfFormation: 'Oregon',
    established: '2018-03-14',
    status: 'Active — good standing',
    address: '1180 SE Water Ave, Portland, OR 97214',
    industry: 'Coffee roasting & wholesale',
    naics: '311920 · Coffee and Tea Manufacturing',
    employees: 34,
    website: 'harborline.example',
    owners: [
      { name: 'Maya Chen', pct: 60 },
      { name: 'Daniel Ortiz', pct: 40 },
    ],
    lookalike: { name: 'Harborline Marine Supply Co.', location: 'Bellingham, WA', established: '2009' },
  },

  needs: { amount: 250000, purpose: 'equipment', timeline: '30_days', structure: 'term' },

  credit: { score: 768, bureau: 'Synthetic bureau', utilization: 0.18, derogatories: 0, inquiries6mo: 1, businessScore: 80 },

  // Plaid Sandbox custom test user (create once in the Plaid Dashboard; see plaid/README.md)
  plaidUsername: 'cld_harborline',

  banking: {
    institution: { id: 'first-harbor', name: 'First Harbor Bank' },
    accounts: [
      { id: 'chk', name: 'Business Checking', mask: '4821', type: 'checking', balance: 187420 },
      { id: 'sav', name: 'Business Savings', mask: '9035', type: 'savings', balance: 64000 },
    ],
    priorBalance: 139800,
    months: months.map((m, i) => ({ month: m, deposits: deposits[i], endBalance: balances[i] })),
    opex: { fixed: 0, ratio: 0.855 },
    transactionCount: 2846,
    recurring: [
      { id: 'payroll', merchant: 'GUSTO PAYROLL', category: 'payroll', cadence: 'biweekly', amount: 41850 },
      { id: 'rent', merchant: 'WATERFRONT PROPERTIES LLC', category: 'rent', cadence: 'monthly', amount: 14200 },
      { id: 'green', merchant: 'ANDES GREEN COFFEE IMPORT', category: 'supplier', cadence: 'monthly', amount: 38600 },
    ],
    nsf: { count90d: 0, fees: 0, events: [] },
    transactions: [
      { date: '2026-12-16', desc: 'STRIPE TRANSFER', amount: 11842.3, category: 'Card sales' },
      { date: '2026-12-15', desc: 'ACH CREDIT — NEW SEASONS MARKET', amount: 8420, category: 'Wholesale' },
      { date: '2026-12-15', desc: 'GUSTO PAYROLL', amount: -41850, category: 'Payroll' },
      { date: '2026-12-12', desc: 'ACH CREDIT — CASCADE CAFE GROUP', amount: 6315.5, category: 'Wholesale' },
      { date: '2026-12-11', desc: 'STRIPE TRANSFER', amount: 10294.88, category: 'Card sales' },
      { date: '2026-12-10', desc: 'ANDES GREEN COFFEE IMPORT', amount: -38600, category: 'Inventory' },
      { date: '2026-12-08', desc: 'PGE UTILITY PAYMENT', amount: -2184.12, category: 'Utilities' },
      { date: '2026-12-05', desc: 'SHOPIFY PAYOUT', amount: 4871.22, category: 'Online sales' },
      { date: '2026-12-01', desc: 'WATERFRONT PROPERTIES LLC', amount: -14200, category: 'Rent' },
    ],
  },

  documents: [
    {
      id: 'h-1065',
      fileName: 'Harborline_2025_Form1065.pdf',
      title: '2025 Business tax return (Form 1065)',
      pages: 31,
      size: '2.4 MB',
      type: 'tax_return_business',
      classification: { label: 'IRS Form 1065 — U.S. Return of Partnership Income', detail: 'Tax year 2025 · filed Mar 9, 2026', confidence: 0.98 },
      fields: [
        { key: 'grossReceipts', label: 'Gross receipts (2025)', value: 2318400, format: 'money', ref: 'Form 1065, line 1c' },
        { key: 'netIncome', label: 'Ordinary business income', value: 268900, format: 'money', ref: 'Form 1065, line 23' },
        { key: 'depreciation', label: 'Depreciation', value: 61200, format: 'money', ref: 'Form 1065, line 16c' },
        { key: 'interest', label: 'Interest expense', value: 4800, format: 'money', ref: 'Form 1065, line 15' },
        { key: 'ownersK1', label: 'Partners (Schedule K-1)', value: 'Maya Chen 60% · Daniel Ortiz 40%', ref: 'Schedule K-1 (×2)' },
      ],
      validations: [
        { status: 'pass', label: 'EIN matches IRS-verified business record' },
        { status: 'pass', label: 'Legal name matches Secretary of State filing' },
        { status: 'pass', label: 'Ownership matches verified owners (60% / 40%)' },
        { status: 'pass', label: 'Revenue consistent with bank deposits', detail: '2025 receipts $2.32M vs. trailing-12 deposits $2.42M (+4.4%, in line with growth trend)' },
      ],
      discrepancies: [],
      fills: [
        { label: 'Annual revenue (2025, filed)', value: 2318400, format: 'money' },
        { label: 'Net income (2025)', value: 268900, format: 'money' },
      ],
    },
    {
      id: 'h-pnl',
      fileName: 'Harborline_PnL_YTD_Nov2026.pdf',
      title: 'Profit & loss, Jan–Nov 2026',
      pages: 3,
      size: '310 KB',
      type: 'pnl',
      classification: { label: 'Profit & loss statement', detail: 'Jan 1 – Nov 30, 2026 · accrual basis', confidence: 0.96 },
      fields: [
        { key: 'revenue', label: 'Revenue (YTD)', value: 2242100, format: 'money', ref: 'p.1, Total income' },
        { key: 'netIncome', label: 'Net income (YTD)', value: 291400, format: 'money', ref: 'p.2, Net income' },
      ],
      validations: [{ status: 'pass', label: 'Revenue consistent with bank deposits (within 1%)' }],
      discrepancies: [],
      fills: [{ label: 'Revenue YTD 2026', value: 2242100, format: 'money' }],
    },
    {
      id: 'h-bs',
      fileName: 'Harborline_BalanceSheet_Nov2026.pdf',
      title: 'Balance sheet, Nov 30, 2026',
      pages: 2,
      size: '190 KB',
      type: 'balance_sheet',
      classification: { label: 'Balance sheet', detail: 'As of Nov 30, 2026', confidence: 0.95 },
      fields: [
        { key: 'assets', label: 'Total assets', value: 1184000, format: 'money', ref: 'p.1' },
        { key: 'liabilities', label: 'Total liabilities', value: 212500, format: 'money', ref: 'p.2' },
      ],
      validations: [{ status: 'pass', label: 'Cash balance matches connected accounts' }],
      discrepancies: [],
      fills: [{ label: 'Total assets', value: 1184000, format: 'money' }],
    },
  ],

  defaultAnswers: {},
}
