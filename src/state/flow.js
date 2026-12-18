// The borrower journey: five steps the borrower sees, and the screens inside them.

export const STEPS = [
  { id: 'you', label: 'You', title: 'Verify it’s you', blurb: 'A text message confirms who you are. We look up the rest.', time: '1 min' },
  { id: 'business', label: 'Business', title: 'Confirm your business', blurb: 'We find your business records. You confirm them and tell us what you need.', time: '1 min' },
  { id: 'banking', label: 'Banking', title: 'Connect your bank', blurb: 'A secure, read-only connection replaces months of bank statements.', time: '1 min' },
  { id: 'documents', label: 'Documents', title: 'Only what’s missing', blurb: 'If we still need something, our AI reads it so you don’t have to retype it.', time: '0–2 min' },
  { id: 'funding', label: 'Funding', title: 'Get funded', blurb: 'See offers built for your business, choose one, and get funds deposited.', time: '1 min' },
]

export const SCREENS = [
  { id: 'overview', step: -1 },
  { id: 'role', step: 0 },
  { id: 'phone', step: 0 },
  { id: 'identity', step: 0 },
  { id: 'business', step: 1 },
  { id: 'business-confirm', step: 1 },
  { id: 'needs', step: 1 },
  { id: 'bank', step: 2 },
  { id: 'bank-summary', step: 2 },
  { id: 'questions', step: 2 },
  { id: 'documents', step: 3 },
  { id: 'review', step: 4 },
  { id: 'decision', step: 4 },
  { id: 'funding', step: 4 },
]

export const screenIndex = (id) => SCREENS.findIndex((s) => s.id === id)
export const stepOf = (id) => SCREENS[screenIndex(id)]?.step ?? -1
export const firstScreenOfStep = (step) => SCREENS.find((s) => s.step === step)?.id
