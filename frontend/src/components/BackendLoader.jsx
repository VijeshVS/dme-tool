import { useEffect, useState } from 'react'
import { API_BASE } from '../api.js'

// Don't flash the loader when the backend is already warm (local dev, or a
// still-awake Render instance): only show it if the health check is still
// pending after a short grace period. A sleeping Render instance takes far
// longer than this, so in practice the loader appears within a second.
const SHOW_AFTER_MS = 700

function messageFor(elapsedMs) {
  if (elapsedMs < 10_000) return 'Connecting to the backend…'
  if (elapsedMs < 60_000) return 'Waking the backend — Render spins up sleeping services on the first request…'
  if (elapsedMs < 150_000) return 'Still spinning up. This usually takes 1–2 minutes after the server has been idle…'
  return 'Taking longer than usual — hang tight, the server is still starting…'
}

/**
 * Full-screen gate shown while useBackendReady is checking /api/health.
 * The app itself is not rendered until the backend answers (or the user
 * retries / continues anyway from the failed state).
 */
export default function BackendLoader({ phase, elapsedMs, attempt, error, onRetry, onContinueAnyway }) {
  const [visible, setVisible] = useState(phase === 'failed')

  useEffect(() => {
    if (phase === 'failed') {
      setVisible(true)
      return undefined
    }
    const id = setTimeout(() => setVisible(true), SHOW_AFTER_MS)
    return () => clearTimeout(id)
  }, [phase])

  if (!visible) {
    return <div className="min-h-screen bg-ink" role="status" aria-label="Loading ShaftScope" />
  }

  const seconds = Math.floor(elapsedMs / 1000)
  const failed = phase === 'failed'

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink px-4 text-slate-200">
      <div className="animate-fade-up w-full max-w-md rounded-2xl border border-line bg-panel px-8 py-10 text-center shadow-2xl">
        <img src="/logo.svg" alt="ShaftScope logo" className="mx-auto h-14 w-14 rounded-2xl" />

        {failed ? (
          <>
            <h1 className="mt-6 text-xl font-extrabold tracking-tight text-slate-50">
              Backend didn&rsquo;t respond
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              We couldn&rsquo;t reach the server at{' '}
              <span className="font-mono text-slate-300">{API_BASE || window.location.origin}</span> after
              waiting {Math.round(elapsedMs / 1000)}s.
              {error ? (
                <>
                  {' '}Last error: <span className="font-mono text-slate-300">{error}</span>.
                </>
              ) : null}
            </p>
            <div className="mt-7 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onRetry}
                className="rounded-lg bg-accent px-4 py-2.5 text-sm font-bold text-black transition hover:brightness-110"
              >
                Try again
              </button>
              <button
                type="button"
                onClick={onContinueAnyway}
                className="rounded-lg border border-line bg-panel2 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-slate-500"
              >
                Continue anyway
              </button>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-slate-500">
              Pages will load, but simulations need the backend — running one will fail until it&rsquo;s up.
            </p>
          </>
        ) : (
          <>
            <div
              className="mx-auto mt-7 h-10 w-10 animate-spin rounded-full border-[3px] border-line border-t-accent motion-reduce:animate-none"
              aria-hidden="true"
            />
            <h1 className="mt-5 text-xl font-extrabold tracking-tight text-slate-50">Initializing backend…</h1>
            <div
              role="status"
              aria-live="polite"
              className="mt-3 min-h-10 text-sm leading-relaxed text-slate-400"
            >
              {messageFor(elapsedMs)}
            </div>
            <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
              <div className="animate-loader-bar h-full w-1/3 rounded-full bg-accent" />
            </div>
            <p className="mt-5 font-mono text-xs text-slate-500">
              {seconds}s elapsed{attempt > 1 ? ` · attempt ${attempt}` : ''}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              The backend runs on a free Render instance that sleeps after ~15 minutes idle and takes
              1–2 minutes to wake — this only happens on the first load after it has been idle.
            </p>
          </>
        )}
      </div>
    </div>
  )
}
