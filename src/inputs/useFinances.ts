import { useEffect, useState } from 'react'
import { isFinances, keys, validAmount, type Field, type Finances } from '../calculations'
import { demo } from '../dashboard/sample'

const storageKey = 'finsight.inputs.v1'

function load(): Finances {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (isFinances(saved)) return saved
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
  const [fields, setFields] = useState(() => drafts(load()))
  const [storageError, setStorageError] = useState(false)
  const values = Object.fromEntries(keys.map(k => [k, parseAmount(fields[k])])) as Finances
  const invalid = keys.filter(k => !validAmount(values[k]))
  const data = invalid.length ? null : values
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
    isDemo: data && keys.every(k => data[k] === demo[k]),
    change: (key: Field, value: string) => setFields(prev => ({ ...prev, [key]: value })),
    reset: () => setFields(drafts(demo)),
  }
}
