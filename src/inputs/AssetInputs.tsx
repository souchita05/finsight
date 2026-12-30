import { useState } from 'react'
import { flushSync } from 'react-dom'
import { validAmount } from '../calculations'
import { accessible, categories, type Asset, type Breakdown } from '../calculations/assets'
import Help from '../dashboard/Help'
import { inr } from '../dashboard/Charts'
import { parseAmount } from './parseAmount'
import type { useAssets } from './useAssets'

export default function AssetInputs({ state }: { state: ReturnType<typeof useAssets> }) {
  const { mode, setMode, draft, edit, errors, totals, overflow } = state
  const [focus, setFocus] = useState('')
  function field(key: Asset, group: keyof Breakdown, label: string, value = '') {
    const id = group + '-' + key
    const balance = state.detail.balances[key] ?? 0
    const invalid = group === 'balances' ? !validAmount(balance) :
      accessible(key) && (!validAmount(state.detail.emergency[key] ?? 0) ||
        (validAmount(balance) && (state.detail.emergency[key] ?? 0) > balance))
    return (
      <input id={id} aria-label={label} inputMode="decimal" autoComplete="off" placeholder="₹0"
        aria-invalid={invalid} aria-describedby={invalid ? key + '-error' : undefined}
        className="w-full min-w-0 rounded-lg border border-slate-600 bg-[#091426] px-2 py-2 text-right text-base text-white placeholder:text-slate-400 aria-invalid:border-rose-300"
        value={focus === id || !value.trim() || errors[key] ? value : inr.format(parseAmount(value))}
        onFocus={e => { flushSync(() => setFocus(id)); e.target.select() }}
        onBlur={() => setFocus('')} onChange={e => edit(group, key, e.target.value)} />
    )
  }
  return (
    <div className="space-y-3">
      <div role="group" aria-label="Asset entry mode" className="grid grid-cols-2 rounded-lg bg-slate-950/60 p-1">
        {(['quick', 'detailed'] as const).map(option => (
          <button type="button" key={option} aria-pressed={mode === option}
            className="cursor-pointer rounded-md py-2 text-sm text-slate-300 aria-pressed:bg-emerald-400/15 aria-pressed:text-emerald-300"
            onClick={() => setMode(option)}>{option === 'quick' ? 'Quick entry' : 'Detailed entry'}</button>
        ))}
      </div>
      {mode === 'quick' ? (
        <p className="text-xs leading-5 text-slate-300">Include emergency savings in your total. Quick and Detailed figures stay separate.</p>
      ) : (
        <>
          <p className="text-xs leading-5 text-slate-300">Only these balances drive the dashboard and simulator. Quick figures stay separate. Blank entries count as ₹0. Enter current values once.</p>
          <p className="text-xs leading-5 text-slate-300">For emergencies, enter only the accessible portion already included in each balance. Nothing is earmarked automatically.</p>
          {categories.map(([key, name, help]) => (
            <div key={key} className="space-y-1 text-sm text-slate-200">
              <Help label={name} text={help} />
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="min-w-0 text-xs text-slate-400">Balance (₹)
                  {field(key, 'balances', name, draft.balances[key])}
                </label>
                {accessible(key) && <div className="min-w-0 text-xs text-slate-400"><Help htmlFor={'emergency-' + key} label="For emergencies (₹)" text="Only enter the accessible part of this balance reserved for emergencies. It increases coverage and goal progress without adding to total assets." />
                  {field(key, 'emergency', name + ' for emergencies', draft.emergency[key])}
                </div>}
              </div>
              {errors[key] && <p id={key + '-error'} className="text-xs text-rose-300">{errors[key]}</p>}
            </div>
          ))}
          {overflow && <p role="alert" className="text-sm text-rose-300">Total assets exceed the supported INR limit.</p>}
          <dl className="space-y-2 rounded-xl bg-emerald-400/5 p-3 text-sm text-emerald-200">
            <div className="flex flex-wrap justify-between gap-1"><dt><Help label="Total assets" text="Sum of all current balances, including earmarked amounts once. Debt is deducted separately for net worth." /></dt><dd>{totals ? inr.format(totals.assets) : 'N/A'}</dd></div>
            <div className="flex flex-wrap justify-between gap-1"><dt><Help label="Of which emergency savings" text="Sum of the amounts explicitly reserved from accessible balances. Other holdings do not increase coverage." /></dt><dd>{totals ? inr.format(totals.liquid) : 'N/A'}</dd></div>
          </dl>
        </>
      )}
    </div>
  )
}
