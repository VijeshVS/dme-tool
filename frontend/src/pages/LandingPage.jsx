import { Link } from 'react-router-dom'
import { APPLICATIONS } from '../applications.js'

const STEPS = [
  [
    'Set the shaft and the load',
    'Length, radius, material, and any combination of axial, bending and torsion. ' +
      'Or start from a preset and just move sliders.',
  ],
  [
    'It actually solves',
    'Gmsh builds a tetrahedral mesh and a sparse tet4 FEA solver runs it — usually in about a second.',
  ],
  [
    'Watch the load come on',
    'Drag the load slider and the shaft deforms while the von Mises stress colour builds with it. ' +
      'Every run ends with a safety verdict against yield, cross-checked against closed-form theory.',
  ],
]

// Industry 5.0 (European Commission) reframes digital industry around three
// pillars — human-centricity, sustainability, resilience — instead of
// efficiency alone. Each item below is how this tool, as built today,
// maps onto one of them. No digital-twin or sensor claims: it's a
// design-stage, browser-based preliminary-design tool.
const INDUSTRY_5 = [
  [
    'Human-centricity',
    'The engineer stays in the loop. ShaftScope gives instant what-if answers in the browser — ' +
      'no licence, no install, ~1 s a run — but surfaces its working (von Mises field, factor ' +
      'of safety, closed-form cross-check) for a human to judge, rather than acting as a black box. ' +
      'Animating how stress builds makes the physics legible to students, technicians and ' +
      'operators too, not just FEA specialists — upskilling the workforce Industry 5.0 puts first.',
  ],
  [
    'Sustainability',
    'Right-sizing instead of overdesigning. Seeing peak stress against yield lets a designer use ' +
      'enough material — not excess steel — so shafts are lighter, carry less embodied carbon and ' +
      'take less energy to spin. Iterating in the browser also means fewer physical prototypes ' +
      'and less scrap, and catching a stress concentration early means machines that fail less ' +
      'often and last longer: durability is a sustainability feature.',
  ],
  [
    'Resilience',
    'Designing against failure before it happens in service. The yield verdict and the animated ' +
      'stress build-up show where a shaft is vulnerable while that knowledge is still cheap to ' +
      'act on — fewer breakdowns, less unplanned downtime. And because a re-run takes a second, ' +
      'variant geometries and loads for custom, small-batch machines no longer queue behind an ' +
      'expensive FEA bottleneck.',
  ],
]

export default function LandingPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 lg:px-8">
      {/* ---------- Hero ---------- */}
      <section className="animate-fade-up mx-auto max-w-3xl pb-16 pt-16 text-center lg:pt-24">
        <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-50 sm:text-5xl">
          See stress <span className="text-accent">happen</span> —<br />
          not just the final result.
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-slate-400">
          ShaftScope runs a real finite-element solve on a shaft and animates how deformation
          and stress build up as the load increases — axial, bending, torsion, or all three at once.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            to="/analyze-load"
            className="flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-black shadow-lg transition hover:bg-amber-400"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor"><path d="M4 2l8 5-8 5z" /></svg>
            Analyze a shaft load
          </Link>
          <Link
            to="/applications"
            className="rounded-xl border border-line bg-panel px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:bg-panel2"
          >
            See shafts in machines →
          </Link>
        </div>
        <p className="mt-7 font-mono text-[12px] text-slate-500">
          Gmsh mesh · sparse tet4 solver · von Mises + yield verdict · ~1 s per run
        </p>
      </section>

      {/* ---------- How it works ---------- */}
      <section className="border-t border-line py-12">
        <h2 className="text-xl font-bold tracking-tight text-slate-50">How it works</h2>
        <div className="mt-6 grid gap-8 sm:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <div key={title}>
              <div className="font-mono text-[13px] font-bold text-accent">{i + 1}</div>
              <h3 className="mt-2 text-[15px] font-semibold text-slate-100">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Applications ---------- */}
      <section className="border-t border-line py-12">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-50">Shafts in machines</h2>
          <Link to="/applications" className="shrink-0 text-sm font-medium text-accent hover:underline">
            All applications →
          </Link>
        </div>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
          The same shaft, put to work. Each page runs its machine's load case on a
          shaft sitting in context — gears, pumps, pulleys and all.
        </p>
        <div className="mt-6 divide-y divide-line border-y border-line">
          {APPLICATIONS.map((app) => (
            <Link
              key={app.id}
              to={`/applications/${app.id}`}
              className="group flex items-baseline gap-4 px-2 py-3.5 transition hover:bg-panel2/60"
            >
              <span className="w-44 shrink-0 font-semibold text-slate-100 group-hover:text-accent max-sm:w-auto">
                {app.name}
              </span>
              <span className="hidden flex-1 text-sm text-slate-500 sm:block">{app.tagline}</span>
              <span className="ml-auto text-accent transition group-hover:translate-x-0.5">→</span>
            </Link>
          ))}
        </div>
      </section>

      {/* ---------- Industry 5.0 relevance ---------- */}
      <section className="border-t border-line py-12">
        <h2 className="text-xl font-bold tracking-tight text-slate-50">
          Why it matters for <span className="text-accent">Industry 5.0</span>
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
          Industry 4.0 automated production; Industry 5.0 asks what that technology is{' '}
          <em className="not-italic text-slate-200">for</em> — industry that is human-centric,
          sustainable and resilient. ShaftScope is a small, deliberate step in that direction: not
          a factory-floor digital twin (there is no live sensor feed), but the same idea at design
          stage — see the consequences of a load before committing material to it.
        </p>
        <div className="mt-6 grid gap-8 sm:grid-cols-3">
          {INDUSTRY_5.map(([title, text], i) => (
            <div key={title}>
              <div className="font-mono text-[13px] font-bold text-accent">5.0 · {i + 1}</div>
              <h3 className="mt-2 text-[15px] font-semibold text-slate-100">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Scope + CTA ---------- */}
      <section className="border-t border-line py-12">
        <p className="mx-auto max-w-2xl text-center text-sm leading-relaxed text-slate-500">
          Scope, honestly: solid cantilever shafts and static loads only — no bearings,
          fatigue, or hollow and stepped shafts yet. It's a teaching and preliminary-design
          tool, not a certification one.
        </p>
        <div className="mt-8 text-center">
          <Link
            to="/analyze-load"
            className="inline-flex rounded-xl bg-accent px-5 py-3 text-sm font-bold text-black shadow-lg transition hover:bg-amber-400"
          >
            Start with a preset →
          </Link>
        </div>
      </section>

      <footer className="border-t border-line py-6 text-center text-[12px] text-slate-600">
        ShaftScope — interactive shaft FEA ·{' '}
        <a
          href="https://github.com/VijeshVS/dme-tool"
          target="_blank" rel="noreferrer"
          className="underline-offset-2 hover:text-slate-300 hover:underline"
        >
          GitHub
        </a>
      </footer>
    </main>
  )
}
