// Thin API client.
// Dev: Vite proxies relative /api -> http://localhost:8000 (see vite.config.js).
// Prod (Vercel + Render): set VITE_API_BASE_URL to the backend origin,
// e.g. https://shaftscope-api.onrender.com

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

async function readDetail(res) {
  try {
    const body = await res.json()
    return body.detail || JSON.stringify(body)
  } catch {
    return `Request failed (${res.status})`
  }
}

export async function fetchHealth() {
  const res = await fetch(`${API_BASE}/api/health`)
  if (!res.ok) throw new Error(await readDetail(res))
  return res.json()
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
