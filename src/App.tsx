import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ArrowRight, ChartNoAxesCombined, ChartPie, IndianRupee, LockKeyhole, Route, Wallet } from 'lucide-react'
import { savedInputs, startSession } from './inputs/session'

const Dashboard = lazy(() => import('./dashboard/Dashboard'))
type Mode = Parameters<typeof startSession>[0]

function Welcome({ start }: { start: (mode: Mode) => void }) {
  const [saved] = useState(() => !!savedInputs())
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { window.scrollTo(0, 0); heading.current?.focus({ preventScroll: true }) }, [])
  return (
    <div className="mx-auto max-w-6xl px-5 pb-10 sm:px-10">
      <div className="grid items-center gap-10 py-12 sm:py-20 lg:grid-cols-[1.4fr_1fr] lg:py-24">
        <div>
          <p className="mb-5 font-medium tracking-wide text-emerald-300">Understand your money. Plan your next move.</p>
          <h1 ref={heading} tabIndex={-1} className="max-w-xl text-5xl leading-[1.08] font-semibold tracking-tight outline-none sm:text-7xl">How financially healthy are you?</h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-slate-300">See where your salary goes, how long your savings could last and what a change in work or living costs could mean for you.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button className="primary" onClick={() => start('edit')}>Calculate my financial health <ArrowRight size={18} /></button>
            <button className="secondary" onClick={() => start('demo')}>Explore demo</button>
          </div>
          {saved && <button className="mt-4 cursor-pointer py-2 font-medium text-emerald-300 hover:underline" onClick={() => start('continue')}>Continue with saved financial data</button>}
          <p className="mt-6 flex items-center gap-2 text-sm text-slate-400"><LockKeyhole size={15} /> Your figures stay in this browser.</p>
        </div>
        <div aria-hidden="true" className="relative hidden aspect-square items-center justify-center rounded-full bg-radial from-emerald-400/20 via-teal-500/5 to-transparent lg:flex">
          <div className="absolute inset-1 rounded-full border border-teal-400/15" />
          <div className="absolute inset-[13%] rounded-full border border-dashed border-emerald-300/35" />
          <div className="absolute inset-[24%] rounded-full border border-emerald-300/25" />
          <div className="rounded-full border border-emerald-200/40 bg-linear-to-br from-emerald-300 to-teal-600 p-8 text-slate-950 shadow-2xl shadow-teal-400/30"><IndianRupee size={65} /></div>
          <Wallet className="orbit top-[12%] left-[16%]" />
          <ChartPie className="orbit right-[6%] bottom-[30%]" />
          <Route className="orbit bottom-[7%] left-[32%]" />
        </div>
      </div>
      <ol className="grid gap-4 border-t border-slate-700/70 pt-6 sm:grid-cols-3">
        {['Enter your figures', 'See your snapshot', 'Explore a life decision'].map((label, i) =>
          <li key={label} className="flex items-center gap-3 text-slate-300"><span className="text-sm font-semibold text-emerald-300">0{i + 1}</span>{label}</li>)}
      </ol>
    </div>
  )
}

export default function App() {
  const [mode, setMode] = useState<Mode | null>(null)
  const home = () => setMode(null)
  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top_right,#103039,transparent_45rem)]">
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-3 border-b border-slate-700/60 px-5 py-5 sm:px-8">
        <button className="flex cursor-pointer items-center gap-2 text-2xl font-bold tracking-tight" aria-label="FinSight home" onClick={home}>
          <ChartNoAxesCombined aria-hidden="true" className="rounded-xl bg-emerald-400 p-2 text-slate-950" size={40} />FinSight
        </button>
        {mode && <button className="cursor-pointer text-sm text-slate-300 hover:text-emerald-300" onClick={home}>{mode === 'demo' ? 'Exit demo' : 'Back to welcome'}</button>}
      </header>
      {mode ? <Suspense fallback={<p className="p-10 text-center" role="status">Loading FinSight…</p>}>
        <Dashboard key={mode} mode={mode} explore={() => setMode('demo')} />
      </Suspense> : <Welcome start={setMode} />}
    </main>
  )
}
