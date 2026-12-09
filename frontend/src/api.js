// Thin API client. In dev, Vite proxies /api -> http://localhost:8000.

async function readDetail(res) {
  try {
    const body = await res.json()
    return body.detail || JSON.stringify(body)
  } catch {
    return `Request failed (${res.status})`
  }
}

export async function fetchHealth() {
  const res = await fetch('/api/health')
  if (!res.ok) throw new Error(await readDetail(res))
  return res.json()
}

export async function fetchMaterials() {
  const res = await fetch('/api/materials')
  if (!res.ok) throw new Error(await readDetail(res))
  return res.json()
}

export async function simulate(payload) {
  const res = await fetch('/api/simulate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) throw new Error(await readDetail(res))
  return res.json()
}
