import { useEffect, useState } from 'react'
import { defaultGoal, goalKey, validGoal, type Goal } from '../calculations/goal'
import { parseAmount } from './useFinances'

function draftFor(goal: Goal) {
  return { mode: goal.mode, text: String(goal.value) }
}

export function useGoal(initial: Goal, persist: boolean) {
  const [draft, setDraft] = useState(() => draftFor(initial))
  const [lastMonths, setLastMonths] = useState(defaultGoal.value)
  const [lastFixed, setLastFixed] = useState<number | null>(null)
  const [storageError, setStorageError] = useState(false)
  const candidate = { mode: draft.mode, value: draft.mode === 'months' ?
    (/^\d+(?:\.\d{0,2})?$/.test(draft.text.trim()) ? Number(draft.text) : NaN) :
    parseAmount(draft.text) }
  const goal = validGoal(candidate) ? candidate : null
  const serialized = goal && JSON.stringify(goal)
  useEffect(() => {
    if (!persist || !serialized) return
    try {
      localStorage.setItem(goalKey, serialized)
      setStorageError(false)
    } catch { setStorageError(true) }
  }, [persist, serialized])
  return {
    goal, draft, storageError,
    edit: (text: string) => setDraft({ ...draft, text }),
    switchTo: (mode: Goal['mode'], amount: number | null) => {
      if (mode === draft.mode) return
      if (goal?.mode === 'months') setLastMonths(goal.value)
      if (goal?.mode === 'fixed') setLastFixed(goal.value)
      setDraft({ mode, text: mode === 'months' ? String(lastMonths) : String(lastFixed ?? amount ?? '') })
    },
    reset: () => { setLastMonths(defaultGoal.value); setLastFixed(null); setDraft(draftFor(defaultGoal)) },
  }
}
