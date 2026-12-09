import { useEffect, useRef } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import ControlPanel from '../components/ControlPanel.jsx'
import ApplicationScene from '../components/ApplicationScene.jsx'
import KpiCard, { verdictStyle } from '../components/KpiCard.jsx'
import { DisplacementChart, StressChart } from '../components/Charts.jsx'
import { getApplication } from '../applications.js'
import { paramsWithMaterial, useSimulation } from '../hooks/useSimulation.js'

export default function ApplicationDetail() {
  const { id } = useParams()
  const app = getApplication(id)
  if (!app) return <Navigate to="/applications" replace />
  return <ApplicationDetailInner key={app.id} app={app} />
}

function ApplicationDetailInner({ app }) {
  const sim = useSimulation(app.params)
  const { params, setParams, materials, backendOk, running, error, result, anyLoad, run } = sim
  const autoRan = useRef(false)

  // Auto-run this application's signature load case on arrival.
  useEffect(() => {
    if (autoRan.current) return
    autoRan.current = true
    run(paramsWithMaterial(app.params, materials))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const s = result?.summary
  const fos = s?.safety?.factor_of_safety
  const errPct = s?.analytical_error_pct

  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <aside className="w-full shrink-0 border-b border-line bg-panel px-4 py-4 lg:sticky lg:top-[57px] lg:h-[calc(100vh-57px)] lg:w-[340px] lg:overflow-y-auto lg:border-b-0 lg:border-r">
        <ControlPanel
          params={params}
          setParams={setParams}
          materials={materials}
          activePreset={null}
          showPresets={false}
          disabled={running}
        />
        {!anyLoad ? (
          <p className="mt-4 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            Enable at least one load above to run the simulation.
          </p>
        ) : null}
        {backendOk === false ? (
          <p className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-200">
            Backend unreachable. Start it with <span className="font-mono">uvicorn backend.app:app --port 8000</span> (see README).
          </p>
        ) : null}
      </aside>

      <main className="min-w-0 flex-1 space-y-4 px-4 py-4 lg:px-6">
        <div className="flex flex-wrap items-start gap-3">
          <div className="min-w-0">
            <Link to="/applications" className="text-xs font-semibold text-slate-500 transition hover:text-accent">
              ← All applications
            </Link>
            <h1 className="mt-0.5 text-xl font-extrabold tracking-tight text-slate-50">{app.name}</h1>
            <p className="text-sm text-slate-400">{app.tagline}</p>
          </div>
          <button
            onClick={() => run()}
            disabled={running || !anyLoad}
            className="ml-auto flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-black shadow-lg transition enabled:hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {running ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-black/30 border-t-black" />
                Meshing &amp; solving…
              </>
            ) : (
              <>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor"><path d="M3 1.8v10.4c0 .9 1 1.5 1.8 1L13 8c.7-.4.7-1.6 0-2L4.8.8C4 .3 3 .9 3 1.8Z" /></svg>
                Re-run Simulation
              </>
            )}
          </button>
        </div>

        {error ? (
          <div className="rounded-2xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            <span className="font-semibold">Simulation failed.</span> {error}
          </div>
        ) : null}

        <section className="rounded-2xl border border-line bg-panel p-4">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-200">Shaft in context — live stress field</h2>
            {s ? (
              <span className="ml-auto font-mono text-[11px] text-slate-500">
                {s.num_nodes.toLocaleString()} nodes · {s.num_elements.toLocaleString()} elements · solved in {s.total_time_s.toFixed(1)}s
              </span>
            ) : null}
          </div>
          <ApplicationScene
            mesh={result?.mesh}
            length={params.length}
            radius={params.radius}
            scene={app.scene}
            twist={!!result?.params?.load_type?.includes('torsion')}
          />
          <p className="mt-2 text-[11px] text-slate-600">
            Schematic context: solver shaft is fixed at the machine end (left). Real shafts sit in bearings — read patterns &amp; verdicts, not certification numbers.
          </p>
        </section>

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <KpiCard
            label="Peak von Mises stress"
            value={s ? `${(s.max_von_mises_Pa / 1e6).toFixed(2)} MPa` : '—'}
            sub={s ? `at node ${s.max_von_mises_node} · yield ${(s.yield_strength_Pa / 1e6 || 0).toFixed(0)} MPa` : 'Running…'}
          />
          <KpiCard
            label="Max displacement"
            value={s ? `${(s.max_displacement_m * 1000).toFixed(3)} mm` : '—'}
            sub={s ? `at node ${s.max_displacement_node}` : 'Running…'}
          />
          <KpiCard
            label="Analytical cross-check"
            value={s ? `${(s.analytical.von_mises_Pa / 1e6).toFixed(2)} MPa` : '—'}
            sub={s && errPct != null ? `FEA is ${errPct >= 0 ? '+' : ''}${errPct.toFixed(1)}% vs closed-form` : 'Beam-theory peak stress'}
            badge={s && errPct != null ? (
              <span className={`rounded-full border px-2 py-0.5 font-mono text-[11px] ${Math.abs(errPct) <= 15 ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' : 'border-amber-500/40 bg-amber-500/10 text-amber-300'}`}>
                {errPct >= 0 ? '+' : ''}{errPct.toFixed(1)}%
              </span>
            ) : null}
          />
          <KpiCard
            label="Safety vs yield"
            value={s ? (fos != null && isFinite(fos) ? `FoS ${fos.toFixed(2)}` : '—') : '—'}
            sub={s ? s.material_name : 'Verdict against material yield'}
            badge={s ? (
              <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${verdictStyle(s.safety.verdict)}`}>
                {s.safety.verdict}
              </span>
            ) : null}
          />
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <InsightCard title="How the load gets in" text={app.howLoaded} />
          <InsightCard title="Where the stress peaks" text={app.wherePeaks} />
          <div className="rounded-2xl border border-line bg-panel p-4">
            <h3 className="mb-2 text-sm font-semibold text-slate-200">What to watch out for</h3>
            <ul className="space-y-1.5 text-[13px] leading-relaxed text-slate-400">
              {app.watchOut.map((w) => (
                <li key={w} className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                  {w}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="rounded-2xl border border-accent-dim/50 bg-accent/5 p-4">
          <h3 className="text-sm font-semibold text-accent">Design tip</h3>
          <p className="mt-1 text-[13px] leading-relaxed text-slate-300">{app.designTip}</p>
          <p className="mt-2 text-[11px] text-slate-500">
            Try it: change a load or the radius in the panel, hit Re-run, and watch the KPI cards + stress colours respond.
          </p>
        </div>

        {result ? (
          <div className="grid gap-4 xl:grid-cols-2">
            <StressChart profiles={result.profiles} />
            <DisplacementChart profiles={result.profiles} />
          </div>
        ) : null}
      </main>
    </div>
  )
}

function InsightCard({ title, text }) {
  return (
    <div className="rounded-2xl border border-line bg-panel p-4">
      <h3 className="mb-2 text-sm font-semibold text-slate-200">{title}</h3>
      <p className="text-[13px] leading-relaxed text-slate-400">{text}</p>
    </div>
  )
}
