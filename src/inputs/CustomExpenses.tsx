import Help from '../dashboard/Help'
import { useState } from 'react'
import { flushSync } from 'react-dom'
import { Plus, Trash2 } from 'lucide-react'
import { limit, nameLimit, type Expense } from '../calculations/expenses'
import { parseAmount, type useFinances } from './useFinances'

const amount = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })
const control = 'min-w-0 w-full rounded-lg border border-slate-600 bg-[#091426] px-2 py-2 text-sm text-white focus:border-emerald-400 aria-invalid:border-rose-300'

export default function CustomExpenses({ custom, errors, add, edit, remove, overflow }: ReturnType<typeof useFinances>['expenses']) {
  const [focus, setFocus] = useState<number | null>(null)
  return (
    <fieldset className="min-w-0 space-y-3 border-t border-slate-700 pt-3">
      <legend className="pr-3 text-xs font-semibold uppercase tracking-widest text-emerald-300">
        Custom monthly expenses · {custom.length}/{limit}
      </legend>
      <p className="text-xs leading-5 text-slate-300">
        Optional. Subtract each named expense from the Essential or Lifestyle amount above before adding it here. Count each cost only once.
      </p>
      {custom.map((item, index) => {
        const error = errors[index]
        const id = 'custom-' + index
        return (
          <div key={id} className="space-y-2 rounded-xl border border-slate-700 p-3">
            <div className="flex items-end gap-2">
              <div className="min-w-0 flex-1 text-xs text-slate-300">
                <Help htmlFor={id} label={'Expense name ' + (index + 1)} text="Use a unique label for a recurring cost shown separately in the chart. Remove the same expense from the base amount to avoid double counting." />
                <input id={id} className={control} value={item.name} required autoComplete="off"
                  maxLength={nameLimit} placeholder="e.g. Metro pass"
                  aria-invalid={!!error.name} aria-describedby={error.name ? id + '-name' : undefined}
                  onChange={e => edit(index, { name: e.target.value })} />
              </div>
              <button type="button" aria-label={'Remove expense ' + (index + 1) + ' ' + item.name}
                className="cursor-pointer rounded-lg p-2.5 text-rose-300 hover:bg-rose-400/10"
                onClick={() => remove(index)}><Trash2 size={18} /></button>
            </div>
            {error.name && <p id={id + '-name'} className="text-xs text-rose-300">{error.name}</p>}
            <div className="grid sm:grid-cols-2 gap-2 text-xs text-slate-300">
              <div className="min-w-0"><Help htmlFor={id + '-value'} label="Monthly ₹" text="Enter this cost once per month. Exclude EMIs and investments. It reduces surplus and potential savings." />
                <input id={id + '-value'} className={control} required inputMode="decimal" autoComplete="off"
                  aria-invalid={error.amount} aria-describedby={error.amount ? id + '-amount' : undefined}
                  value={focus === index || error.amount ? item.amount : amount.format(parseAmount(item.amount))}
                  onFocus={e => { flushSync(() => setFocus(index)); e.target.select() }}
                  onBlur={() => setFocus(null)} onChange={e => edit(index, { amount: e.target.value })} />
              </div>
              <div className="min-w-0"><Help htmlFor={id + '-kind'} label="Classification" text="Choose Essential for necessary costs and Lifestyle for optional spending. Both reduce surplus. Only Essential increases emergency commitments." />
                <select id={id + '-kind'} className={control} value={item.kind}
                  onChange={e => edit(index, { kind: e.target.value as Expense['kind'] })}>
                  <option>Essential</option>
                  <option>Lifestyle</option>
                </select>
              </div>
            </div>
            {error.amount && <p id={id + '-amount'} className="text-xs text-rose-300">Enter ₹0 or more with up to two decimal places.</p>}
          </div>
        )
      })}
      {overflow && <p role="alert" className="text-sm text-rose-300">The combined monthly expenses are too large. Reduce the amounts.</p>}
      <button type="button" onClick={add} disabled={custom.length >= limit}
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-emerald-400/50 py-2 text-sm text-emerald-300 hover:bg-emerald-400/10 disabled:cursor-default disabled:opacity-60">
        <Plus size={16} /> Add custom expense
      </button>
    </fieldset>
  )
}
