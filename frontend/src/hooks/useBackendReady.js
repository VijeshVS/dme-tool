import { useCallback, useEffect, useState } from 'react'
import { fetchHealth } from '../api.js'

// The backend runs on Render's free tier, which sleeps after ~15 min idle.
// The first request to a sleeping instance is held open while it spins up
// (~1-2 min) and only then answers, so each poll gets a long timeout rather
// than a short one — aborting early would just queue another cold request.
// If attempts keep failing (network error, misconfigured API base URL, ...),
// give up after MAX_WAIT_MS so the loader can show a retry state instead of
// spinning forever.
const ATTEMPT_TIMEOUT_MS = 120_000
const MAX_WAIT_MS = 240_000
const FIRST_POLL_DELAY_MS = 2_000
const MAX_POLL_DELAY_MS = 8_000
// Render sleeps after ~15 min idle; pinging health every 10 min keeps the
// instance awake for as long as this tab stays open.
const KEEP_ALIVE_INTERVAL_MS = 10 * 60_000

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Polls GET /api/health until the backend answers.
 * Returns { phase: 'checking' | 'ready' | 'failed', elapsedMs, attempt, error, retry }.
 */
export function useBackendReady() {
  const [state, setState] = useState({ phase: 'checking', elapsedMs: 0, attempt: 0, error: null })
  const [runId, setRunId] = useState(0)

  const retry = useCallback(() => {
    setState({ phase: 'checking', elapsedMs: 0, attempt: 0, error: null })
    setRunId((id) => id + 1)
  }, [])

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    const startedAt = Date.now()
    let delay = FIRST_POLL_DELAY_MS

    const tick = setInterval(() => {
      if (!cancelled) {
        setState((s) => (s.phase === 'checking' ? { ...s, elapsedMs: Date.now() - startedAt } : s))
      }
    }, 250)

    ;(async () => {
      let attempt = 0
      while (!cancelled) {
        attempt += 1
        setState((s) => ({ ...s, attempt }))
        try {
          await fetchHealth({ signal: controller.signal, timeoutMs: ATTEMPT_TIMEOUT_MS })
          if (cancelled) return
          setState({ phase: 'ready', elapsedMs: Date.now() - startedAt, attempt, error: null })
          return
        } catch (e) {
          if (cancelled) return
          const error = e?.name === 'AbortError' ? 'Health check timed out' : (e?.message || 'Network error')
          if (Date.now() - startedAt >= MAX_WAIT_MS) {
            setState((s) => ({ ...s, phase: 'failed', elapsedMs: Date.now() - startedAt, error }))
            return
          }
          setState((s) => ({ ...s, error }))
          await sleep(delay)
          delay = Math.min(Math.round(delay * 1.5), MAX_POLL_DELAY_MS)
        }
      }
    })()

    return () => {
      cancelled = true
      controller.abort()
      clearInterval(tick)
    }
  }, [runId])

  // Once awake, keep the backend warm while the tab is open (see above).
  const ready = state.phase === 'ready'
  useEffect(() => {
    if (!ready) return undefined
    const id = setInterval(() => {
      fetchHealth({ timeoutMs: 30_000 }).catch(() => {})
    }, KEEP_ALIVE_INTERVAL_MS)
    return () => clearInterval(id)
  }, [ready])

  return { ...state, retry }
}
