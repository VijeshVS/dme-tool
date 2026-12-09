import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FALLBACK_MATERIALS } from '../presets.js'
import { fetchHealth, fetchMaterials, simulate } from '../api.js'

export function payloadFromParams(params) {
  return {
    length: params.length,
    radius: params.radius,
    E: params.E,
    nu: params.nu,
    element_size: params.elementSize,
    axial: params.loads.axial.on ? params.loads.axial.value : 0,
    bending: params.loads.bending.on ? params.loads.bending.value : 0,
    torsion: params.loads.torsion.on ? params.loads.torsion.value : 0,
    bending_x: params.bendingX,
    bending_y: params.bendingY,
    material_name: params.materialName,
    yield_strength: params.yieldStrength,
  }
}

export function paramsWithMaterial(params, materials) {
  const m = materials[params.materialName]
  return m ? { ...params, E: m.E, nu: m.nu, yieldStrength: m.yield_strength } : params
}

/** Shared simulation state for the Studio and Application pages. */
export function useSimulation(initialParams) {
  const [params, setParams] = useState(initialParams)
  const [materials, setMaterials] = useState(FALLBACK_MATERIALS)
  const [status, setStatus] = useState('idle') // idle | running | done | error
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)
  const [backendOk, setBackendOk] = useState(null)
  const runSeq = useRef(0)

  useEffect(() => {
    let alive = true
    fetchHealth()
      .then((h) => { if (alive) setBackendOk(!!h.gmsh) })
      .catch(() => { if (alive) setBackendOk(false) })
    fetchMaterials()
      .then((m) => { if (alive && m && Object.keys(m).length) setMaterials(m) })
      .catch(() => {})
    return () => { alive = false }
  }, [])

  const anyLoad = useMemo(
    () => Object.values(params.loads).some((l) => l.on && l.value !== 0),
    [params.loads],
  )

  const run = useCallback(async (p = params) => {
    const seq = ++runSeq.current
    setStatus('running')
    setError(null)
    try {
      const out = await simulate(payloadFromParams(p))
      if (runSeq.current !== seq) return
      setResult(out)
      setStatus('done')
      setBackendOk(true)
    } catch (e) {
      if (runSeq.current !== seq) return
      setError(e.message || 'Simulation failed')
      setStatus('error')
      setBackendOk(false)
    }
  }, [params])

  return {
    params, setParams, materials, backendOk,
    status, running: status === 'running', error, result, anyLoad, run,
  }
}
