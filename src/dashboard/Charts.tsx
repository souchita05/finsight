import { categories, type Breakdown } from '../calculations/assets'
import { Bar, BarChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Finances } from '../calculations'

export const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2,
})

const tooltip = {
  contentStyle: { background: '#061223', border: '1px solid #42546d', borderRadius: 10 },
  itemStyle: { color: '#fff' },
  formatter: (value: unknown) => inr.format(Number(value)),
  isAnimationActive: false, wrapperStyle: { zIndex: 10 },
}

export function Allocation({ data, surplus }: { data: Finances, surplus: number }) {
  const rows = [
    { name: 'Essentials', value: data.essential, fill: '#60a5fa' },
    { name: 'Lifestyle', value: data.lifestyle, fill: '#b89afa' },
    { name: 'EMIs', value: data.emi, fill: '#ffbd64' },
    { name: 'Investments', value: data.investments, fill: '#34d399' },
    ...(data.custom ?? []).map((item, index) => ({
      name: item.name, value: item.amount, fill: ['#fb8ca6', '#67e8f9', '#f0abfc'][index],
    })),
    ...(surplus > 0 ? [{ name: 'Surplus', value: surplus, fill: '#a3e635' }] : []),
  ]
  const total = data.salary - Math.min(surplus, 0)
  return <Distribution rows={rows} total={total} title="Income allocation"
    caption={surplus < 0 ? 'Outflows' : 'Take-home'} deficit={Math.max(0, -surplus)} />
}

export function AssetAllocation({ detail, total }: { detail: Breakdown, total: number }) {
  const rows = categories.map(([key, name, , fill]) => ({
    name, fill, value: detail.balances[key] ?? 0,
  })).filter(row => row.value > 0)
  return <Distribution rows={rows} total={total} title="Asset allocation" caption="Total assets" />
}

function Distribution({ rows, total, title, caption, deficit = 0 }: {
  rows: { name: string, fill: string, value: number }[]
  total: number
  title: string
  caption: string
  deficit?: number
}) {
  return (
    <section className="card">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-2 grid items-center gap-4 sm:grid-cols-[42%_1fr]">
        <div className="relative h-52 min-w-0">
          {total > 0 && <ResponsiveContainer width="100%" height="100%">
            <PieChart accessibilityLayer title={title + " in rupees. Use arrow keys to explore."}>
              <Pie data={rows.filter(row => row.value > 0)} dataKey="value" nameKey="name" rootTabIndex={-1}
                innerRadius="72%" outerRadius="96%" startAngle={90} endAngle={-270}
                stroke="#101c32" strokeWidth={3} cornerRadius={4} isAnimationActive={false} />
              <Tooltip {...tooltip} />
            </PieChart>
          </ResponsiveContainer>}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xs text-slate-400">{caption}</span>
            <strong className="max-w-28 text-center text-base wrap-anywhere">{inr.format(total)}</strong>
          </div>
        </div>
        {!rows.length && <p className="text-sm text-slate-400">Enter a balance to see your allocation.</p>}
        <dl className="min-w-0 divide-y divide-slate-700/60 text-sm">
          {rows.map(row => (
            <div key={row.name} className="flex flex-wrap items-center justify-between gap-1 py-2">
              <dt className="flex min-w-0 items-center gap-2 wrap-anywhere text-slate-300">
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: row.fill }} />{row.name}
              </dt>
              <dd className="font-medium">{inr.format(row.value)}</dd>
            </div>
          ))}
        </dl>
      </div>
      {deficit > 0 && <p role="alert" className="mt-3 rounded-lg bg-rose-400/10 p-3 text-sm text-rose-200">
        Monthly deficit of {inr.format(deficit)}. The chart shows total outflows.
      </p>}
    </section>
  )
}

export function Balances({ data }: { data: Finances }) {
  const rows = [
    { name: 'Total assets', amount: data.assets, fill: '#34d399' },
    { name: 'Outstanding debt', amount: data.debt, fill: '#fb8d93' },
  ]
  return (
    <section className="card">
      <h2 className="text-lg font-semibold">Assets vs debt</h2>
      <div className="mt-3 grid grid-cols-[auto_1fr_auto] items-center gap-x-2 text-xs sm:text-sm">
        {rows.map((row, i) => (
          <div key={row.name} className="contents">
            <span className="col-start-1 self-start text-slate-300 sm:self-center" style={{ gridRow: i + 1 }}>{row.name}</span>
            <span className="col-start-3 self-start text-right wrap-anywhere sm:self-center" style={{ gridRow: i + 1 }}>{inr.format(row.amount)}</span>
          </div>
        ))}
        <div className="col-span-3 col-start-1 row-span-2 row-start-1 mt-5 h-28 translate-y-1 sm:translate-y-0 min-w-0 sm:col-span-1 sm:col-start-2 sm:mt-0 sm:h-24">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart layout="vertical" data={rows} margin={{ top: 0, bottom: 0, left: 0, right: 0 }}
              accessibilityLayer title="Asset and debt balances in rupees. Use arrow keys to explore.">
              <XAxis type="number" hide domain={[0, Math.max(data.assets, data.debt) || 1]} />
              <YAxis type="category" dataKey="name" hide />
              <Bar dataKey="amount" name="Balance" barSize={14} radius={6} background={{ fill: '#20304a', radius: 6 }} isAnimationActive={false} />
              <Tooltip {...tooltip} cursor={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  )
}
