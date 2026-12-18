import { useEffect } from 'react'
import { useStore } from '@/state/store'
import { checkPlaidAvailable, generateAssetReport } from '@/services/plaid'
import { DEMO_TODAY } from '@/lib/format'

// Asset Reports are generated automatically in the background as soon as the
// borrower's bank is connected, so the lender never has to press a button.
// With Plaid keys: a real Plaid Sandbox report (summary + PDF) built from the
// scenario's test user. Without: a simulated summary from the scenario's data.

/** Builds a report in the same shape as the Plaid one, from the scenario's synthetic data. */
export function simulatedReport(scenario, analysis) {
  const recent = analysis.months.slice(-3)
  const checking = scenario.banking.accounts.find((a) => a.type === 'checking') || scenario.banking.accounts[0]
  return {
    source: 'simulated',
    created: DEMO_TODAY.toISOString().slice(0, 10),
    daysRequested: 90,
    institutions: [
      {
        name: scenario.banking.institution.name,
        accounts: scenario.banking.accounts.map((a) => {
          const isChecking = a.id === checking.id
          return {
            name: a.name,
            mask: a.mask,
            subtype: a.type,
            balance: a.balance,
            daysAvailable: 90,
            transactions: isChecking ? Math.round((analysis.transactionCount * 90) / (analysis.monthsOfData * 30)) : 3,
            inflows: isChecking ? Math.round(recent.reduce((s, m) => s + m.deposits, 0)) : 0,
            outflows: isChecking ? Math.round(recent.reduce((s, m) => s + m.withdrawals, 0)) : 0,
            history: isChecking
              ? [...analysis.months.slice(-4).map((m) => ({ date: `${m.month}-28`, balance: m.endBalance })), { date: DEMO_TODAY.toISOString().slice(0, 10), balance: a.balance }]
              : [{ date: '2026-09-18', balance: a.balance }, { date: DEMO_TODAY.toISOString().slice(0, 10), balance: a.balance }],
            owners: [scenario.business.legalName],
          }
        }),
      },
    ],
  }
}


let inflight = null

/** Starts the Asset Report once per application. Safe to call from several screens. */
export function useAutoAssetReport() {
  const { state, scenario, analysis, patch } = useStore()
  const stale = state.assetReport && state.assetReport.scenarioId !== scenario.id
  const needed = !!state.bank && !!analysis && (!state.assetReport || stale)

  useEffect(() => {
    if (!needed || inflight) return
    const scenarioId = scenario.id
    inflight = (async () => {
      const plaid = await checkPlaidAvailable()
      if (!plaid) {
        patch({ assetReport: { status: 'ready', scenarioId, ...simulatedReport(scenario, analysis) } })
        return
      }
      patch({ assetReport: { status: 'generating', scenarioId, source: 'plaid', startedAt: Date.now() } })
      try {
        const r = await generateAssetReport({ scenarioId })
        patch({ assetReport: { status: 'ready', scenarioId, source: 'plaid', ...r } })
      } catch (err) {
        patch({ assetReport: { status: 'error', scenarioId, source: 'plaid', error: err.message } })
      }
    })().finally(() => {
      inflight = null
    })
  }, [needed, scenario, analysis, patch])
}
