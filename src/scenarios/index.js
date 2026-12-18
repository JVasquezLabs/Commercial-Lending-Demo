import healthy from './healthy'
import clarification from './clarification'
import ineligible from './ineligible'

export const SCENARIOS = { healthy, clarification, ineligible }
export const SCENARIO_LIST = [healthy, clarification, ineligible]
export const DEFAULT_SCENARIO = 'healthy'

// Scenarios offered in the UI (landing page, Demo panel, ?scenario= links).
// The others stay fully built; add their ids back here to show them again.
export const VISIBLE_SCENARIO_IDS = ['healthy']
export const VISIBLE_SCENARIOS = SCENARIO_LIST.filter((s) => VISIBLE_SCENARIO_IDS.includes(s.id))
export const isVisibleScenario = (id) => VISIBLE_SCENARIO_IDS.includes(id)

export const getScenario = (id) => SCENARIOS[id] || SCENARIOS[DEFAULT_SCENARIO]
