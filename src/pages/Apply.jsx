import { useEffect } from 'react'
import { AnimatePresence } from 'framer-motion'
import { useSearchParams } from 'react-router-dom'
import AppShell from '@/components/app/AppShell'
import { useStore } from '@/state/store'
import { SCENARIOS, isVisibleScenario } from '@/scenarios'
import Overview from '@/screens/Overview'
import { Phone, Identity } from '@/screens/Identity'
import { BusinessSearch, BusinessConfirm, Needs } from '@/screens/Business'
import { Bank, BankSummary, Questions } from '@/screens/Banking'
import Documents from '@/screens/Documents'
import { Review, Decision, Funding } from '@/screens/Decision'

const SCREEN_COMPONENTS = {
  overview: Overview,
  role: Phone, // older saved demos may still point at the removed role screen
  phone: Phone,
  identity: Identity,
  business: BusinessSearch,
  'business-confirm': BusinessConfirm,
  needs: Needs,
  bank: Bank,
  'bank-summary': BankSummary,
  questions: Questions,
  documents: Documents,
  review: Review,
  decision: Decision,
  funding: Funding,
}

export default function Apply() {
  const { state, reset, decision, analysis, requirements } = useStore()
  const [params, setParams] = useSearchParams()

  // /apply?scenario=clarification starts that scenario fresh (used by the landing page).
  useEffect(() => {
    const s = params.get('scenario')
    if (s && SCENARIOS[s] && isVisibleScenario(s)) {
      reset(s)
      setParams({}, { replace: true })
    }
  }, [params, reset, setParams])

  // Guard against stale persisted state pointing at a screen whose data is missing.
  let screen = state.screen
  const needs = {
    'business-confirm': !!state.business,
    needs: !!state.identity,
    'bank-summary': !!analysis,
    questions: !!analysis,
    documents: !!requirements && !!analysis,
    review: !!requirements && !!analysis,
  }
  if (needs[screen] === false) screen = 'overview'
  if (['decision', 'funding'].includes(screen) && !decision) screen = 'review'
  if (screen === 'funding' && (!state.offer || decision?.status === 'declined')) screen = 'decision'
  const Component = SCREEN_COMPONENTS[screen] || Overview

  return (
    <AppShell>
      <AnimatePresence mode="wait">
        <Component key={`${state.scenarioId}-${screen}`} />
      </AnimatePresence>
    </AppShell>
  )
}
