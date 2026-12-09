import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import ShaftViewer3D from '../components/ShaftViewer3D.jsx'
import { FALLBACK_MATERIALS, PRESETS } from '../presets.js'
import { paramsWithMaterial, useSimulation } from '../hooks/useSimulation.js'

function SectionHeading({ eyebrow, title, id }) {
  return (
    <div id={id} className="scroll-mt-24">
      <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent">{eyebrow}</div>
      <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-50">{title}</h2>
    </div>
  )
}

const EXISTING_SYSTEMS = [
  {
    name: 'Commercial FEA suites',
    examples: 'ANSYS · Abaqus · SolidWorks',
    strength: 'Powerful, industry-trusted',
    limitation: 'Costly licences, steep learning curve, heavy installs',
  },
  {
    name: 'Open-source solvers & scripts',
    examples: 'Gmsh · CalculiX · FEniCS',
    strength: 'Free and programmable',
    limitation: 'CLI-driven, static output — no GUI, no animated stress',
  },
  {
    name: 'Traditional teaching',
    examples: 'Derivations · textbooks · diagrams',
    strength: 'Strong theory',
    limitation: 'Static and single-frame — hides how stress builds up',
  },
]

const OBJECTIVES = [
  ['Make FEA accessible', 'Browser-based, no licence or heavy install — for classrooms and early design.'],
  ['Simplify input', 'Presets, sliders and a material library instead of solver input files.'],
  ['Animate the physics', 'Deformation and stress concentration shown progressively as load increases.'],
  ['Stay credible', 'Real Gmsh meshes, sparse FEA, von Mises stress, FoS vs yield, analytical cross-check.'],
  ['Connect to real machines', 'Drivetrain, pump, gearbox and cantilever contexts — not an isolated cylinder.'],
  ['Support preliminary design', 'Instant what-if sizing before CAD detail design or prototyping.'],
]

const PIPELINE = [
  ['Input', 'Preset or sliders: geometry, material, loads.'],
  ['Meshing', 'Gmsh tetrahedral mesh at chosen resolution.'],
  ['FEA solve', 'Sparse tet4 assembly + direct solve.'],
  ['Post-processing', 'Von Mises field, profiles, histogram, safety verdict.'],
  ['Dynamic visualisation', 'Three.js: deformation + stress colour scale with load.'],
]

export default function LandingPage() {
  const sim = useSimulation(paramsWithMaterial(PRESETS[3].params, FALLBACK_MATERIALS))
  const { result, backendOk, run } = sim
  const autoRan = useRef(false)

  useEffect(() => {
    if (autoRan.current) return
    autoRan.current = true
    run(paramsWithMaterial(PRESETS[3].params, FALLBACK_MATERIALS))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const s = result?.summary

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 lg:px-8">
      {/* ---------- Hero ---------- */}
      <section className="grid items-center gap-10 pb-14 pt-12 lg:grid-cols-2 lg:pt-16">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-accent-dim/60 bg-accent/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-accent">
            Structural Mechanics · Finite Element Analysis
          </span>
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-50 sm:text-5xl">
            See stress <span className="text-accent">happen</span> —<br />
            not just the result.
          </h1>
          <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-slate-400">
            Interactive shaft FEA that animates how deformation and stress concentration
            build up as load increases — axial, bending, torsion and combined loads, solved live.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to="/analyze-load"
              className="flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-black shadow-lg transition hover:bg-amber-400"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor"><path d="M3 1.8v10.4c0 .9 1 1.5 1.8 1L13 8c.7-.4.7-1.6 0-2L4.8.8C4 .3 3 .9 3 1.8Z" /></svg>
              Analyze a shaft load
            </Link>
            <Link
              to="/applications"
              className="rounded-xl border border-line bg-panel px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:bg-panel2"
            >
              Explore applications →
            </Link>
          </div>
          <p className="mt-6 font-mono text-[12px] text-slate-500">
            3 load types · 6 materials · 4 machine contexts · &lt;1s solves
          </p>
        </div>

        <div className="animate-fade-up rounded-2xl border border-line bg-panel p-4" style={{ animationDelay: '120ms' }}>
          <div className="mb-2 flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-200">Live demo — combined titanium shaft</h2>
            <span className={`ml-auto flex items-center gap-1.5 text-[11px] font-medium ${backendOk ? 'text-emerald-300' : 'text-slate-500'}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${backendOk ? 'bg-emerald-400' : 'bg-slate-500'}`} />
              {backendOk ? 'Solver live' : 'Solver…'}
            </span>
          </div>
          <ShaftViewer3D
            mesh={result?.mesh}
            length={result?.params?.length ?? 0.8}
            twist={!!result?.params?.load_type?.includes('torsion')}
          />
          <p className="mt-2 text-[11px] text-slate-600">
            Drag the load slider — colour follows stress as it builds.
          </p>
        </div>
      </section>

      {/* ---------- Problem Statement ---------- */}
      <section className="border-t border-line py-14">
        <div className="mx-auto max-w-3xl">
          <SectionHeading id="problem" eyebrow="01 · Problem Statement" title="FEA is fundamental — but hard to grasp" />
          <div className="mt-5 space-y-4 text-[15px] leading-relaxed text-slate-400">
            <p>
              Stress concentration, deformation and the time-dependent response of structures are
              notoriously hard to internalise. Teaching relies on derivations and static diagrams;
              commercial packages bring steep learning curves and high licence costs.
            </p>
            <p>
              For shafts under axial, bending and torsion, the final deformed shape is not enough —
              engineers need to see stress <span className="font-medium text-slate-200">build up progressively</span> and
              where concentration first appears. Open-source scripts give numbers or static plots,
              rarely an animated, user-friendly visualisation.
            </p>
          </div>
          <div className="mt-6 rounded-xl border border-accent-dim/50 bg-accent/5 px-4 py-3 text-[13px] leading-relaxed text-slate-300">
            <span className="font-semibold text-accent">The technical challenge:</span> our first slider
            deformed the geometry but the stress colours stayed frozen. Making colour track load
            became a core part of the project — see <a href="#solution" className="underline underline-offset-2 hover:text-accent">Solution</a>.
          </div>
        </div>
      </section>

      {/* ---------- Existing Systems ---------- */}
      <section className="border-t border-line py-14">
        <div className="mx-auto max-w-3xl">
          <SectionHeading id="existing" eyebrow="02 · Existing Systems" title="What exists today — and the gap" />
          <div className="mt-6 overflow-hidden rounded-2xl border border-line">
            <div className="hidden grid-cols-12 bg-panel2 px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500 lg:grid">
              <div className="col-span-4">System</div>
              <div className="col-span-3">Strength</div>
              <div className="col-span-5">Limitation</div>
            </div>
            {EXISTING_SYSTEMS.map((sys, i) => (
              <div key={sys.name} className={`grid gap-1 px-5 py-3.5 lg:grid-cols-12 lg:gap-4 ${i % 2 ? 'bg-panel' : 'bg-panel2/50'}`}>
                <div className="lg:col-span-4">
                  <span className="font-semibold text-slate-100">{sys.name}</span>{' '}
                  <span className="font-mono text-[11px] text-slate-500">{sys.examples}</span>
                </div>
                <p className="text-sm text-slate-400 lg:col-span-3">{sys.strength}</p>
                <p className="text-sm text-slate-400 lg:col-span-5">{sys.limitation}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm text-slate-400">
            <span className="font-semibold text-accent">The missing middle:</span> accessible + interactive + dynamic.
          </p>
        </div>
      </section>

      {/* ---------- Objectives ---------- */}
      <section className="border-t border-line py-14">
        <div className="mx-auto max-w-3xl">
          <SectionHeading id="objectives" eyebrow="03 · Objectives" title="What we set out to build" />
          <ol className="mt-6 divide-y divide-line">
            {OBJECTIVES.map(([title, text], i) => (
              <li key={title} className="flex gap-4 py-3.5">
                <span className="font-mono text-sm font-bold text-accent">{String(i + 1).padStart(2, '0')}</span>
                <p className="text-sm leading-relaxed text-slate-400">
                  <span className="font-semibold text-slate-100">{title} — </span>{text}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- Our Solution / Methodology ---------- */}
      <section className="border-t border-line py-14">
        <div className="mx-auto max-w-4xl">
          <SectionHeading id="solution" eyebrow="04 · Our Solution" title="Methodology — from input to animation" />
          <ol className="mt-6 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {PIPELINE.map(([title, text], i) => (
              <li key={title} className="rounded-xl border border-line bg-panel px-3.5 py-3">
                <div className="font-mono text-[12px] font-bold text-accent">{String(i + 1).padStart(2, '0')}</div>
                <div className="mt-1 text-[13px] font-semibold text-slate-100">{title}</div>
                <p className="mt-0.5 text-[12px] leading-relaxed text-slate-500">{text}</p>
              </li>
            ))}
          </ol>

          <div className="mt-6 grid gap-6 text-[13px] leading-relaxed text-slate-400 sm:grid-cols-2">
            <p>
              <span className="font-semibold text-slate-100">Key challenge → fix.</span>{' '}
              The first slider moved geometry but not colour. The fix made the renderer load-aware:
              every frame scales <span className="font-mono text-slate-200">colour ∝ stress × load fraction</span>,
              with normalised torsion forces and undeformed-points output so animation stays honest.
            </p>
            <p>
              <span className="font-semibold text-slate-100">Stack.</span>{' '}
              React + Tailwind + Three.js frontend · FastAPI backend · Gmsh meshing ·
              custom sparse tet4 solver (NumPy/SciPy) · meshio/VTK exchange.
            </p>
          </div>
        </div>
      </section>

      {/* ---------- Result ---------- */}
      <section className="border-t border-line py-14">
        <div className="mx-auto max-w-4xl">
          <SectionHeading id="result" eyebrow="05 · Result" title="Outcome — the challenge, addressed" />
          <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <ResultStat
              value={s ? `${(s.max_von_mises_Pa / 1e6).toFixed(2)} MPa` : '—'}
              label="Peak von Mises — live demo"
              sub={s ? `FoS ${s.safety.factor_of_safety?.toFixed(2) ?? '—'} · ${s.safety.verdict}` : 'Solver running above'}
            />
            <ResultStat value="< 1 s" label="Typical preset solve" sub="Meshing + sparse solve, server-side" />
            <ResultStat value="17 / 17" label="Automated tests passing" sub="Assembly, patch test, torsion, payloads" />
            <ResultStat
              value={s && s.analytical_error_pct != null ? `${s.analytical_error_pct >= 0 ? '+' : ''}${s.analytical_error_pct.toFixed(1)}%` : '—'}
              label="FEA vs analytical — live demo"
              sub="Closed-form check shown on every run"
            />
          </div>

          <div className="mt-6 grid gap-6 text-[13px] leading-relaxed text-slate-400 sm:grid-cols-2">
            <div>
              <h3 className="mb-2 text-sm font-semibold text-slate-100">Achieved</h3>
              <ul className="space-y-1.5">
                <Bullet>Progressive stress + deformation animation — the original challenge, resolved.</Bullet>
                <Bullet>Accessible to non-specialists: presets and sliders instead of solver files.</Bullet>
                <Bullet>Credible numbers: von Mises, yield verdict and analytical check on every run.</Bullet>
              </ul>
            </div>
            <div>
              <h3 className="mb-2 text-sm font-semibold text-slate-100">Limitations &amp; future scope</h3>
              <ul className="space-y-1.5">
                <Bullet>Cantilever solid shafts only — bearing-supported, hollow/stepped shafts next.</Bullet>
                <Bullet>Statics only — fatigue and modal analysis are natural extensions.</Bullet>
                <Bullet>Tet4 bending is stiff; quadratic tet10 would sharpen peaks.</Bullet>
              </ul>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3 rounded-2xl border border-accent-dim/50 bg-accent/5 px-5 py-4">
            <div className="text-sm font-semibold text-slate-50">Try the load–response story yourself</div>
            <div className="ml-auto flex flex-wrap gap-2">
              <Link to="/analyze-load" className="rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-black transition hover:bg-amber-400">
                Analyze a shaft →
              </Link>
              <a
                href="https://github.com/VijeshVS/dme-tool"
                target="_blank" rel="noreferrer"
                className="rounded-xl border border-line bg-panel px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-slate-500"
              >
                GitHub
              </a>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-line py-6 text-center text-[12px] text-slate-600">
        ShaftScope — interactive shaft FEA for education and preliminary design
      </footer>
    </main>
  )
}

function ResultStat({ value, label, sub }) {
  return (
    <div className="rounded-2xl border border-line bg-panel px-4 py-3.5">
      <div className="font-mono text-[22px] font-bold leading-none text-slate-50">{value}</div>
      <div className="mt-1.5 text-[13px] font-medium text-slate-300">{label}</div>
      {sub ? <div className="mt-0.5 text-xs leading-snug text-slate-500">{sub}</div> : null}
    </div>
  )
}

function Bullet({ children }) {
  return (
    <li className="flex gap-2">
      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
      <span>{children}</span>
    </li>
  )
}
