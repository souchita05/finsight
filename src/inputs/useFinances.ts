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

export function parseAmount(raw: string) {
  const text = raw.trim().replace(/^₹\s*/, '')
  if (!/^(?:\d+|\d{1,2}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+)(?:\.\d{0,2})?$/.test(text)) return NaN
  return Number(text.replaceAll(',', ''))
}

export function useFinances() {
  const [initial] = useState(load)
  const [fields, setFields] = useState(() => drafts(initial))
  const [custom, setCustom] = useState<Draft[]>(() =>
    (initial.custom ?? []).map(item => ({ ...item, amount: String(item.amount) })))
  const [storageError, setStorageError] = useState(false)
  const values: Finances = Object.fromEntries(keys.map(k => [k, parseAmount(fields[k])])) as Record<Field, number>
  const invalid = keys.filter(k => !validAmount(values[k]))
  const names = custom.map(item => item.name)
  const errors = custom.map(item => ({
    name: nameError(item.name, names),
    amount: !validAmount(parseAmount(item.amount)),
  }))
  if (custom.length) values.custom = custom.map(({ name, amount, kind }) => ({
    name: name.trim(), amount: parseAmount(amount), kind,
  }))
  const data = isFinances(values) ? values : null
  const serialized = data && JSON.stringify(data)

  useEffect(() => {
    if (!serialized) return
    try {
      localStorage.setItem(storageKey, serialized)
      setStorageError(false)
    } catch {
      setStorageError(true)
    }
  }, [serialized])

  return {
    fields, data, invalid, storageError,
    isDemo: data && !custom.length && keys.every(k => data[k] === demo[k]),
    change: (key: Field, value: string) => setFields(prev => ({ ...prev, [key]: value })),
    reset: () => { setFields(drafts(demo)); setCustom([]) },
    expenses: {
      custom, errors,
      overflow: !data && !invalid.length && !errors.some(error => error.name || error.amount),
      add: () => setCustom(rows => rows.length >= limit ? rows :
        [...rows, { name: '', amount: '', kind: 'Essential' }]),
      edit: (index: number, patch: Partial<Draft>) =>
        setCustom(rows => rows.map((item, i) => i === index ? { ...item, ...patch } : item)),
      remove: (index: number) => setCustom(rows => removeExpense(rows, index)),
    },
  }
}
