import { demo } from '../dashboard/sample'
import { defaultGoal, goalKey, readGoal } from '../calculations/goal'
import { assetKey, readAssets, readSaved, storageKey } from './storage'

export function savedInputs() {
  try { return readSaved(localStorage.getItem(storageKey)) }
  catch { return null }
}

export function startSession(mode: 'demo' | 'edit' | 'continue') {
  const isolated = mode === 'demo'
  const inputs = isolated ? demo : savedInputs()
  const defaults = { inputs, isolated, assets: readAssets(null), goal: defaultGoal }
  if (isolated || !inputs) return defaults
  try {
    return { ...defaults, assets: readAssets(localStorage.getItem(assetKey)), goal: readGoal(localStorage.getItem(goalKey)) }
  } catch { return defaults }
}

export type Session = ReturnType<typeof startSession>
