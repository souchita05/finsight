import test from 'node:test'
import assert from 'node:assert/strict'
import { calculate } from '../src/calculations/index.ts'
import { demo } from '../src/dashboard/sample.ts'

test('exact fictional INR inputs and all six metrics', () => {
  const data = {
    salary: 95000, essential: 30000, lifestyle: 12000, emi: 8000,
    investments: 20000, liquid: 160000, assets: 800000, debt: 300000,
  }
  assert.deepEqual(demo, data)
  assert.deepEqual(calculate(data), {
    monthlySurplus: 25000, savingsRate: 45000 / 95000 * 100,
    emiToIncome: 8000 / 95000 * 100, emergencyCoverage: 160000 / 38000,
    netWorth: 500000, investmentRate: 20000 / 95000 * 100,
  })
})

test('zero income', () => {
  const r = calculate({ ...demo, salary: 0 })
  assert.equal(r.monthlySurplus, -70000)
  assert.deepEqual([r.savingsRate, r.emiToIncome, r.investmentRate], [null, null, null])
})

test('zero coverage denominator', () => {
  assert.equal(calculate({ ...demo, essential: 0, emi: 0 }).emergencyCoverage, null)
})

test('negative surplus, savings rate and net worth', () => {
  const r = calculate({ ...demo, salary: 40000, debt: 900000 })
  assert.equal(r.monthlySurplus, -30000)
  assert.equal(r.savingsRate, -25)
  assert.equal(r.netWorth, -100000)
})

test('paise are preserved', () => {
  assert.equal(calculate({ ...demo, salary: 70000.01 }).monthlySurplus, 0.01)
})

test('reject invalid amounts in every field', () => {
  for (const key of Object.keys(demo)) {
    for (const value of [-1, NaN, Infinity, undefined, '', 0.001, 1e20]) {
      assert.throws(() => calculate({ ...demo, [key]: value }), RangeError)
    }
  }
})

import { project } from '../src/calculations/scenario.ts'

test('scenario baseline and reset match actual finances without sharing state', () => {
  const actual = Object.freeze({ ...demo })
  const edited = project(actual, 'Career Switch', { salary: 140000, emi: 5000 })
  assert.equal(calculate(edited).monthlySurplus, 73000)
  assert.deepEqual(project(actual, null), demo)
  assert.notEqual(project(actual, null), actual)
  assert.deepEqual(actual, demo)
})

test('presets use current values and preserve emergency savings', () => {
  assert.equal(project({ ...demo, salary: 50000 }, 'Career Switch').salary, 60000)
  const moved = calculate(project(demo, 'Relocation'))
  assert.equal(moved.monthlySurplus, 16600)
  assert.equal(moved.emergencyCoverage, 160000 / 44000)
  const invested = calculate(project(demo, 'Increased Investments'))
  assert.equal(invested.monthlySurplus, 20000)
  assert.equal(invested.savingsRate, calculate(demo).savingsRate)
})

test('temporary zero income preserves outflows and leaves ratios unavailable', () => {
  const r = calculate(project(demo, 'Temporary Income Loss'))
  assert.equal(r.monthlySurplus, -70000)
  assert.equal(r.savingsRate, null)
  assert.equal(r.emiToIncome, null)
  assert.equal(r.emergencyCoverage, calculate(demo).emergencyCoverage)
})

test('independent overrides can produce a negative surplus and a negative savings rate', () => {
  const r = calculate(project(demo, 'Relocation', {
    salary: 50000, essential: 40000, lifestyle: 10000, emi: 10000, investments: 5000,
  }))
  assert.equal(r.monthlySurplus, -15000)
  assert.equal(r.savingsRate, -20)
  assert.equal(r.emiToIncome, 20)
  assert.equal(r.emergencyCoverage, 3.2)
})

import { assess, rating, insights } from '../src/calculations/health.ts'

const health = (patch = {}, target = 6) => assess({ ...demo, ...patch }, target)
const points = patch => health(patch).parts.map(p => p.points)

test('round only the final score and share the target with projections', () => {
  assert.equal(health().score, 85)
  assert.equal(health({}, 12).score, 75)
  assert.equal(assess(project(demo, 'Relocation'), 6).score, 83)
  assert.equal(health({ debt: 0, assets: 0, liquid: 240000 }).score, 100)
  assert.equal(health({ salary: 1000, liquid: 0, debt: 900000 }).score, 0)
})

test('all classification boundaries', () => {
  assert.deepEqual([0,39,40,59,60,79,80,100].map(rating), [
    'Vulnerable','Vulnerable','Needs Attention','Needs Attention','Good','Good','Strong','Strong'])
})

test('savings interpolation, cap and negative surplus override', () => {
  const base = { salary: 100000, investments: 0 }
  for (const [essential, expected] of [[80000,0],[70000,15],[60000,30],[50000,30]]) {
    assert.equal(points({ ...base, essential })[0], expected)
  }
  const deficit = health({ investments: 50000 })
  assert.ok(deficit.metrics.savingsRate > 20)
  assert.equal(deficit.parts[0].points, 0)
})

test('emergency and EMI thresholds', () => {
  for (const [liquid, expected] of [[0,0],[114000,15],[228000,30],[300000,30]]) {
    assert.equal(points({ liquid })[1], expected)
  }
  for (const [emi, expected] of [[0,25],[10000,25],[30000,12.5],[50000,0],[70000,0]]) {
    assert.equal(points({ salary: 100000, emi })[2], expected)
  }
})

test('debt-free, equal debt, excessive debt and undefined asset ratio', () => {
  assert.equal(points({ assets: 0, debt: 0 })[3], 15)
  assert.equal(points({ debt: 400000 })[3], 7.5)
  assert.equal(points({ debt: 800000 })[3], 0)
  assert.equal(points({ debt: 9000000 })[3], 0)
  assert.equal(health({ assets: 0 }).score, null)
})

test('missing values, zero income and undefined denominators explain N/A', () => {
  for (const result of [assess(null,6),health({ debt: undefined }),health({ salary: 0 }),
      health({ essential: 0, emi: 0 }),health({},0),health({},NaN)]) {
    assert.equal(result.score, null)
    assert.ok(result.reasons.length)
  }
})

test('insights prioritize cash deficits and debt before allocation', () => {
  const input = { ...demo, salary: 0, debt: 900000 }
  const items = insights(input, assess(input,6), String)
  assert.deepEqual(items.map(i => i.title), ['Cash flow','Debt burden','Emergency savings','Income allocation'])
  assert.doesNotMatch(JSON.stringify(items), /NaN|Infinity/)
})

test('large INR balances and paise preserve a small surplus and negative net worth', () => {
  const result = calculate({
    salary: 10000000000000.25, essential: 9000000000000, lifestyle: 500000000000,
    emi: 400000000000, investments: 100000000000, liquid: 0,
    assets: 12000000000000, debt: 12000000000000.75,
  })
  assert.equal(result.monthlySurplus, 0.25)
  assert.equal(result.netWorth, -0.75)
  assert.equal(result.emergencyCoverage, 0)
})

test('zero outflows and salary have undefined ratios and no invented score', () => {
  const empty = Object.fromEntries(Object.keys(demo).map(key => [key, 0]))
  assert.deepEqual(calculate(empty), {
    monthlySurplus: 0, netWorth: 0, savingsRate: null, emiToIncome: null,
    emergencyCoverage: null, investmentRate: null,
  })
  assert.equal(assess(empty, 6).score, null)
})

test('emergency coverage includes EMI even without essential expenses', () => {
  assert.equal(calculate({ ...demo, essential: 0 }).emergencyCoverage, 20)
  assert.equal(calculate({ ...demo, emi: 0 }).emergencyCoverage, 16 / 3)
})

test('component weights and half-point ties round correctly', () => {
  assert.deepEqual(health().parts.map(p => p.weight), [30, 30, 25, 15])
  const input = { salary: 100, essential: 72, lifestyle: 0, investments: 0, emi: 28,
    liquid: 0, assets: 100, debt: 55 }
  assert.equal(assess(input, 6).score, 21)
  assert.equal(assess({ ...input, debt: 55.01 }, 6).score, 20)
  for (const threshold of [40, 60, 80]) {
    // Base score 25 for EMI, zero for debt, up to 30 each for savings and reserves.
    const savings = threshold === 40 ? 0 : 20
    const required = 100 - savings
    const liquid = (threshold - 0.5 - 25 - savings * 1.5) * required / 5
    const values = { ...input, essential: required, emi: 0, assets: 1000, debt: 1000, liquid }
    assert.equal(assess(values, 6).score, threshold)
    assert.equal(assess({ ...values, liquid: liquid - 0.01 }, 6).score, threshold - 1)
  }
})

test('actual insight amounts, priority and target changes use current inputs', () => {
  const messages = (input, target = 6) => insights(input, assess(input, target), String)
  const find = (items, title) => items.find(item => item.title === title).text
  const items = messages(demo)
  assert.match(find(items, 'Cash flow'), /25000 remains/)
  assert.match(find(items, 'Emergency savings'), /68000 more/)
  assert.match(find(items, 'Debt burden'), /37.5%.*8.4%/)
  assert.match(find(items, 'Income allocation'), /31.6%.*12.6%.*21.1%/)
  assert.match(find(messages(demo, 4), 'Emergency savings'), /cover the 4-month target/)
  assert.match(find(messages({ ...demo, salary: 70000 }), 'Cash flow'), /breaks even/)
  assert.match(messages({ ...demo, salary: 50000 })[0].text, /exceed pay by 20000/)
  assert.match(find(messages({ ...demo, salary: 0 }), 'Income allocation'), /30000.*12000.*20000 per month/)
  assert.match(find(messages({ ...demo, essential: 0, emi: 0 }), 'Emergency savings'), /undefined/)
})

test('scenario scores use one target, allow N/A on either side and preserve inputs', () => {
  const actual = Object.freeze({ ...demo })
  for (const [preset, score] of [['Career Switch',85], ['Relocation',83],
    ['Increased Investments',85], ['Temporary Income Loss',null]]) {
    assert.equal(assess(project(actual, preset), 6).score, score)
  }
  assert.equal(assess(project(actual, null, { essential: 0, emi: 0 }), 6).score, null)
  assert.equal(assess(project(actual, 'Relocation'), 12).score, 73)
  assert.equal(assess(project({ ...actual, salary: 0 }, null, { salary: 95000 }), 6).score, 85)
  assert.deepEqual(actual, demo)
})

import { expenseTotals, removeExpense } from '../src/calculations/expenses.ts'
import { readSaved } from '../src/inputs/storage.ts'

const transit = { name: 'Metro pass', amount: 2000, kind: 'Essential' }
const hobby = { name: 'Pottery', amount: 3000, kind: 'Lifestyle' }
const named = { ...demo, custom: [transit, hobby] }

test('custom costs match equivalent base expenses in metrics, score and insights', () => {
  const combined = { ...demo, essential: 32000, lifestyle: 15000 }
  assert.deepEqual(expenseTotals(named), { essential: 32000, lifestyle: 15000, required: 40000 })
  const result = calculate(named)
  assert.equal(result.monthlySurplus, 20000)
  assert.equal(result.savingsRate, 40000 / 95000 * 100)
  assert.equal(result.emergencyCoverage, 4)
  assert.deepEqual(assess(named, 6), assess(combined, 6))
  assert.deepEqual(insights(named, assess(named, 6), String),
    insights(combined, assess(combined, 6), String))
  assert.equal(assess(named, 6).score, 84)
})

test('changing classification changes coverage but not surplus', () => {
  const revised = { ...named, custom: [{ ...transit, kind: 'Lifestyle' }, hobby] }
  assert.equal(calculate(revised).emergencyCoverage, calculate(demo).emergencyCoverage)
  assert.equal(calculate(revised).monthlySurplus, calculate(named).monthlySurplus)
  assert.equal(calculate({ ...named, essential: 0, emi: 0 }).emergencyCoverage, 80)
})

test('third category can cause a deficit and loss of savings points', () => {
  const data = { ...named, custom: [...named.custom, { ...hobby, name: 'Travel', amount: 20000.01 }] }
  assert.equal(calculate(data).monthlySurplus, -0.01)
  assert.equal(assess(data, 6).parts[0].points, 0)
})

test('storage accepts legacy v1.0 records and round-trips named expenses', () => {
  for (const data of [demo, named, { ...demo, custom: [] }]) {
    assert.deepEqual(readSaved(JSON.stringify(data)), data)
  }
  assert.equal(readSaved('{'), null)
  assert.equal(readSaved(null), null)
})

test('invalid categories cannot enter calculations or saved records', () => {
  for (const custom of [null, [null], [{ ...transit, name: ' ' }], [{ ...hobby, name: 'EMIs' }],
    [{ ...hobby, name: 'x'.repeat(33) }], [{ ...hobby, kind: 'Other' }],
    [transit, { ...transit, name: ' METRO PASS ' }],
    ...[-1, 0.001, Infinity, '100', null].map(amount => [{ ...transit, amount }]),
    [1, 2, 3, 4].map(i => ({ ...transit, name: String(i) }))]) {
    const data = { ...demo, custom }
    assert.throws(() => calculate(data), RangeError)
    assert.equal(readSaved(JSON.stringify(data)), null)
  }
})

test('removal preserves remaining categories and restores original results', () => {
  const custom = removeExpense(named.custom, 0)
  assert.deepEqual(custom, [hobby])
  assert.equal(calculate({ ...demo, custom }).monthlySurplus, 22000)
  assert.deepEqual(calculate({ ...demo, custom: removeExpense(custom, 0) }), calculate(demo))
  assert.deepEqual(named.custom, [transit, hobby])
})

test('scenario totals count custom costs once without changing the original record', () => {
  const snapshot = JSON.stringify(named)
  assert.deepEqual(calculate(project(named, null)), calculate(named))
  const moved = project(named, 'Relocation')
  assert.equal(moved.essential, 38400)
  assert.equal(moved.lifestyle, 18000)
  assert.equal(calculate(moved).monthlySurplus, 10600)
  assert.equal(calculate(project(named, null, { essential: 30000 })).monthlySurplus, 22000)
  assert.equal(calculate(project(named, 'Temporary Income Loss')).monthlySurplus, -75000)
  assert.equal(JSON.stringify(named), snapshot)
})
