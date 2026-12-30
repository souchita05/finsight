import { activeFinances } from '../calculations/assets'
import { useAssets } from './useAssets'
import { parseAmount } from './parseAmount'
export { parseAmount } from './parseAmount'
import { useState } from 'react'
import { isFinances, keys, validAmount, type Field, type Finances } from '../calculations'
import { demo } from '../dashboard/sample'

import { assetKey, storageKey, readAssets, readSaved } from './storage'
import type { Session } from './session'
import { limit, nameError, removeExpense, type Expense } from '../calculations/expenses'

type Draft = Omit<Expense, 'amount'> & { amount: string }

function drafts(data: Finances | null) {
  return Object.fromEntries(keys.map(k => [k, data ? String(data[k]) : ''])) as Record<Field, string>
}

export function useFinances(session: Session) {
  const assets = useAssets(session.assets)
  const initial = session.inputs
  const [fields, setFields] = useState(() => drafts(initial))
  const [custom, setCustom] = useState<Draft[]>(() =>
    (initial?.custom ?? []).map(item => ({ ...item, amount: String(item.amount) })))
  const [storageError, setStorageError] = useState(false)
  const values: Finances = Object.fromEntries(keys.map(k => [k, parseAmount(fields[k])])) as Record<Field, number>
  const detailed = assets.mode === 'detailed'
  const invalid = keys.filter(k => !(detailed && (k === 'assets' || k === 'liquid')) && !validAmount(values[k]))
  const mismatch = !detailed && values.liquid > values.assets
  const names = custom.map(item => item.name)
  const errors = custom.map(item => ({
    name: nameError(item.name, names),
    amount: !validAmount(parseAmount(item.amount)),
  }))
  if (custom.length) values.custom = custom.map(({ name, amount, kind }) => ({
    name: name.trim(), amount: parseAmount(amount), kind,
  }))
  const active = activeFinances(values, assets.mode, assets.detail)
  const data = isFinances(active) ? active : null
  // Commit only validated personal submissions. Keep manual and detailed figures separate.
  function save() {
    if (!data || session.isolated) return
    try {
      const previousRaw = localStorage.getItem(storageKey)
      const previous = readSaved(previousRaw) ?? initial
      const manual = validAmount(values.assets) && validAmount(values.liquid) && values.liquid <= values.assets
        ? { assets: values.assets, liquid: values.liquid }
        : { assets: previous?.assets ?? 0, liquid: previous?.liquid ?? 0 }
      const detail = assets.totals ? assets.detail : readAssets(localStorage.getItem(assetKey)).detail
      localStorage.setItem(storageKey, JSON.stringify({ ...data, ...manual }))
      try {
        localStorage.setItem(assetKey, JSON.stringify({ mode: assets.mode, detail }))
      } catch (error) {
        // Do not combine the new cash flow with a stale asset mode on reload.
        if (previousRaw === null) localStorage.removeItem(storageKey)
        else localStorage.setItem(storageKey, previousRaw)
        throw error
      }
      setStorageError(false)
    } catch { setStorageError(true) }
  }
  return {
    fields, data, invalid, assets, mismatch, storageError, save,
    isDemo: session.isolated,
    change: (key: Field, value: string) => setFields(prev => ({ ...prev, [key]: value })),
    reset: () => { setFields(drafts(demo)); setCustom([]); assets.reset() },
    expenses: {
      custom, errors,
      overflow: !!active && !data && !invalid.length && !errors.some(error => error.name || error.amount),
      add: () => setCustom(rows => rows.length >= limit ? rows :
        [...rows, { name: '', amount: '', kind: 'Essential' }]),
      edit: (index: number, patch: Partial<Draft>) =>
        setCustom(rows => rows.map((item, i) => i === index ? { ...item, ...patch } : item)),
      remove: (index: number) => setCustom(rows => removeExpense(rows, index)),
    },
  }
}
