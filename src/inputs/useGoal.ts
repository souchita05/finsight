import { useEffect, useState } from 'react'
import { defaultGoal, goalKey, readGoal, validGoal, type Goal } from '../calculations/goal'
import { parseAmount } from './useFinances'

function draftFor(goal: Goal) {
  return { mode: goal.mode, text: String(goal.value) }
}

function loadGoal() {
  try { return draftFor(readGoal(localStorage.getItem(goalKey))) }
  catch { return draftFor(defaultGoal) }
}

export function useGoal() {
  const [draft, setDraft] = useState(loadGoal)
  const [lastMonths, setLastMonths] = useState(defaultGoal.value)
  const [storageError, setStorageError] = useState(false)
  const candidate = { mode: draft.mode, value: draft.mode === 'months' ?
    (/^\d+(?:\.\d{0,2})?$/.test(draft.text.trim()) ? Number(draft.text) : NaN) :
    parseAmount(draft.text) }
  const goal = validGoal(candidate) ? candidate : null
  const serialized = goal && JSON.stringify(goal)
  useEffect(() => {
    if (!serialized) return
    try {
      localStorage.setItem(goalKey, serialized)
      setStorageError(false)
    } catch { setStorageError(true) }
  }, [serialized])
  return {
    goal, draft, storageError,
    edit: (text: string) => setDraft({ ...draft, text }),
    switchTo: (mode: Goal['mode'], amount: number | null) => {
      if (mode === draft.mode) return
      if (goal?.mode === 'months') setLastMonths(goal.value)
      setDraft({ mode, text: mode === 'months' ? String(lastMonths) : String(amount ?? '') })
    },
    reset: () => { setLastMonths(defaultGoal.value); setDraft(draftFor(defaultGoal)) },
  }
}
