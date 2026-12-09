import { useState } from 'react'
import ControlPanel from '../components/ControlPanel.jsx'
import ShaftViewer3D from '../components/ShaftViewer3D.jsx'
import KpiCard, { verdictStyle } from '../components/KpiCard.jsx'
import { DisplacementChart, HistogramChart, StressChart } from '../components/Charts.jsx'
import { FALLBACK_MATERIALS, PRESETS } from '../presets.js'
import { paramsWithMaterial, useSimulation } from '../hooks/useSimulation.js'

export default function StudioPage() {
  const [activePreset, setActivePreset] = useState(PRESETS[0].id)
  const sim = useSimulation(paramsWithMaterial(PRESETS[0].params, FALLBACK_MATERIALS))
  const { params, setParams, materials, backendOk, running, error, result, anyLoad, run } = sim

  const applyPreset = (preset) => {
    setParams(paramsWithMaterial(preset.params, materials))
    setActivePreset(preset.id)
  }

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

      <main className="min-w-0 flex-1 space-y-4 px-4 py-4 lg:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium sm:flex ${
            backendOk ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
            : backendOk === false ? 'border-red-500/40 bg-red-500/10 text-red-300'
            : 'border-line bg-panel2 text-slate-400'}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${backendOk ? 'bg-emerald-400' : backendOk === false ? 'bg-red-400' : 'bg-slate-500'}`} />
            {backendOk ? 'Solver connected' : backendOk === false ? 'Solver offline' : 'Connecting…'}
          </span>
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
                Run Simulation
              </>
            )}
          </button>
        </div>

        {error ? (
          <div className="rounded-2xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            <span className="font-semibold">Simulation failed.</span> {error}
          </div>
        ) : null}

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
  )
}
