import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react'
import { getScenario, DEFAULT_SCENARIO, isVisibleScenario } from '@/scenarios'
import { analyzeBanking } from '@/engine/banking'
import { getQuestions } from '@/engine/questions'
import { getRequirements } from '@/engine/requirements'
import { underwrite } from '@/engine/underwriting'
import { monthsBetween } from '@/lib/format'
import { SCREENS, screenIndex } from './flow'
import { identityFields, businessFields } from './fields'

// Demo state persists in localStorage (survives refreshes, closed tabs and restarts)
// until someone presses "Reset demo".
const STORAGE_KEY = 'cld-demo-state-v1'

export function clearSavedDemo() {
  try {
    localStorage.removeItem(STORAGE_KEY)
    sessionStorage.removeItem(STORAGE_KEY) // earlier builds stored state per tab
  } catch {
    /* ignore */
  }
}

export function initialState(scenarioId = DEFAULT_SCENARIO, fast = false, bankMode = 'simulated', plaidAnalysis = false) {
  return {
    scenarioId,
    screen: 'overview',
    fast,
    bankMode, // 'simulated' | 'plaid'
    plaidAnalysis, // analyze Plaid's transactions instead of the scenario's numbers (live mode only)
    assetReport: null, // generated automatically after the bank connects; see services/assetReport.js
    role: 'owner', // applicants are assumed to be owners; ownership is confirmed against the registry
    tcpaConsent: false,
    phoneVerified: false,
    identity: null, // { fields, confirmed }
    business: null, // { fields, confirmed }
    needs: null, // { amount, purpose, timeline, structure }
    bank: null, // { institution, accountMask, accountName, live? }
    answers: {},
    docs: {}, // reqId -> { sampleId, status: 'accepted' | 'rejected', fromDevice }
    resolutions: {}, // discrepancyId -> option value
    creditConsent: false,
    decisionReady: false,
    offer: null, // { productId, amount }
    funded: null, // { signedAt, signer }
  }
}

// ── Derived data: everything the app "knows" is computed from state + scenario ──
export function derive(state) {
  const scenario = getScenario(state.scenarioId)
  const monthsInBusiness = monthsBetween(scenario.business.established)
  // Bank analysis comes from Plaid's transactions when that option produced usable data, otherwise from the scenario.
  const analysis = state.bank ? analyzeBanking(state.bank.plaidBanking || scenario.banking) : null
  const questions = getQuestions(analysis)
  const requirements = state.needs ? getRequirements({ scenario, analysis, answers: state.answers, needs: state.needs, monthsInBusiness }) : null
  const acceptedDocs = Object.values(state.docs)
    .filter((d) => d.status === 'accepted')
    .map((d) => scenario.documents.find((x) => x.id === d.sampleId))
    .filter(Boolean)
  const decision =
    state.decisionReady && analysis
      ? underwrite({
          scenario,
          analysis,
          needs: state.needs,
          answers: state.answers,
          resolutions: state.resolutions,
          monthsInBusiness,
          role: state.role,
          docTypes: acceptedDocs.map((d) => d.type),
        })
      : null
  const firstName = state.identity?.fields.firstName.value || null
  return { scenario, monthsInBusiness, analysis, questions, requirements, acceptedDocs, decision, firstName }
}

function applies(screenId, state) {
  const d = derive(state)
  if (screenId === 'questions') return d.questions.length > 0
  if (screenId === 'funding') return !!d.decision && d.decision.status !== 'declined'
  return true
}

function nextScreen(state) {
  for (let i = screenIndex(state.screen) + 1; i < SCREENS.length; i += 1) {
    if (applies(SCREENS[i].id, state)) return SCREENS[i].id
  }
  return state.screen
}

function prevScreen(state) {
  for (let i = screenIndex(state.screen) - 1; i >= 0; i -= 1) {
    if (applies(SCREENS[i].id, state)) return SCREENS[i].id
  }
  return state.screen
}

// Fill in everything a borrower would have done before `target`, using scenario defaults.
// Lets a presenter jump straight to any step from the demo panel.
function completeScreen(state, id) {
  const s = getScenario(state.scenarioId)
  switch (id) {
    case 'phone':
      return { ...state, phoneVerified: true }
    case 'identity':
      return { ...state, identity: { fields: identityFields(s), confirmed: true } }
    case 'business':
      return { ...state, business: { fields: businessFields(s), confirmed: false } }
    case 'business-confirm':
      return { ...state, business: { ...state.business, confirmed: true } }
    case 'needs':
      return { ...state, needs: { ...s.needs } }
    case 'bank': {
      const acct = s.banking.accounts[0]
      return { ...state, bank: { institution: s.banking.institution.name, accountMask: acct.mask, accountName: acct.name } }
    }
    case 'questions': {
      const answers = { ...state.answers }
      derive(state).questions.forEach((q) => {
        answers[q.id] = answers[q.id] ?? s.defaultAnswers[q.id] ?? q.options[0].value
      })
      return { ...state, answers }
    }
    case 'documents': {
      const { requirements } = derive(state)
      const docs = { ...state.docs }
      const resolutions = { ...state.resolutions }
      requirements?.required.forEach((r) => {
        const sample = s.documents.find((d) => d.type === r.type)
        if (sample) {
          docs[r.id] = { sampleId: sample.id, status: 'accepted' }
          sample.discrepancies.forEach((x) => {
            resolutions[x.id] = resolutions[x.id] ?? s.defaultAnswers[x.id] ?? x.options[0].value
          })
        }
      })
      return { ...state, docs, resolutions }
    }
    case 'review':
      return { ...state, creditConsent: true, decisionReady: true }
    case 'decision': {
      const { decision } = derive(state)
      const offer = decision?.offers.find((o) => o.id === decision.recommended)
      return offer ? { ...state, offer: { productId: offer.id, amount: offer.amount } } : state
    }
    default:
      return state
  }
}

function jumpTo(state, target) {
  let next = { ...initialState(state.scenarioId, state.fast, state.bankMode, state.plaidAnalysis) }
  const targetIdx = screenIndex(target)
  for (let i = 0; i < targetIdx; i += 1) next = completeScreen(next, SCREENS[i].id)
  if (!applies(target, next)) {
    // No questions in this scenario → land on the next screen. Declined → no funding screen.
    return { ...next, screen: target === 'funding' ? 'decision' : nextScreen({ ...next, screen: target }) }
  }
  return { ...next, screen: target }
}

function reducer(state, action) {
  switch (action.type) {
    case 'patch':
      return { ...state, ...action.patch }
    case 'go':
      return { ...state, screen: action.screen }
    case 'next':
      return { ...state, ...(action.patch || {}), screen: nextScreen({ ...state, ...(action.patch || {}) }) }
    case 'back':
      return { ...state, screen: prevScreen(state) }
    case 'editField': {
      const section = state[action.section]
      return {
        ...state,
        [action.section]: {
          ...section,
          fields: { ...section.fields, [action.key]: { value: action.value, source: 'provided', via: 'You corrected this' } },
        },
      }
    }
    case 'resetAll':
      return initialState()
    case 'reset':
      return initialState(action.scenarioId ?? state.scenarioId, state.fast, state.bankMode, state.plaidAnalysis)
    case 'jump':
      return jumpTo(state, action.screen)
    default:
      return state
  }
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? sessionStorage.getItem(STORAGE_KEY)
    if (raw) {
      const saved = { ...initialState(), ...JSON.parse(raw) }
      // A saved demo for a scenario that's currently hidden starts fresh.
      return isVisibleScenario(saved.scenarioId) ? saved : initialState()
    }
  } catch {
    /* ignore */
  }
  return initialState()
}

const StoreContext = createContext(null)

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, load)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      /* ignore */
    }
  }, [state])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [state.screen])

  const derived = useMemo(() => derive(state), [state])

  const actions = useMemo(
    () => ({
      patch: (patch) => dispatch({ type: 'patch', patch }),
      next: (patch) => dispatch({ type: 'next', patch }),
      back: () => dispatch({ type: 'back' }),
      go: (screen) => dispatch({ type: 'go', screen }),
      editField: (section, key, value) => dispatch({ type: 'editField', section, key, value }),
      reset: (scenarioId) => dispatch({ type: 'reset', scenarioId }),
      // Full wipe: saved state, scenario, settings. Used by the "Reset demo" button.
      resetDemo: () => {
        clearSavedDemo()
        dispatch({ type: 'resetAll' })
      },
      jump: (screen) => dispatch({ type: 'jump', screen }),
    }),
    [],
  )

  const value = useMemo(() => ({ state, ...derived, ...actions }), [state, derived, actions])
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>')
  return ctx
}

/** Simulated latency for third-party calls. Fast mode trims it for live demos. */
// eslint-disable-next-line react-refresh/only-export-components
export function useDelay() {
  const { state } = useStore()
  return useCallback((ms) => new Promise((r) => setTimeout(r, state.fast ? ms * 0.3 : ms)), [state.fast])
}
