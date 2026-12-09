import { Link } from 'react-router-dom'
import { APPLICATIONS } from '../applications.js'

const ICONS = {
  drivetrain: (
    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 9V4M14.6 10.4 19 6M15 12h5M14.6 13.6 19 18M12 15v5M9.4 13.6 5 18M9 12H4M9.4 10.4 5 6" />
    </svg>
  ),
  pump: (
    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <rect x="2.5" y="9" width="8" height="6" rx="1.5" />
      <path d="M10.5 12h4M14.5 12c2.8 0 5-2 5-4.5H17M19.5 7.5c.6 1.5.6 3 0 4.5" />
      <circle cx="17" cy="12" r="1.6" />
    </svg>
  ),
  gearbox: (
    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <circle cx="9" cy="9" r="3.2" />
      <path d="M9 4.5V2.8M12.6 6.2l1.5-1.4M13.5 9h1.7M12.6 11.8l1.5 1.4M9 13.5v1.7M5.4 11.8 3.9 13.2M4.5 9H2.8M5.4 6.2 3.9 4.8" />
      <circle cx="16.5" cy="16.5" r="2.4" />
      <path d="M16.5 12.9v-1.2M19.8 14.7l1.1-1M20.1 16.5h1.2M19.8 18.3l1.1 1M16.5 20.1v1.2M13.2 18.3l-1.1 1M12.9 16.5H11.7M13.2 14.7l-1.1-1" />
    </svg>
  ),
  cantilever: (
    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M4 4v16M4 5h13M4 19h13" />
      <path d="M4 8l3 2.5M4 16l3-2.5" />
      <path d="M17 5v3.5M17 8.5l-1.8 2M17 8.5l1.8 2" />
      <path d="M4 12h11" strokeDasharray="2.5 2.5" />
    </svg>
  ),
}

export default function ApplicationsGallery() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 lg:px-8">
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-50">
        Shafts in the real world
      </h1>
      <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-400">
        Pick a machine, and the shaft inside it — with its real load case already applied.
        Watch where the stress peaks, see whether it passes, and learn what fails first.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {APPLICATIONS.map((app) => (
          <Link
            key={app.id}
            to={`/applications/${app.id}`}
            className="group rounded-2xl border border-line bg-panel p-5 transition hover:border-accent/70 hover:bg-panel2"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-accent/10 text-accent">
                {ICONS[app.scene]}
              </div>
              <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-300">
                {app.failureTag}
              </span>
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-50 group-hover:text-accent">{app.name}</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-400">{app.tagline}</p>
            <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-slate-500">{app.howLoaded}</p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-accent">
              Simulate this shaft
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="transition group-hover:translate-x-0.5">
                <path d="M2 7h9M8 3.5 11.5 7 8 10.5" />
              </svg>
            </span>
          </Link>
        ))}
      </div>

      <p className="mt-6 rounded-xl border border-line bg-panel px-4 py-3 text-xs leading-relaxed text-slate-500">
        Modelling note: the solver treats every shaft as fixed at one end (cantilever).
        Real drivetrain/pump/gearbox shafts sit in bearings at both ends — these scenes are
        schematic with realistic loads, so use the stress *patterns and safety verdicts*,
        not certification-grade numbers. See each page's insight panel.
      </p>
    </main>
  )
}
