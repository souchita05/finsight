import { useState } from 'react'
import { accessible, assetTotals, categories, type Asset, type Breakdown, type Mode } from '../calculations/assets'
import type { Session } from './session'
import { parseAmount } from './parseAmount'

export function useAssets(initial: Session['assets']) {
  const [mode, setMode] = useState<Mode>(initial.mode)
  const [draft, setDraft] = useState<Breakdown<string>>(() => ({
    balances: Object.fromEntries(Object.entries(initial.detail.balances).map(([k,v]) => [k, String(v)])),
    emergency: Object.fromEntries(Object.entries(initial.detail.emergency).map(([k,v]) => [k, String(v)])),
  }))
  const detail: Breakdown = { balances: {}, emergency: {} }
  for (const [key] of categories) {
    const balance = draft.balances[key]
    if (balance?.trim()) detail.balances[key] = parseAmount(balance)
    if (accessible(key)) {
      const emergency = draft.emergency[key]
      if (emergency?.trim()) detail.emergency[key] = parseAmount(emergency)
    }
  }
  const result = assetTotals(detail)
  return {
    ...result, mode, setMode, draft, detail,
    edit: (group: keyof Breakdown, key: Asset, text: string) =>
      setDraft(prev => ({ ...prev, [group]: { ...prev[group], [key]: text } })),
    reset: () => { setMode('quick'); setDraft({ balances: {}, emergency: {} }) },
  }
}
