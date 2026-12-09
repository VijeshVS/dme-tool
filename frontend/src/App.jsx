import { useEffect, useMemo, useState } from 'react'
import ControlPanel from './components/ControlPanel.jsx'
import ShaftViewer3D from './components/ShaftViewer3D.jsx'
import { DisplacementChart, HistogramChart, StressChart } from './components/Charts.jsx'
import { FALLBACK_MATERIALS, PRESETS } from './presets.js'
import { fetchHealth, fetchMaterials, simulate } from './api.js'

function paramsFromPreset(preset) {
  const m = FALLBACK_MATERIALS[preset.params.materialName]
  return {
    ...preset.params,
    E: m.E,
    nu: m.nu,
    yieldStrength: m.yield_strength,
  }
}

function KpiCard({ label, value, sub, badge }) {
  return (
    <div className="rounded-2xl border border-line bg-panel px-4 py-3.5">
      <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">{label}</div>
      <div className="mt-1 flex items-baseline gap-2">
        <span className="font-mono text-[22px] font-bold leading-none text-slate-50">{value}</span>
        {badge}
      </div>
      {sub ? <div className="mt-1.5 text-xs leading-snug text-slate-400">{sub}</div> : null}
    </div>
  )
}

const verdictStyle = (verdict = '') =>
  verdict.startsWith('PASS')
    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
    : verdict.startsWith('MARGINAL')
      ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
      : verdict.startsWith('FAIL')
        ? 'bg-red-500/15 text-red-300 border-red-500/40'
        : 'bg-slate-500/15 text-slate-300 border-slate-500/40'

export default function App() {
  const [params, setParams] = useState(() => paramsFromPreset(PRESETS[0]))
  const [materials, setMaterials] = useState(FALLBACK_MATERIALS)
  const [activePreset, setActivePreset] = useState(PRESETS[0].id)
  const [status, setStatus] = useState('idle') // idle | running | done | error
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)
  const [backendOk, setBackendOk] = useState(null) // null=unknown, bool

  useEffect(() => {
    let alive = true
    fetchHealth()
      .then((h) => { if (alive) setBackendOk(!!h.gmsh) })
      .catch(() => { if (alive) setBackendOk(false) })
    fetchMaterials()
      .then((m) => { if (alive && m && Object.keys(m).length) setMaterials(m) })
      .catch(() => {})
    return () => { alive = false }
  }, [])

  const applyPreset = (preset) => {
    const m = materials[preset.params.materialName] || FALLBACK_MATERIALS[preset.params.materialName]
    setParams({
      ...preset.params,
      E: m?.E ?? 200e9,
      nu: m?.nu ?? 0.3,
      yieldStrength: m?.yield_strength ?? null,
    })
    setActivePreset(preset.id)
    setError(null)
  }

  const anyLoad = useMemo(() => Object.values(params.loads).some((l) => l.on && l.value !== 0), [params.loads])
  const running = status === 'running'

  const run = async () => {
    setStatus('running')
    setError(null)
    try {
      const out = await simulate({
        length: params.length,
        radius: params.radius,
        E: params.E,
        nu: params.nu,
        element_size: params.elementSize,
        axial: params.loads.axial.on ? params.loads.axial.value : 0,
        bending: params.loads.bending.on ? params.loads.bending.value : 0,
        torsion: params.loads.torsion.on ? params.loads.torsion.value : 0,
        bending_x: params.bendingX,
        bending_y: params.bendingY,
        material_name: params.materialName,
        yield_strength: params.yieldStrength,
      })
      setResult(out)
      setStatus('done')
    } catch (e) {
      setError(e.message || 'Simulation failed')
      setStatus('error')
      setBackendOk(false)
    }
  }

  const s = result?.summary
  const fos = s?.safety?.factor_of_safety
  const errPct = s?.analytical_error_pct

  return (
    <div className="flex min-h-screen flex-col bg-ink text-slate-200">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-line bg-panel/95 backdrop-blur">
        <div className="flex flex-wrap items-center gap-3 px-4 py-3 lg:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-black">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <circle cx="12" cy="12" r="3.2" />
                <path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4M5.3 5.3l2.8 2.8M15.9 15.9l2.8 2.8M18.7 5.3l-2.8 2.8M8.1 15.9l-2.8 2.8" />
              </svg>
            </div>
            <div>
              <h1 className="text-[17px] font-extrabold leading-tight tracking-tight text-slate-50">
                Shaft<span className="text-accent">FEA</span> Studio
              </h1>
              <p className="text-[11.5px] leading-tight text-slate-500">3D finite-element analysis of circular shafts</p>
            </div>
          </div>

          <span className={`ml-2 hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium sm:flex ${
            backendOk ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
            : backendOk === false ? 'border-red-500/40 bg-red-500/10 text-red-300'
            : 'border-line bg-panel2 text-slate-400'}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${backendOk ? 'bg-emerald-400' : backendOk === false ? 'bg-red-400' : 'bg-slate-500'}`} />
            {backendOk ? 'Solver connected' : backendOk === false ? 'Solver offline' : 'Connecting…'}
          </span>

          <button
            onClick={run}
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
                Run Simulation
              </>
            )}
          </button>
        </div>
      </header>

      <div className="flex flex-1 flex-col lg:flex-row">
        {/* Sidebar */}
        <aside className="w-full shrink-0 border-b border-line bg-panel px-4 py-4 lg:sticky lg:top-[65px] lg:h-[calc(100vh-65px)] lg:w-[340px] lg:overflow-y-auto lg:border-b-0 lg:border-r">
          <ControlPanel
            params={params}
            setParams={setParams}
            materials={materials}
            activePreset={activePreset}
            onPreset={applyPreset}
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

        {/* Main */}
        <main className="min-w-0 flex-1 space-y-4 px-4 py-4 lg:px-6">
          {error ? (
            <div className="rounded-2xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
              <span className="font-semibold">Simulation failed.</span> {error}
            </div>
          ) : null}

          {/* KPI row */}
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <KpiCard
              label="Peak von Mises stress"
              value={s ? `${(s.max_von_mises_Pa / 1e6).toFixed(2)} MPa` : '—'}
              sub={s ? `at node ${s.max_von_mises_node} · yield ${(s.yield_strength_Pa / 1e6 || 0).toFixed(0)} MPa` : 'Run a simulation to compute'}
            />
            <KpiCard
              label="Max displacement"
              value={s ? `${(s.max_displacement_m * 1000).toFixed(3)} mm` : '—'}
              sub={s ? `at node ${s.max_displacement_node}` : 'Tip deflection of the shaft'}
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
              sub={s ? `${s.material_name}` : 'Verdict against material yield'}
              badge={s ? (
                <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${verdictStyle(s.safety.verdict)}`}>
                  {s.safety.verdict}
                </span>
              ) : null}
            />
          </div>

          {/* 3D viewer */}
          <section className="rounded-2xl border border-line bg-panel p-4">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-slate-200">Deformed shaft — stress field</h2>
              {s ? (
                <span className="ml-auto font-mono text-[11px] text-slate-500">
                  {s.num_nodes.toLocaleString()} nodes · {s.num_elements.toLocaleString()} elements · solved in {s.total_time_s.toFixed(1)}s
                </span>
              ) : null}
            </div>
            <ShaftViewer3D mesh={result?.mesh} length={params.length} twist={!!result?.params?.load_type?.includes('torsion')} />
          </section>

          {/* Charts */}
          {result ? (
            <div className="grid gap-4 xl:grid-cols-3">
              <StressChart profiles={result.profiles} />
              <DisplacementChart profiles={result.profiles} />
              <HistogramChart histogram={result.histogram} />
            </div>
          ) : (
            <div className="grid gap-4 text-sm text-slate-500 xl:grid-cols-3">
              {['Stress along shaft', 'Displacement along shaft', 'Stress distribution'].map((label) => (
                <div key={label} className="flex h-[220px] items-center justify-center rounded-2xl border border-dashed border-line bg-panel/60 px-4 text-center">
                  {label} chart will appear after your first run
                </div>
              ))}
            </div>
          )}

          <p className="pb-2 pt-1 text-center text-[11px] text-slate-600">
            Linear-elastic tet4 FEA · Gmsh meshing · cantilever (base fixed) · bending load at the closest free-end node
          </p>
        </main>
      </div>
    </div>
  )
}
