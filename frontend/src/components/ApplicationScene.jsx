import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

// Same stress colourmap as the Studio viewer.
const STOPS = [
  [0.0, [30, 41, 122]], [0.2, [32, 99, 214]], [0.4, [25, 176, 200]],
  [0.55, [46, 196, 110]], [0.7, [190, 220, 45]], [0.85, [245, 165, 30]],
  [1.0, [220, 40, 30]],
]
function cmapRGB(t) {
  const x = Math.min(1, Math.max(0, t))
  for (let i = 1; i < STOPS.length; i++) {
    if (x <= STOPS[i][0]) {
      const [t0, c0] = STOPS[i - 1]; const [t1, c1] = STOPS[i]
      const f = (x - t0) / (t1 - t0 || 1)
      return c0.map((v, k) => v + (c1[k] - v) * f)
    }
  }
  return STOPS[STOPS.length - 1][1]
}
const LEGEND = STOPS.map(([, c]) => `rgb(${c.join(',')})`)

const std = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.55, ...opts })
const cylZ = (r, len, mat, seg = 28) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), mat)
  m.rotation.x = Math.PI / 2 // cylinder Y-axis -> shaft Z-axis
  return m
}
const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)

// ---------------------------------------------------------------------------
// Context builders. Each returns attachments: [{ obj, z, mode }] where `obj`
// is built in coordinates RELATIVE to the shaft section at z (its origin sits
// on the shaft axis there). mode 'full' = follow position + shaft tangent,
// mode 'translate' = follow position only (gravity-aligned parts like belts).
// The scene code repositions every attachment onto the DEFORMED shaft each
// frame, so machine parts stay aligned with the bending/twisting shaft
// instead of floating on the undeformed axis.
// ---------------------------------------------------------------------------

function buildDrivetrain(L, R, spin) {
  const casing = std(0x56677c)
  const gearbox = new THREE.Group()
  const gb = box(3.4 * R, 3.4 * R, 2 * R, casing); gb.position.z = -0.9 * R; gearbox.add(gb)
  const gbTop = box(2 * R, 1 * R, 1.2 * R, casing); gbTop.position.set(0, 2.1 * R, -0.9 * R); gearbox.add(gbTop)

  const wheelWrap = new THREE.Group(); wheelWrap.position.z = 0.55 * R
  const wheel = new THREE.Group()
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(2.3 * R, 0.62 * R, 14, 36), std(0x1f242b, { roughness: 0.9, metalness: 0.05 })))
  wheel.add(cylZ(1.85 * R, 0.8 * R, std(0x9aa7b8)))
  for (let i = 0; i < 5; i++) {
    const spoke = box(0.5 * R, 3.4 * R, 0.9 * R, std(0x76879c))
    spoke.rotation.z = (i / 5) * Math.PI
    wheel.add(spoke)
  }
  wheel.add(cylZ(0.7 * R, 1.2 * R, std(0xc3cedb)))
  wheelWrap.add(wheel); spin.push({ obj: wheel, factor: 1 })

  const arrowMat = new THREE.MeshBasicMaterial({ color: 0xf5a524 })
  const arrow = new THREE.Group(); arrow.position.z = 1.7 * R
  const arcR = 3.5 * R, arc = 4.0
  arrow.add(new THREE.Mesh(new THREE.TorusGeometry(arcR, 0.14 * R, 10, 48, arc), arrowMat))
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.45 * R, 1.1 * R, 14), arrowMat)
  cone.position.set(arcR * Math.cos(arc), arcR * Math.sin(arc), 0)
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-Math.sin(arc), Math.cos(arc), 0))
  arrow.add(cone)

  return [
    { obj: gearbox, z: -L / 2, mode: 'full' },
    { obj: wheelWrap, z: L / 2, mode: 'full' },
    { obj: arrow, z: L / 2, mode: 'full' },
  ]
}

function buildPump(L, R, spin) {
  const housing = std(0x5d718c)
  const motorLen = L * 0.32
  const motor = new THREE.Group()
  const body = cylZ(2.3 * R, motorLen, housing); body.position.z = -motorLen / 2 + 0.25 * R; motor.add(body)
  for (let i = 0; i < 6; i++) {
    const fin = new THREE.Mesh(new THREE.TorusGeometry(2.42 * R, 0.16 * R, 8, 32), housing)
    fin.position.z = -motorLen + 0.5 * R + i * (motorLen - R) / 5
    motor.add(fin)
  }
  const endCap = cylZ(1.8 * R, 0.6 * R, housing); endCap.position.z = -motorLen - 0.1 * R; motor.add(endCap)

  const coupling = new THREE.Group()
  const cmat = std(0x8fa1b5)
  const c1 = cylZ(1.45 * R, 0.5 * R, cmat); coupling.add(c1)
  const c2 = cylZ(1.45 * R, 0.5 * R, cmat); c2.position.z = 0.65 * R; coupling.add(c2)
  spin.push({ obj: coupling, factor: 1 })

  const pumpMat = std(0x70839c)
  const pumpEnd = new THREE.Group()
  const casing = cylZ(3 * R, 1.5 * R, pumpMat); casing.position.z = 0.55 * R; pumpEnd.add(casing)
  const volute = new THREE.Mesh(new THREE.TorusGeometry(2.65 * R, 0.85 * R, 14, 40), pumpMat)
  volute.position.z = 0.55 * R; pumpEnd.add(volute)
  const outlet = new THREE.Mesh(new THREE.CylinderGeometry(0.7 * R, 0.7 * R, 2.4 * R, 18), pumpMat)
  outlet.position.set(2.3 * R, 3 * R, 0.55 * R); pumpEnd.add(outlet)
  const flange = box(2 * R, 0.4 * R, 2 * R, pumpMat); flange.position.set(2.3 * R, 4.3 * R, 0.55 * R); pumpEnd.add(flange)

  const impeller = new THREE.Group(); impeller.position.z = 1.45 * R
  impeller.add(cylZ(0.55 * R, 0.5 * R, std(0xc3cedb)))
  for (let i = 0; i < 6; i++) {
    const blade = box(0.45 * R, 1.7 * R, 0.25 * R, std(0xa7b6c8))
    const a = (i / 6) * Math.PI * 2
    blade.position.set(Math.cos(a) * 1.15 * R, Math.sin(a) * 1.15 * R, 0)
    blade.rotation.z = a + 0.5
    impeller.add(blade)
  }
  pumpEnd.add(impeller); spin.push({ obj: impeller, factor: 2 })

  return [
    { obj: motor, z: -L / 2, mode: 'full' },
    { obj: coupling, z: -L * 0.2, mode: 'full' },
    { obj: pumpEnd, z: L / 2, mode: 'full' },
  ]
}

function makeGear(R, teeth, mat) {
  const gear = new THREE.Group()
  gear.add(cylZ(1.9 * R, 0.8 * R, mat))
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2
    const tooth = box(0.5 * R, 0.55 * R, 0.8 * R, mat)
    tooth.position.set(Math.cos(a) * 2.05 * R, Math.sin(a) * 2.05 * R, 0)
    tooth.rotation.z = a
    gear.add(tooth)
  }
  return gear
}

function buildGearbox(L, R, spin) {
  const gearMat = std(0xa7b6c8, { metalness: 0.7, roughness: 0.35 })
  const zc = -L * 0.22

  // Whole gearbox assembly rides on the shaft section at zc, so the casing,
  // both gears and the layshaft stay mutually aligned while following shaft
  // deflection there.
  const assembly = new THREE.Group()
  const casing = box(4.4 * R, 4.4 * R, L * 0.46,
    new THREE.MeshStandardMaterial({ color: 0x7d93ad, transparent: true, opacity: 0.26, roughness: 0.2, metalness: 0.1, depthWrite: false }))
  assembly.add(casing)
  const gear1 = makeGear(R, 12, gearMat); assembly.add(gear1); spin.push({ obj: gear1, factor: 1 })
  const gear2 = makeGear(R, 12, gearMat); gear2.position.set(0, -4.15 * R, 0)
  assembly.add(gear2); spin.push({ obj: gear2, factor: -1 })
  const stub = cylZ(0.7 * R, L * 0.48, std(0x8fa1b5)); stub.position.set(0, -4.15 * R, 0); assembly.add(stub)

  const attachments = [{ obj: assembly, z: zc, mode: 'full' }]
  const blockMat = std(0x3d4a5c)
  for (const z of [L * 0.1, L * 0.32]) {
    const bearing = new THREE.Group()
    bearing.add(new THREE.Mesh(new THREE.TorusGeometry(1.35 * R, 0.45 * R, 12, 32), blockMat))
    const post = box(1.5 * R, 2.2 * R, 0.9 * R, blockMat); post.position.set(0, -2.2 * R, 0); bearing.add(post)
    attachments.push({ obj: bearing, z, mode: 'full' })
  }
  return attachments
}

function buildCantilever(L, R, spin) {
  const plateMat = std(0x56677c)
  const plate = new THREE.Group()
  const p = box(4.6 * R, 4.6 * R, 0.7 * R, plateMat); p.position.z = -0.35 * R; plate.add(p)
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const bolt = cylZ(0.32 * R, 1.1 * R, std(0xc3cedb))
    bolt.position.set(sx * 1.7 * R, sy * 1.7 * R, -0.35 * R)
    plate.add(bolt)
  }

  // Pulley rides the (tilted) shaft tip; belt + weight only translate with
  // the tip so they stay gravity-vertical.
  const pulleyWrap = new THREE.Group(); pulleyWrap.position.z = 0.4 * R
  const pulley = new THREE.Group()
  pulley.add(cylZ(2 * R, 0.7 * R, std(0x2c3644, { metalness: 0.3 })))
  pulley.add(new THREE.Mesh(new THREE.TorusGeometry(2 * R, 0.28 * R, 10, 40), std(0x14181f, { roughness: 0.9, metalness: 0.05 })))
  pulley.add(cylZ(0.6 * R, 1.1 * R, std(0x9aa7b8)))
  pulleyWrap.add(pulley); spin.push({ obj: pulley, factor: 0.5 })

  const beltMat = std(0x22282f, { roughness: 0.9, metalness: 0.05 })
  const beltAsm = new THREE.Group()
  for (const sx of [-1, 1]) {
    const belt = box(0.5 * R, 3.4 * R, 0.25 * R, beltMat)
    belt.position.set(sx * 1.55 * R, -2.4 * R, 0.4 * R)
    beltAsm.add(belt)
  }
  const weight = box(3.6 * R, 1.9 * R, 1.1 * R, std(0x8a5d14, { metalness: 0.3, roughness: 0.6 }))
  weight.position.set(0, -4.9 * R, 0.4 * R)
  beltAsm.add(weight)

  return [
    { obj: plate, z: -L / 2, mode: 'full' },
    { obj: pulleyWrap, z: L / 2, mode: 'full' },
    { obj: beltAsm, z: L / 2, mode: 'translate' },
  ]
}

const BUILDERS = { drivetrain: buildDrivetrain, pump: buildPump, gearbox: buildGearbox, cantilever: buildCantilever }

function fmtScale(x) {
  if (x >= 1000) return `×${(x / 1000).toFixed(1)}k`
  if (x >= 10) return `×${x.toFixed(0)}`
  return `×${x.toFixed(1)}`
}

const Z_AXIS = new THREE.Vector3(0, 0, 1)

export default function ApplicationScene({ mesh, length, radius, scene, twist = false }) {
  const mountRef = useRef(null)
  const threeRef = useRef(null)
  const geomRef = useRef(null)
  const spinnersRef = useRef([])
  const attachmentsRef = useRef([]) // [{ obj, z, mode }]
  const [t, setT] = useState(1)
  const [playing, setPlaying] = useState(false)
  const [exaggMul, setExaggMul] = useState(1)
  const [autoRotate, setAutoRotate] = useState(false)
  const tRef = useRef(t); tRef.current = t
  const exaggRef = useRef(exaggMul); exaggRef.current = exaggMul
  const twistRef = useRef(twist); twistRef.current = twist
  const autoRotateRef = useRef(autoRotate); autoRotateRef.current = autoRotate

  const stats = useMemo(() => {
    if (!mesh) return null
    const maxVm = Math.max(...mesh.von_mises_Pa, 0)
    let maxDisp = 0
    for (const d of mesh.displacement) maxDisp = Math.max(maxDisp, Math.hypot(d[0], d[1], d[2]))
    return { maxVm, maxDisp, autoExagg: maxDisp > 0 ? (0.22 * length) / maxDisp : 1 }
  }, [mesh, length])
  const statsRef = useRef(null); statsRef.current = stats

  // Deformed position of the shaft axis at local z0: average of the node
  // window nearest z0 (nodes pre-sorted by z in geomRef.sortedIdx).
  function sectionPoint(z0, loadT, exagg, out) {
    const sd = geomRef.current?.sectionData
    if (!sd) return out.set(0, 0, z0)
    const zs = sd.zs, order = sd.sortedIdx
    let lo = 0, hi = order.length
    while (lo < hi) { const mid = (lo + hi) >> 1; if (zs[mid] < z0) lo = mid + 1; else hi = mid }
    const center = Math.min(Math.max(lo, 0), order.length - 1)
    const W = 10
    let x = 0, y = 0, z = 0, n = 0
    for (let i = Math.max(0, center - W); i <= Math.min(order.length - 1, center + W); i++) {
      const vi = order[i]
      x += sd.base[vi * 3] + sd.disp[vi * 3] * exagg * loadT
      y += sd.base[vi * 3 + 1] + sd.disp[vi * 3 + 1] * exagg * loadT
      z += sd.base[vi * 3 + 2] + sd.disp[vi * 3 + 2] * exagg * loadT
      n++
    }
    return out.set(x / n, y / n, z / n)
  }

  const _pa = new THREE.Vector3(), _pb = new THREE.Vector3(), _pc = new THREE.Vector3(), _tan = new THREE.Vector3()

  function applyAttachments(loadT, exagg) {
    const L = length
    const delta = 0.04 * L
    for (const att of attachmentsRef.current) {
      sectionPoint(att.z, loadT, exagg, _pa)
      att.obj.position.copy(_pa)
      if (att.mode === 'full') {
        const zlo = Math.max(att.z - delta, -L / 2), zhi = Math.min(att.z + delta, L / 2)
        sectionPoint(zlo, loadT, exagg, _pb)
        sectionPoint(zhi, loadT, exagg, _pc)
        _tan.subVectors(_pc, _pb)
        if (_tan.lengthSq() > 1e-12) {
          att.obj.quaternion.setFromUnitVectors(Z_AXIS, _tan.normalize())
        }
      } else {
        att.obj.quaternion.identity()
      }
    }
  }

  function applyDeformation(loadT, mul) {
    const g = geomRef.current, s = statsRef.current
    if (!g || !s) return
    const pos = g.mesh.geometry.getAttribute('position')
    const col = g.mesh.geometry.getAttribute('color')
    const exagg = s.autoExagg * mul
    for (let i = 0; i < g.stress.length; i++) {
      const bx = g.base[i * 3], by = g.base[i * 3 + 1], bz = g.base[i * 3 + 2]
      const dx = g.disp[i * 3], dy = g.disp[i * 3 + 1], dz = g.disp[i * 3 + 2]
      const r = Math.hypot(bx, by)
      if (twistRef.current && r > 1e-9) {
        const tx = -by / r, ty = bx / r
        // Only the displacement RELATIVE to the section axis is torsion.
        // Bending/axial displacement is (near-)uniform across a section, so
        // using total displacement here makes the twist angle vary around
        // the circumference and flings nodes off the shaft under combined
        // loads. g.axis holds the section-mean displacement per corner.
        const relx = dx - g.axis[i * 2], rely = dy - g.axis[i * 2 + 1]
        const tang = relx * tx + rely * ty
        const theta = (tang * exagg * loadT) / r
        const cos = Math.cos(theta), sin = Math.sin(theta)
        pos.array[i * 3] = bx * cos - by * sin + (dx - tang * tx) * exagg * loadT
        pos.array[i * 3 + 1] = bx * sin + by * cos + (dy - tang * ty) * exagg * loadT
      } else {
        pos.array[i * 3] = bx + dx * exagg * loadT
        pos.array[i * 3 + 1] = by + dy * exagg * loadT
      }
      pos.array[i * 3 + 2] = bz + dz * exagg * loadT
      const rgb = cmapRGB(s.maxVm > 0 ? (g.stress[i] * loadT) / s.maxVm : 0)
      col.array[i * 3] = rgb[0] / 255; col.array[i * 3 + 1] = rgb[1] / 255; col.array[i * 3 + 2] = rgb[2] / 255
    }
    pos.needsUpdate = true; col.needsUpdate = true
    g.mesh.geometry.computeVertexNormals()
    for (const sp of spinnersRef.current) sp.obj.rotation.z = sp.factor * loadT * Math.PI * 2
    applyAttachments(loadT, exagg)
  }

  // Scene setup (once per mesh/scene combo)
  useEffect(() => {
    if (!mountRef.current || !mesh) return
    const mount = mountRef.current
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    mount.appendChild(renderer.domElement)

    const scene3 = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(42, 1, 0.01, 100)
    const L = Math.max(length, 0.1)
    camera.position.set(L * 0.4, L * 0.5, L * 1.2)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true; controls.dampingFactor = 0.08; controls.autoRotateSpeed = 1.6
    controls.target.set(0, -L * 0.04, 0)

    scene3.add(new THREE.HemisphereLight(0xdfe9ff, 0x11161d, 1.1))
    const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(L, L * 1.4, L * 0.7); scene3.add(key)
    const fill = new THREE.DirectionalLight(0xbfd4ff, 0.7); fill.position.set(-L, -L * 0.3, -L); scene3.add(fill)

    const grid = new THREE.GridHelper(L * 2.6, 26, 0x334155, 0x1e293b)
    grid.position.y = -Math.max(5 * radius, L * 0.14)
    grid.material.transparent = true; grid.material.opacity = 0.5
    scene3.add(grid)

    const group = new THREE.Group()
    group.rotation.y = Math.PI / 2 // shaft axis z -> world x (horizontal machine layout)
    scene3.add(group)

    const spinners = []
    const build = BUILDERS[scene] || BUILDERS.drivetrain
    const attachments = build(L, radius, spinners).map((a) => {
      const wrapper = new THREE.Group()
      wrapper.position.set(0, 0, a.z)
      wrapper.add(a.obj)
      group.add(wrapper)
      return { obj: wrapper, z: a.z, mode: a.mode }
    })
    spinnersRef.current = spinners
    attachmentsRef.current = attachments

    threeRef.current = { renderer, scene: scene3, camera, controls, group }

    const resize = () => {
      const w = mount.clientWidth || 1, h = mount.clientHeight || 1
      renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix()
    }
    resize()

    // Frame the whole machine (attachments extend past the shaft ends) plus
    // the exaggerated-deformation travel at 100% load / 1x slider
    // (maxDisp * autoExagg = 0.22L), so shaft + machine parts stay in the
    // panel for the whole animation instead of drifting out as load rises.
    const bb = new THREE.Box3().setFromObject(group)
    if (!bb.isEmpty()) {
      const travel = 0.22 * L
      bb.expandByVector(new THREE.Vector3(travel, travel, travel))
      const centre = bb.getCenter(new THREE.Vector3())
      const dir = camera.position.clone().sub(centre).normalize()
      const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize()
      const up = new THREE.Vector3().crossVectors(right, dir)
      const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)
      const tanH = tanV * camera.aspect
      let dist = 0
      for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) {
        const off = new THREE.Vector3(x, y, z).sub(centre)
        dist = Math.max(dist, off.dot(dir) + Math.max(Math.abs(off.dot(right)) / tanH, Math.abs(off.dot(up)) / tanV))
      }
      controls.target.copy(centre)
      camera.position.copy(centre).addScaledVector(dir, dist * 1.06)
      camera.lookAt(centre)
    }

    const ro = new ResizeObserver(resize); ro.observe(mount)
    let raf
    const loop = () => { raf = requestAnimationFrame(loop); controls.autoRotate = autoRotateRef.current; controls.update(); renderer.render(scene3, camera) }
    loop()

    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); renderer.dispose()
      mount.removeChild(renderer.domElement)
      threeRef.current = null; geomRef.current = null; spinnersRef.current = []; attachmentsRef.current = []
    }
  }, [mesh, scene, length, radius])

  // Shaft geometry + section data from FEA mesh
  useEffect(() => {
    const three = threeRef.current
    if (!three || !mesh) return
    const { points, displacement, von_mises_Pa: vm, triangles } = mesh
    const center = [0, 0, 0]
    points.forEach((p) => { center[0] += p[0]; center[1] += p[1]; center[2] += p[2] })
    center[0] /= points.length; center[1] /= points.length; center[2] /= points.length

    const nodeBase = new Float32Array(points.length * 3)
    const nodeDisp = new Float32Array(points.length * 3)
    points.forEach((p, i) => {
      nodeBase[i * 3] = p[0] - center[0]; nodeBase[i * 3 + 1] = p[1] - center[1]; nodeBase[i * 3 + 2] = p[2] - center[2]
      nodeDisp[i * 3] = displacement[i][0]; nodeDisp[i * 3 + 1] = displacement[i][1]; nodeDisp[i * 3 + 2] = displacement[i][2]
    })
    const sortedIdx = points.map((_, i) => i).sort((a, b) => nodeBase[a * 3 + 2] - nodeBase[b * 3 + 2])
    const zs = sortedIdx.map((i) => nodeBase[i * 3 + 2])

    // Section-axis displacement per node: mean displacement of the z-sorted
    // neighbour window (same window sectionPoint uses). Bending/axial load
    // moves the whole section by roughly this much; torsion moves nodes
    // relative to it. Used by the twist branch of applyDeformation.
    const nodeAxis = new Float32Array(points.length * 2)
    sortedIdx.forEach((vi, rank) => {
      let ax = 0, ay = 0, cnt = 0
      for (let j = Math.max(0, rank - 10); j <= Math.min(sortedIdx.length - 1, rank + 10); j++) {
        const wj = sortedIdx[j]; ax += nodeDisp[wj * 3]; ay += nodeDisp[wj * 3 + 1]; cnt++
      }
      nodeAxis[vi * 2] = ax / cnt; nodeAxis[vi * 2 + 1] = ay / cnt
    })

    const n = triangles.length * 3
    const base = new Float32Array(n * 3), disp = new Float32Array(n * 3), stress = new Float32Array(n)
    const axis = new Float32Array(n * 2)
    let k = 0
    for (const tri of triangles) {
      for (const vi of tri) {
        base[k * 3] = nodeBase[vi * 3]; base[k * 3 + 1] = nodeBase[vi * 3 + 1]; base[k * 3 + 2] = nodeBase[vi * 3 + 2]
        disp[k * 3] = nodeDisp[vi * 3]; disp[k * 3 + 1] = nodeDisp[vi * 3 + 1]; disp[k * 3 + 2] = nodeDisp[vi * 3 + 2]
        axis[k * 2] = nodeAxis[vi * 2]; axis[k * 2 + 1] = nodeAxis[vi * 2 + 1]
        stress[k] = vm[vi]; k++
      }
    }
    if (geomRef.current) {
      three.group.remove(geomRef.current.mesh)
      geomRef.current.mesh.geometry.dispose()
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(base), 3))
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    const meshObj = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.15, side: THREE.DoubleSide }))
    three.group.add(meshObj)
    geomRef.current = {
      mesh: meshObj, base, disp, stress, axis,
      sectionData: { base: nodeBase, disp: nodeDisp, zs, sortedIdx },
    }
    applyDeformation(tRef.current, exaggRef.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mesh])

  useEffect(() => { applyDeformation(t, exaggMul) }, [t, exaggMul, mesh]) // eslint-disable-line react-hooks/exhaustive-deps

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
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-600 border-t-accent" />
        <p className="text-sm text-slate-400">Building the machine scene and running the simulation…</p>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col">
      <div ref={mountRef} className="min-h-[340px] flex-1 cursor-grab overflow-hidden rounded-xl bg-[#0c1118] active:cursor-grabbing" />
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button onClick={() => setPlaying((p) => !p)} className="flex items-center gap-2 rounded-lg bg-accent px-3.5 py-1.5 text-sm font-semibold text-black transition hover:bg-amber-400">
          {playing ? 'Pause' : 'Animate load'}
        </button>
        <label className="flex items-center gap-2 text-xs font-medium text-slate-400">
          Load
          <input type="range" min="0" max="1" step="0.01" value={t} onChange={(e) => { setPlaying(false); setT(parseFloat(e.target.value)) }} className="w-36" />
          <span className="w-10 font-mono text-slate-200">{Math.round(t * 100)}%</span>
        </label>
        <label className="flex items-center gap-2 text-xs font-medium text-slate-400">
          Deformation
          <input type="range" min="0.25" max="3" step="0.05" value={exaggMul} onChange={(e) => setExaggMul(parseFloat(e.target.value))} className="w-28" />
          <span className="font-mono text-slate-200">{fmtScale(stats.autoExagg * exaggMul)}</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-400">
          <input type="checkbox" checked={autoRotate} onChange={(e) => setAutoRotate(e.target.checked)} className="h-4 w-4 rounded accent-amber-400" />
          Auto-rotate
        </label>
        <span className="ml-auto hidden text-xs text-slate-500 md:block">Drag to orbit · scroll to zoom</span>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <span className="text-xs font-medium text-slate-400">Von Mises stress</span>
        <span className="font-mono text-xs text-slate-400">0</span>
        <div className="flex h-2.5 flex-1 overflow-hidden rounded-full">
          {LEGEND.map((c, i) => <div key={i} style={{ backgroundColor: c }} className="h-full flex-1" />)}
        </div>
        <span className="font-mono text-xs text-slate-200">{(stats.maxVm / 1e6).toFixed(1)} MPa</span>
      </div>
    </div>
  )
}
