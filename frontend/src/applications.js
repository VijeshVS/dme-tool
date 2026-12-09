// Application scenarios: each maps a real machine to a load case the
// solver can run, plus plain-language insight content for the UI.
//
// NOTE on fidelity: the solver models the shaft as a cantilever (fixed
// at one end). Real drivetrain/pump/gearbox shafts sit in bearings at
// both ends — these pages are schematic/contextual visualisations with
// realistic loads, and each page states this caveat.
import { FALLBACK_MATERIALS } from './presets.js'

const loads = (axial = null, bending = null, torsion = null) => ({
  axial: { on: axial !== null, value: axial ?? 30000 },
  bending: { on: bending !== null, value: bending ?? 2000 },
  torsion: { on: torsion !== null, value: torsion ?? 300 },
})

function appParams(overrides) {
  const materialName = overrides.materialName
  const m = FALLBACK_MATERIALS[materialName]
  return {
    length: 1.0, radius: 0.05, elementSize: 0.035,
    bendingX: 0, bendingY: 0,
    loads: loads(),
    ...overrides,
    E: m.E, nu: m.nu, yieldStrength: m.yield_strength,
  }
}

export const APPLICATIONS = [
  {
    id: 'drivetrain',
    name: 'Drivetrain Shaft',
    tagline: 'Car transmission & axle shafts under engine torque',
    failureTag: 'Torsional yielding / twist fatigue',
    scene: 'drivetrain',
    params: appParams({
      length: 1.2, radius: 0.045, elementSize: 0.03,
      materialName: 'Structural Steel (S355)',
      loads: loads(null, null, 450),
    }),
    howLoaded:
      'Engine torque enters through the gearbox and leaves at the wheel. The shaft spends its life twisting — every gear change and throttle blip winds it up.',
    wherePeaks:
      'Torsional shear is highest at the outer surface (τ = T·r/J) and fairly uniform along the shaft, except where splines/gears key onto it.',
    watchOut: [
      'Undersized shaft: permanent twist, then yielding at the surface',
      'Check the Factor of Safety card: FoS < 1.5 means redesign',
      'Sudden clutch dumps spike torque far above cruise values',
    ],
    designTip:
      'For pure torsion, stiffness grows with r⁴ — a slightly larger radius adds far more torsional rigidity than adding expensive material. Hollow shafts give the same stiffness for less mass.',
  },
  {
    id: 'pump',
    name: 'Motor & Pump Shaft',
    tagline: 'Electric motor driving a centrifugal pump',
    failureTag: 'Combined torsion + axial thrust fatigue',
    scene: 'pump',
    params: appParams({
      length: 0.9, radius: 0.04, elementSize: 0.035,
      materialName: 'Structural Steel (S355)',
      loads: loads(30000, 800, 180),
      bendingX: 0.03, bendingY: 0,
    }),
    howLoaded:
      'The motor applies torque through the coupling; the impeller pushes back axially (thrust) and the overhung impeller weight bends the shaft. All three loads act at once.',
    wherePeaks:
      'At the coupling and at the pump-end bearing — exactly where sections change and stress concentrates. Combined von Mises there decides life.',
    watchOut: [
      'Axial thrust adds directly to von Mises — torsion-only checks miss it',
      'Misalignment shows up as extra bending at the coupling',
      'Fatigue at the shoulder fillet is the classic pump-shaft killer',
    ],
    designTip:
      'Keep the impeller close to its bearing to minimize bending moment, and radius every shoulder fillet — a sharp corner can halve fatigue life.',
  },
  {
    id: 'gearbox',
    name: 'Industrial Gearbox Shaft',
    tagline: 'Gearbox & conveyor machinery under gear-mesh forces',
    failureTag: 'Bending at gear seat / bearing',
    scene: 'gearbox',
    params: appParams({
      length: 1.0, radius: 0.055, elementSize: 0.03,
      materialName: 'Structural Steel (S355)',
      loads: loads(null, 4000, 350),
      bendingX: 0.05, bendingY: 0,
    }),
    howLoaded:
      'Meshing gear teeth push the shaft sideways (bending) while transmitting torque (torsion). Conveyor/gearbox shafts live under this combination for thousands of hours.',
    wherePeaks:
      'Bending stress peaks where the gear sits and at the bearings supporting it — watch the peak-vs-mean spread in the stress chart.',
    watchOut: [
      'Gear seat fretting + bending = fatigue cracks at the keyway',
      'Coarse meshes under-read bending peaks — use Medium/Fine here',
      'Deflection at the gear misaligns teeth and accelerates wear',
    ],
    designTip:
      'Place gears between bearings (not overhung) wherever possible, and check shaft deflection at the gear, not just stress — tooth contact patterns hate tilt.',
  },
  {
    id: 'cantilever',
    name: 'Cantilever Arm & Axle',
    tagline: 'Overhung pulleys, trailer axles, agricultural arms',
    failureTag: 'Bending at fixed end, excessive tip deflection',
    scene: 'cantilever',
    params: appParams({
      length: 1.0, radius: 0.05, elementSize: 0.03,
      materialName: 'Aluminium (6061-T6)',
      loads: loads(null, 2500),
      bendingX: 0.04, bendingY: 0,
    }),
    howLoaded:
      'A belt pulley, wheel, or implement hangs off the free end. The transverse force bends the shaft like a diving board — maximum stress at the fixed mount.',
    wherePeaks:
      'At the fixed end outer fibre (σ = F·L·r/I). Deflection at the tip grows with the cube of length — doubling length makes it 8× springier.',
    watchOut: [
      'Tip deflection, not stress, usually fails first (bearings/belts misalign)',
      'Aluminium deflects ~3× more than steel at the same size',
      'Stress at the mount is a fatigue hot-spot under vibrating loads',
    ],
    designTip:
      'Shortening the overhang beats thickening the shaft: deflection drops with L³, and a bigger root radius beats a bigger shaft for fixed-end stress.',
  },
]

export const getApplication = (id) => APPLICATIONS.find((a) => a.id === id)
