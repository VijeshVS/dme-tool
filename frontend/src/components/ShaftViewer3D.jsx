import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

// Turbo-like colormap stops [t, [r,g,b]]
const STOPS = [
  [0.0, [30, 41, 122]],
  [0.2, [32, 99, 214]],
  [0.4, [25, 176, 200]],
  [0.55, [46, 196, 110]],
  [0.7, [190, 220, 45]],
  [0.85, [245, 165, 30]],
  [1.0, [220, 40, 30]],
]

function cmapRGB(t) {
  const x = Math.min(1, Math.max(0, t))
  for (let i = 1; i < STOPS.length; i++) {
    if (x <= STOPS[i][0]) {
      const [t0, c0] = STOPS[i - 1]
      const [t1, c1] = STOPS[i]
      const f = (x - t0) / (t1 - t0 || 1)
      return c0.map((v, k) => v + (c1[k] - v) * f)
    }
  }
  return STOPS[STOPS.length - 1][1]
}

export const LEGEND_STOPS = STOPS.map(([, c]) => `rgb(${c.join(',')})`)

function fmtScale(x) {
  if (x >= 1000) return `×${(x / 1000).toFixed(1)}k`
  if (x >= 10) return `×${x.toFixed(0)}`
  return `×${x.toFixed(1)}`
}

export default function ShaftViewer3D({ mesh, length, twist = false }) {
  const mountRef = useRef(null)
  const threeRef = useRef(null)
  const geomRef = useRef(null)
  const [t, setT] = useState(1)
  const [playing, setPlaying] = useState(false)
  const [exaggMul, setExaggMul] = useState(1)
  const [autoRotate, setAutoRotate] = useState(false)
  const tRef = useRef(1)
  tRef.current = t

  const stats = useMemo(() => {
    if (!mesh) return null
    const maxVm = Math.max(...mesh.von_mises_Pa, 0)
    let maxDisp = 0
    for (const d of mesh.displacement) {
      const m = Math.hypot(d[0], d[1], d[2])
      if (m > maxDisp) maxDisp = m
    }
    const autoExagg = maxDisp > 0 ? (0.22 * length) / maxDisp : 1
    return { maxVm, maxDisp, autoExagg }
  }, [mesh, length])

  // ---- three.js scene (created once) ----
  useEffect(() => {
    if (!mountRef.current || !mesh) return
    const mount = mountRef.current
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(42, 1, 0.01, 100)
    const L = Math.max(length, 0.1)
    camera.position.set(L * 1.0, L * 0.55, L * 1.3)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.autoRotateSpeed = 1.6

    scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x11161d, 1.1))
    const key = new THREE.DirectionalLight(0xffffff, 2.2)
    key.position.set(L, L * 1.5, L * 0.6)
    scene.add(key)
    const fill = new THREE.DirectionalLight(0xbfd4ff, 0.7)
    fill.position.set(-L, -L * 0.4, -L)
    scene.add(fill)

    const grid = new THREE.GridHelper(L * 2.4, 24, 0x334155, 0x1e293b)
    grid.position.y = -L * 0.62
    grid.material.transparent = true
    grid.material.opacity = 0.55
    scene.add(grid)

    const group = new THREE.Group()
    group.rotation.x = -Math.PI / 2 // shaft axis z -> up (y)
    scene.add(group)

    threeRef.current = { renderer, scene, camera, controls, group }

    const resize = () => {
      const w = mount.clientWidth || 1
      const h = mount.clientHeight || 1
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(mount)

    let raf
    const loop = () => {
      raf = requestAnimationFrame(loop)
      controls.autoRotate = autoRotateRef.current
      controls.update()
      renderer.render(scene, camera)
    }
    loop()

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      controls.dispose()
      renderer.dispose()
      mount.removeChild(renderer.domElement)
      threeRef.current = null
      geomRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mesh])

  const autoRotateRef = useRef(false)
  autoRotateRef.current = autoRotate

  // ---- geometry from mesh data ----
  useEffect(() => {
    const three = threeRef.current
    if (!three || !mesh) return
    const { points, displacement, von_mises_Pa: vm, triangles } = mesh

    // Center points on centroid, expand indexed mesh to per-corner arrays
    const center = [0, 0, 0]
    points.forEach((p) => { center[0] += p[0]; center[1] += p[1]; center[2] += p[2] })
    center[0] /= points.length; center[1] /= points.length; center[2] /= points.length

    // Section-axis displacement per node: mean displacement of the
    // z-sorted neighbour window. Bending/axial load moves the whole
    // section by roughly this much; torsion moves nodes relative to it.
    const sortedIdx = points.map((_, i) => i).sort((a, b) => points[a][2] - points[b][2])
    const nodeAxis = new Float32Array(points.length * 2)
    sortedIdx.forEach((vi, rank) => {
      let ax = 0, ay = 0, cnt = 0
      for (let j = Math.max(0, rank - 10); j <= Math.min(sortedIdx.length - 1, rank + 10); j++) {
        const wj = sortedIdx[j]; ax += displacement[wj][0]; ay += displacement[wj][1]; cnt++
      }
      nodeAxis[vi * 2] = ax / cnt; nodeAxis[vi * 2 + 1] = ay / cnt
    })

    const n = triangles.length * 3
    const base = new Float32Array(n * 3)
    const disp = new Float32Array(n * 3)
    const axis = new Float32Array(n * 2)
    const stress = new Float32Array(n)
    let k = 0
    for (const tri of triangles) {
      for (const vi of tri) {
        base[k * 3] = points[vi][0] - center[0]
        base[k * 3 + 1] = points[vi][1] - center[1]
        base[k * 3 + 2] = points[vi][2] - center[2]
        disp[k * 3] = displacement[vi][0]
        disp[k * 3 + 1] = displacement[vi][1]
        disp[k * 3 + 2] = displacement[vi][2]
        axis[k * 2] = nodeAxis[vi * 2]
        axis[k * 2 + 1] = nodeAxis[vi * 2 + 1]
        stress[k] = vm[vi]
        k++
      }
    }

    if (geomRef.current) {
      three.group.remove(geomRef.current.mesh)
      geomRef.current.mesh.geometry.dispose()
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(base), 3))
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    // Surface faces come from sorted node ids, so winding is arbitrary:
    // render both sides or half the skin is culled away.
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.15, side: THREE.DoubleSide })
    const meshObj = new THREE.Mesh(geo, mat)
    three.group.add(meshObj)
    geomRef.current = { mesh: meshObj, base, disp, stress, axis }
    applyDeformation(tRef.current, exaggMulRef.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mesh, threeRef.current])

  const exaggMulRef = useRef(1)
  exaggMulRef.current = exaggMul

  function applyDeformation(loadT, mul) {
    const g = geomRef.current
    const s = statsRef.current
    if (!g || !s) return
    const pos = g.mesh.geometry.getAttribute('position')
    const col = g.mesh.geometry.getAttribute('color')
    const exagg = s.autoExagg * mul
    const n = g.stress.length
    for (let i = 0; i < n; i++) {
      const bx = g.base[i * 3], by = g.base[i * 3 + 1], bz = g.base[i * 3 + 2]
      const dx = g.disp[i * 3], dy = g.disp[i * 3 + 1], dz = g.disp[i * 3 + 2]
      const r = Math.hypot(bx, by)
      if (twistRef.current && r > 1e-9) {
        // Torsion: linearly scaling tangential displacement flares the
        // shaft into a cone. Rotate each node about the axis instead
        // (angle from its tangential displacement), then add the
        // remaining (radial + axial) displacement linearly.
        // Only displacement RELATIVE to the section axis is torsion:
        // bending/axial displacement is (near-)uniform across a section,
        // so using total displacement makes the twist angle vary around
        // the circumference and flings nodes off the shaft under combined
        // loads. g.axis holds the section-mean displacement per corner.
        const tx = -by / r, ty = bx / r
        const tang = (dx - g.axis[i * 2]) * tx + (dy - g.axis[i * 2 + 1]) * ty
        const theta = (tang * exagg * loadT) / r
        const cos = Math.cos(theta), sin = Math.sin(theta)
        const radialX = (dx - tang * tx) * exagg * loadT
        const radialY = (dy - tang * ty) * exagg * loadT
        pos.array[i * 3] = bx * cos - by * sin + radialX
        pos.array[i * 3 + 1] = bx * sin + by * cos + radialY
      } else {
        pos.array[i * 3] = bx + dx * exagg * loadT
        pos.array[i * 3 + 1] = by + dy * exagg * loadT
      }
      pos.array[i * 3 + 2] = bz + dz * exagg * loadT
      const rgb = cmapRGB(s.maxVm > 0 ? (g.stress[i] * loadT) / s.maxVm : 0)
      col.array[i * 3] = rgb[0] / 255
      col.array[i * 3 + 1] = rgb[1] / 255
      col.array[i * 3 + 2] = rgb[2] / 255
    }
    pos.needsUpdate = true
    col.needsUpdate = true
    g.mesh.geometry.computeVertexNormals()
  }

  const statsRef = useRef(null)
  statsRef.current = stats
  const twistRef = useRef(false)
  twistRef.current = twist

  useEffect(() => {
    applyDeformation(t, exaggMul)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t, exaggMul, mesh])

  // Play/pause bounce animation 0 -> 1 -> 0
  useEffect(() => {
    if (!playing) return
    const dir = { v: 1 }
    const id = setInterval(() => {
      setT((prev) => {
        let next = prev + dir.v * 0.025
        if (next >= 1) { next = 1; dir.v = -1 }
        if (next <= 0) { next = 0; dir.v = 1 }
        return next
      })
    }, 33)
    return () => clearInterval(id)
  }, [playing])

  if (!mesh || !stats) {
    return (
      <div className="flex h-full min-h-[320px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-line bg-panel2/40 px-6 text-center">
        <svg width="72" height="72" viewBox="0 0 72 72" fill="none" className="text-slate-600">
          <circle cx="36" cy="36" r="16" stroke="currentColor" strokeWidth="2" strokeDasharray="5 5" />
          <circle cx="36" cy="36" r="4" fill="currentColor" />
          <path d="M36 4v12M36 56v12M4 36h12M56 36h12" stroke="currentColor" strokeWidth="2" strokeDasharray="5 5" />
        </svg>
        <p className="max-w-sm text-sm text-slate-400">
          No results yet. Pick a preset on the left (or set your own loads) and hit
          <span className="font-semibold text-accent"> Run Simulation</span> — the deformed 3D shaft will appear here, coloured by von Mises stress.
        </p>
      </div>
    )
  }

  const effectiveExagg = stats.autoExagg * exaggMul

  return (
    <div className="flex h-full flex-col">
      <div ref={mountRef} className="min-h-[320px] flex-1 cursor-grab overflow-hidden rounded-xl bg-[#0c1118] active:cursor-grabbing" />

      {/* Controls row */}
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button
          onClick={() => setPlaying((p) => !p)}
          className="flex items-center gap-2 rounded-lg bg-accent px-3.5 py-1.5 text-sm font-semibold text-black transition hover:bg-amber-400"
        >
          {playing ? (
            <>
              <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor"><rect x="1" y="1" width="3.5" height="10" rx="1" /><rect x="7.5" y="1" width="3.5" height="10" rx="1" /></svg>
              Pause
            </>
          ) : (
            <>
              <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor"><path d="M2 1.2v9.6c0 .8.9 1.3 1.6.9l7-4.8c.6-.4.6-1.4 0-1.8l-7-4.8c-.7-.4-1.6.1-1.6.9Z" /></svg>
              Animate load
            </>
          )}
        </button>

        <label className="flex items-center gap-2 text-xs font-medium text-slate-400">
          Load
          <input type="range" min="0" max="1" step="0.01" value={t}
            onChange={(e) => { setPlaying(false); setT(parseFloat(e.target.value)) }} className="w-36" />
          <span className="w-10 font-mono text-slate-200">{Math.round(t * 100)}%</span>
        </label>

        <label className="flex items-center gap-2 text-xs font-medium text-slate-400" title="True deflections are tiny (micrometres) — this exaggerates them so you can see the shape.">
          Deformation
          <input type="range" min="0.25" max="3" step="0.05" value={exaggMul}
            onChange={(e) => setExaggMul(parseFloat(e.target.value))} className="w-28" />
          <span className="font-mono text-slate-200">{fmtScale(effectiveExagg)}</span>
        </label>

        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-400">
          <input type="checkbox" checked={autoRotate} onChange={(e) => setAutoRotate(e.target.checked)}
            className="h-4 w-4 rounded accent-amber-400" />
          Auto-rotate
        </label>
        <span className="ml-auto hidden text-xs text-slate-500 md:block">Drag to orbit · scroll to zoom</span>
      </div>

      {/* Stress legend */}
      <div className="mt-3 flex items-center gap-3">
        <span className="text-xs font-medium text-slate-400">Von Mises stress</span>
        <span className="font-mono text-xs text-slate-400">0</span>
        <div className="flex h-2.5 flex-1 overflow-hidden rounded-full">
          {LEGEND_STOPS.map((c, i) => (
            <div key={i} style={{ backgroundColor: c }} className="h-full flex-1" />
          ))}
        </div>
        <span className="font-mono text-xs text-slate-200">{(stats.maxVm / 1e6).toFixed(1)} MPa</span>
      </div>
    </div>
  )
}
