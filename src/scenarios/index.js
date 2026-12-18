import healthy from './healthy'
import clarification from './clarification'
import ineligible from './ineligible'

export const SCENARIOS = { healthy, clarification, ineligible }
export const SCENARIO_LIST = [healthy, clarification, ineligible]
export const DEFAULT_SCENARIO = 'healthy'

export const getScenario = (id) => SCENARIOS[id] || SCENARIOS[DEFAULT_SCENARIO]
