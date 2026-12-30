import { activeFinances } from '../calculations/assets'
import { useAssets } from './useAssets'
import { parseAmount } from './parseAmount'
export { parseAmount } from './parseAmount'
import { useEffect, useState } from 'react'
import { isFinances, keys, validAmount, type Field, type Finances } from '../calculations'
import { demo } from '../dashboard/sample'

import { readSaved, storageKey } from './storage'
import { limit, nameError, removeExpense, type Expense } from '../calculations/expenses'

type Draft = Omit<Expense, 'amount'> & { amount: string }

function load(): Finances {
  try {
    const saved = readSaved(localStorage.getItem(storageKey))
    if (saved) return saved
  } catch { /* Storage may be disabled. */ }
  return demo
}

function drafts(data: Finances) {
  return Object.fromEntries(keys.map(k => [k, String(data[k])])) as Record<Field, string>
}

export function useFinances() {
  const assets = useAssets()
  const [initial] = useState(load)
  const [fields, setFields] = useState(() => drafts(initial))
  const [custom, setCustom] = useState<Draft[]>(() =>
    (initial.custom ?? []).map(item => ({ ...item, amount: String(item.amount) })))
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
  // The legacy record always holds the manual figures, even in detailed mode.
  const serialized = data && JSON.stringify(data)

  useEffect(() => {
    if (!serialized) return
    try {
      if (detailed) {
        const manual = readSaved(localStorage.getItem(storageKey)) ?? initial
        const shared = { ...JSON.parse(serialized), assets: manual.assets, liquid: manual.liquid }
        localStorage.setItem(storageKey, JSON.stringify(shared))
      } else {
        localStorage.setItem(storageKey, serialized)
      }
      setStorageError(false)
    } catch {
      setStorageError(true)
    }
  }, [serialized, detailed, initial])

  return {
    fields, data, invalid, assets, mismatch, storageError: storageError || assets.storageError,
    isDemo: !detailed && data && !custom.length && keys.every(k => data[k] === demo[k]),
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
