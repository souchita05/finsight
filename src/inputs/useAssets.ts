import { useEffect, useState } from 'react'
import { accessible, assetTotals, categories, type Asset, type Breakdown, type Mode } from '../calculations/assets'
import { assetKey, readAssets } from './storage'
import { parseAmount } from './parseAmount'

function load() {
  try { return readAssets(localStorage.getItem(assetKey)) }
  catch { return readAssets(null) }
}

export function useAssets() {
  const [initial] = useState(load)
  const [mode, setMode] = useState<Mode>(initial.mode)
  const [draft, setDraft] = useState<Breakdown<string>>(() => ({
    balances: Object.fromEntries(Object.entries(initial.detail.balances).map(([k,v]) => [k, String(v)])),
    emergency: Object.fromEntries(Object.entries(initial.detail.emergency).map(([k,v]) => [k, String(v)])),
  }))
  const [storageError, setStorageError] = useState(false)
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
  const serialized = result.totals && JSON.stringify({ mode, detail })
  useEffect(() => {
    try {
      if (serialized) localStorage.setItem(assetKey, serialized)
      else if (mode === 'quick') {
        const last = readAssets(localStorage.getItem(assetKey))
        localStorage.setItem(assetKey, JSON.stringify({ ...last, mode }))
      }
      setStorageError(false)
    } catch { setStorageError(true) }
  }, [mode, serialized])
  return {
    ...result, mode, setMode, draft, detail, storageError,
    edit: (group: keyof Breakdown, key: Asset, text: string) =>
      setDraft(prev => ({ ...prev, [group]: { ...prev[group], [key]: text } })),
    reset: () => { setMode('quick'); setDraft({ balances: {}, emergency: {} }) },
  }
}
