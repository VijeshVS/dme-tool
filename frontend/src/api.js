// Thin API client.
// Dev: Vite proxies relative /api -> http://localhost:8000 (see vite.config.js).
// Prod (Vercel + Render): set VITE_API_BASE_URL to the backend origin,
// e.g. https://shaftscope-api.onrender.com

export const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

async function readDetail(res) {
  try {
    const body = await res.json()
    return body.detail || JSON.stringify(body)
  } catch {
    return `Request failed (${res.status})`
  }
}

/**
 * GET /api/health. Accepts an external AbortSignal and/or a timeout — the
 * backend-wake gate (hooks/useBackendReady.js) uses a long timeout because a
 * sleeping Render instance holds the request open while it spins up
 * (~1-2 min) instead of answering quickly.
 */
export async function fetchHealth({ signal, timeoutMs } = {}) {
  const controller = new AbortController()
  const onAbort = () => controller.abort(signal?.reason)
  signal?.addEventListener('abort', onAbort, { once: true })
  const timer = timeoutMs ? setTimeout(() => controller.abort(), timeoutMs) : null
  try {
    const res = await fetch(`${API_BASE}/api/health`, {
      signal: controller.signal,
      cache: 'no-store',
    })
    if (!res.ok) throw new Error(await readDetail(res))
    return res.json()
  } finally {
    if (timer) clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
}

export async function fetchMaterials() {
  const res = await fetch(`${API_BASE}/api/materials`)
  if (!res.ok) throw new Error(await readDetail(res))
  return res.json()
}

export async function simulate(payload) {
  const res = await fetch(`${API_BASE}/api/simulate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) throw new Error(await readDetail(res))
  return res.json()
}
