import { isFinances, type Finances } from '../calculations/index.ts'

export const storageKey = 'finsight.inputs.v1'

export function readSaved(raw: string | null): Finances | null {
  if (!raw) return null
  try {
    const value: unknown = JSON.parse(raw)
    return isFinances(value) ? value : null
  } catch {
    return null
  }
}

import { accessible, assetTotals, categories, type Breakdown, type Mode } from '../calculations/assets.ts'
import { validAmount } from '../calculations/index.ts'

export const assetKey = 'finsight.assets.v1'
export function readAssets(raw: string | null): { mode: Mode, detail: Breakdown } {
  const empty: Breakdown = { balances: {}, emergency: {} }
  try {
    const { mode, detail } = JSON.parse(raw ?? '{}')
    if (mode === 'quick' || mode === 'detailed') {
      const valid = (group: keyof Breakdown) => !Array.isArray(detail[group]) &&
        Object.entries(detail[group]).every(([name, value]) => validAmount(value) &&
          categories.some(([key]) => key === name && (group === 'balances' || accessible(key))))
      if (valid('balances') && valid('emergency') && assetTotals(detail).totals) return { mode, detail }
    }
  } catch { /* Legacy or malformed record. */ }
  return { mode: 'quick', detail: empty }
}
