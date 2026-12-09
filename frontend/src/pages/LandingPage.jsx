import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import ShaftViewer3D from '../components/ShaftViewer3D.jsx'
import { FALLBACK_MATERIALS, PRESETS } from '../presets.js'
import { paramsWithMaterial, useSimulation } from '../hooks/useSimulation.js'

const ANCHORS = [
  ['#problem', 'Problem Statement'],
  ['#existing', 'Existing Systems'],
  ['#objectives', 'Objectives'],
  ['#solution', 'Our Solution'],
  ['#result', 'Result'],
]

function SectionHeading({ eyebrow, title, id }) {
  return (
    <div id={id} className="scroll-mt-24">
      <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent">{eyebrow}</div>
      <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-50 sm:text-3xl">{title}</h2>
    </div>
  )
}

const EXISTING_SYSTEMS = [
  {
    name: 'Commercial FEA suites',
    examples: 'ANSYS · Abaqus · SolidWorks Simulation',
    strength: 'Comprehensive physics, industry-trusted, huge feature sets.',
    limitation: 'High licensing costs, steep learning curves and heavy installations — impractical for classrooms and quick preliminary checks.',
  },
  {
    name: 'Open-source solvers & scripts',
    examples: 'Gmsh · CalculiX · FEniCS · custom Python scripts',
    strength: 'Free, programmable and transparent — you own the whole pipeline.',
    limitation: 'CLI/text-driven: output is raw numbers or static images. No integrated GUI, no animated stress progression — and building one demands both FEM and 3D-graphics expertise.',
  },
  {
    name: 'Traditional teaching methods',
    examples: 'Theory derivations · textbooks · static diagrams',
    strength: 'Builds strong analytical foundations (σ = P/A, τ = T·r/J …).',
    limitation: 'Static and single-frame: a final deformed shape or one stress contour cannot show how stress builds up as load increases, or where concentration begins.',
  },
]

const OBJECTIVES = [
  {
    title: 'Make FEA accessible',
    text: 'A browser-based tool with no licence cost and no heavyweight install, usable in classrooms and for early design exploration.',
  },
  {
    title: 'Simplify the input process',
    text: 'One-click ready-made scenarios, sliders and a material library replace cryptic solver input files — geometry, material and loads in seconds.',
  },
  {
    title: 'Animate the physics',
    text: 'Show the progression of deformation and stress concentration as load is applied — a load slider and play animation, not just a final frame.',
  },
  {
    title: 'Stay engineering-credible',
    text: 'Real Gmsh tetrahedral meshes, a sparse tet4 FEA solver, von Mises stress, factor-of-safety vs yield, and a closed-form analytical cross-check on every run.',
  },
  {
    title: 'Connect to real machines',
    text: 'Application pages place the shaft inside a drivetrain, pump, gearbox or cantilever arm so learners see context, not an isolated cylinder.',
  },
  {
    title: 'Support preliminary design',
    text: 'Rapid what-if sizing — change radius, material or load and instantly see stress, deflection and safety verdict before CAD detail design or prototyping.',
  },
]

const PIPELINE = [
  {
    step: '01',
    title: 'Input',
    text: 'User picks a preset or tunes geometry, material and loads (axial / bending / torsion and combinations) in the web UI.',
  },
  {
    step: '02',
    title: 'Meshing',
    text: 'Gmsh generates a tetrahedral mesh of the shaft at the chosen element size — coarse for speed, fine for accuracy.',
  },
  {
    step: '03',
    title: 'FEA Solve',
    text: 'A sparse tet4 solver assembles the stiffness matrix in vectorized chunks, applies boundary conditions and loads, and solves with a sparse direct method.',
  },
  {
    step: '04',
    title: 'Post-processing',
    text: 'Von Mises stress is recovered per node; the backend adds axial profiles, a stress histogram, the closed-form check (P/A, FLR/I, TR/J) and the yield safety verdict.',
  },
  {
    step: '05',
    title: 'Dynamic Visualisation',
    text: 'Three.js renders the deformed shaft coloured by stress. A load slider / play animation scales both deformation and the stress colour field progressively — including finite-twist rotation for torsion.',
  },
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
      <section className="grid items-center gap-8 pb-10 pt-10 lg:grid-cols-2 lg:pt-14">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-accent-dim/60 bg-accent/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-accent">
            Structural Mechanics · Finite Element Analysis
          </span>
          <h1 className="mt-4 text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-50 sm:text-5xl">
            See stress <span className="text-accent">happen</span> —<br />
            not just the result.
          </h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-slate-400">
            An interactive shaft FEA tool that animates how deformation and stress
            concentration <span className="font-medium text-slate-200">build up as load increases</span> —
            turning static textbook diagrams into intuition you can play with.
            Axial, bending, torsion and combined loads, solved live in your browser.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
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
              Explore real applications →
            </Link>
          </div>
          <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 font-mono text-[12px] text-slate-500">
            <span><span className="text-slate-200">3</span> load types + combos</span>
            <span><span className="text-slate-200">6</span> materials</span>
            <span><span className="text-slate-200">4</span> machine contexts</span>
            <span><span className="text-slate-200">&lt;1s</span> typical solves</span>
            <span><span className="text-slate-200">Free</span> &amp; open-source</span>
          </div>
          <nav className="mt-8 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] font-medium">
            {ANCHORS.map(([href, label]) => (
              <a key={href} href={href} className="text-slate-400 underline-offset-4 transition hover:text-accent hover:underline">
                {label}
              </a>
            ))}
          </nav>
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
          <p className="mt-2 text-[11px] leading-relaxed text-slate-600">
            Drag the load slider or press <span className="text-slate-400">Animate load</span> — colour
            intensity follows stress as it builds. This is the dynamic visualisation at the heart of the project.
          </p>
        </div>
      </section>

      {/* ---------- Problem Statement ---------- */}
      <section className="border-t border-line py-12">
        <SectionHeading id="problem" eyebrow="01 · Problem Statement" title="FEA is fundamental — but hard to grasp" />
        <div className="mt-5 grid gap-6 lg:grid-cols-5">
          <div className="space-y-4 text-[15px] leading-relaxed text-slate-400 lg:col-span-3">
            <p>
              Structural mechanics and finite element analysis are fundamental to engineering design,
              yet concepts like <span className="font-medium text-slate-200">stress concentration</span>,{' '}
              <span className="font-medium text-slate-200">deformation</span>, and the{' '}
              <span className="font-medium text-slate-200">time-dependent response</span> of structures
              are notoriously hard to internalise. Traditional teaching relies on theoretical derivations
              and static diagrams; commercial packages are powerful but carry steep learning curves and
              high licensing costs that limit accessibility for education and preliminary design.
            </p>
            <p>
              For shafts under axial, bending and torsional loads, knowing the <em>final</em> deformed
              shape is not enough — engineers must feel how stress <span className="font-medium text-slate-200">builds
              up progressively</span> with load and where concentration first appears. Static images and
              single-frame contours hide exactly that dynamic story, weakening intuition about the
              load–response relationship.
            </p>
            <p>
              Existing open-source tools and simple scripts typically deliver either a numerical solution
              or a basic static plot — rarely a friendly interface with animated, time-dependent visual
              feedback. Building such a tool from scratch demands expertise in both numerical methods
              and 3D graphics.
            </p>
          </div>
          <div className="space-y-3 lg:col-span-2">
            <PainCard
              title="Static results hide the story"
              text="One final contour cannot show stress accumulating as load grows — the most instructive part."
            />
            <PainCard
              title="Commercial FEA is out of reach"
              text="Licence cost and learning curve put tools like ANSYS/Abaqus beyond many classrooms and quick checks."
            />
            <PainCard
              title="Scripts give numbers, not insight"
              text="Open-source pipelines output tables and still images; the visualisation must be built separately, by hand."
            />
            <div className="rounded-xl border border-accent-dim/50 bg-accent/5 px-4 py-3 text-[13px] leading-relaxed text-slate-300">
              <span className="font-semibold text-accent">The technical challenge:</span> our first attempt
              animated deformation with a load slider, but the stress colour field did not change
              progressively. Fixing that — refined data handling and rendering so colour tracks load —
              became a core part of this project (see <a href="#solution" className="underline underline-offset-2 hover:text-accent">Solution</a>).
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Existing Systems ---------- */}
      <section className="border-t border-line py-12">
        <SectionHeading id="existing" eyebrow="02 · Existing Systems" title="What exists today — and the gap" />
        <div className="mt-6 overflow-hidden rounded-2xl border border-line">
          <div className="hidden grid-cols-12 bg-panel2 px-5 py-3 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500 lg:grid">
            <div className="col-span-3">System</div>
            <div className="col-span-4">Strengths</div>
            <div className="col-span-5">Limitations for learners &amp; preliminary design</div>
          </div>
          {EXISTING_SYSTEMS.map((sys, i) => (
            <div key={sys.name} className={`grid gap-2 px-5 py-4 lg:grid-cols-12 lg:gap-4 ${i % 2 ? 'bg-panel' : 'bg-panel2/50'}`}>
              <div className="lg:col-span-3">
                <div className="font-semibold text-slate-100">{sys.name}</div>
                <div className="mt-0.5 font-mono text-[11px] text-slate-500">{sys.examples}</div>
              </div>
              <p className="text-sm leading-relaxed text-slate-400 lg:col-span-4">{sys.strength}</p>
              <p className="text-sm leading-relaxed text-slate-400 lg:col-span-5">{sys.limitation}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm leading-relaxed text-slate-400">
          <span className="font-semibold text-accent">The missing middle:</span> a tool that is simultaneously
          accessible, interactive and dynamic — credible numerics underneath, intuitive animation on top.
          That gap is what we set out to fill.
        </p>
      </section>

      {/* ---------- Objectives ---------- */}
      <section className="border-t border-line py-12">
        <SectionHeading id="objectives" eyebrow="03 · Objectives" title="What we set out to build" />
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {OBJECTIVES.map((o, i) => (
            <div key={o.title} className="rounded-2xl border border-line bg-panel p-4 transition hover:border-accent/50">
              <div className="font-mono text-sm font-bold text-accent">{String(i + 1).padStart(2, '0')}</div>
              <h3 className="mt-2 font-semibold text-slate-100">{o.title}</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-slate-400">{o.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Our Solution / Methodology ---------- */}
      <section className="border-t border-line py-12">
        <SectionHeading id="solution" eyebrow="04 · Our Solution" title="Methodology — from input to animation" />
        <div className="mt-6 grid gap-3 md:grid-cols-3 xl:grid-cols-5">
          {PIPELINE.map((step, i) => (
            <div key={step.step} className="relative rounded-2xl border border-line bg-panel p-4">
              <div className="font-mono text-sm font-bold text-accent">{step.step}</div>
              <h3 className="mt-2 font-semibold text-slate-100">{step.title}</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-slate-400">{step.text}</p>
              {i < PIPELINE.length - 1 ? (
                <svg className="absolute -right-3 top-1/2 z-10 hidden -translate-y-1/2 text-slate-600 xl:block" width="20" height="14" viewBox="0 0 20 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M2 7h14M12 2.5 16.5 7 12 11.5" />
                </svg>
              ) : null}
            </div>
          ))}
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-line bg-panel p-5">
            <h3 className="text-sm font-semibold text-slate-100">The key challenge — and its fix</h3>
            <p className="mt-2 text-[13px] leading-relaxed text-slate-400">
              The first slider prototype deformed the geometry but the stress colours stayed frozen —
              geometry and colour were driven by disconnected data paths. The fix made the renderer
              load-aware end-to-end: the solver returns the full nodal von Mises field, and every frame
              scales <span className="font-mono text-slate-200">colour ∝ stress × load fraction</span> alongside
              deformation. Two companion corrections were needed for honest animation: nodal torsion
              forces are normalised so the resultant torque equals the requested N·m exactly, and the
              result file stores undeformed points plus a Displacement field (previously viewers
              double-applied deformation).
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-panel p-5">
            <h3 className="text-sm font-semibold text-slate-100">Technology stack</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {[
                ['React + Vite', 'web UI & routing'],
                ['Tailwind CSS', 'styling'],
                ['Three.js', '3D deformed-shaft rendering'],
                ['Recharts', 'stress / displacement / histogram'],
                ['FastAPI', 'solver service API'],
                ['Gmsh', 'tetrahedral meshing'],
                ['NumPy / SciPy sparse', 'custom tet4 FEA core'],
                ['meshio', 'VTK result exchange'],
              ].map(([name, desc]) => (
                <span key={name} className="rounded-lg border border-line bg-panel2 px-2.5 py-1.5 text-[12px] text-slate-300">
                  <span className="font-semibold text-slate-100">{name}</span>
                  <span className="text-slate-500"> — {desc}</span>
                </span>
              ))}
            </div>
            <p className="mt-3 text-[13px] leading-relaxed text-slate-400">
              The same solver powers the free-form Analyze Load page and four guided application pages
              (drivetrain, motor/pump, gearbox, cantilever) — one physics core, many contexts.
            </p>
          </div>
        </div>
      </section>

      {/* ---------- Result ---------- */}
      <section className="border-t border-line py-12">
        <SectionHeading id="result" eyebrow="05 · Result" title="Outcome — the challenge, addressed" />
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <ResultStat
            value={s ? `${(s.max_von_mises_Pa / 1e6).toFixed(2)} MPa` : '—'}
            label="Peak von Mises (live demo run)"
            sub={s ? `FoS ${s.safety.factor_of_safety?.toFixed(2) ?? '—'} · ${s.safety.verdict}` : 'Combined titanium preset, solved above'}
          />
          <ResultStat value="< 1 s" label="Typical preset solve" sub="Gmsh meshing + sparse solve, server-side" />
          <ResultStat value="17 / 17" label="Automated tests passing" sub="Assembly vs reference, patch test, torsion resultant, payload builders" />
          <ResultStat
            value={s && s.analytical_error_pct != null ? `${s.analytical_error_pct >= 0 ? '+' : ''}${s.analytical_error_pct.toFixed(1)}%` : '—'}
            label="FEA vs analytical (live demo)"
            sub="Closed-form peak stress shown beside every FEA run for credibility"
          />
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-line bg-panel p-5">
            <h3 className="text-sm font-semibold text-slate-100">What was achieved</h3>
            <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-slate-400">
              <Bullet>Dynamic visualisation works: load slider and play animation progressively build both deformation and stress colour — the original technical challenge is resolved.</Bullet>
              <Bullet>Accessible to non-specialists: presets, sliders and transcripts of real machine load cases replace solver input files.</Bullet>
              <Bullet>Engineering-credible numbers: real meshes, von Mises stress, yield safety verdict and an analytical cross-check accompany every result.</Bullet>
              <Bullet>Contextual learning: four application pages show the same physics inside drivetrains, pumps, gearboxes and cantilever arms.</Bullet>
            </ul>
          </div>
          <div className="rounded-2xl border border-line bg-panel p-5">
            <h3 className="text-sm font-semibold text-slate-100">Limitations &amp; future scope</h3>
            <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-slate-400">
              <Bullet>Solver models a cantilever-fixed solid shaft; bearing-supported, hollow and stepped shafts are future work.</Bullet>
              <Bullet>Linear-elastic statics only — fatigue life and modal (critical-speed) analysis are natural next modules.</Bullet>
              <Bullet>Tet4 elements are stiff in bending; quadratic tet10 elements would sharpen bending peaks.</Bullet>
              <Bullet>Application scenes are schematic machine context, not CAD-accurate assemblies.</Bullet>
            </ul>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-accent-dim/50 bg-accent/5 px-5 py-4">
          <div>
            <div className="font-semibold text-slate-50">Try the load–response story yourself</div>
            <div className="text-sm text-slate-400">Raise the load step by step and watch stress concentration appear.</div>
          </div>
          <div className="ml-auto flex flex-wrap gap-2">
            <Link to="/analyze-load" className="rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-black transition hover:bg-amber-400">
              Analyze a shaft →
            </Link>
            <a
              href="https://github.com/VijeshVS/dme-tool"
              target="_blank" rel="noreferrer"
              className="rounded-xl border border-line bg-panel px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-slate-500"
            >
              View source on GitHub
            </a>
          </div>
        </div>
      </section>

      <footer className="border-t border-line py-6 text-center text-[12px] text-slate-600">
        ShaftScope — interactive shaft FEA for education and preliminary design · Linear-elastic tet4 solver · Gmsh meshing
      </footer>
    </main>
  )
}

function PainCard({ title, text }) {
  return (
    <div className="rounded-xl border border-line bg-panel px-4 py-3">
      <div className="text-[13px] font-semibold text-slate-200">{title}</div>
      <p className="mt-0.5 text-[13px] leading-relaxed text-slate-400">{text}</p>
    </div>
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
