// Fallback material data (identical to solver/material.py on the backend).
// The app refreshes this from GET /api/materials when the backend is up.
export const FALLBACK_MATERIALS = {
  'Structural Steel (S355)': { E: 200e9, nu: 0.3, yield_strength: 355e6, density: 7850 },
  'Stainless Steel (304)': { E: 193e9, nu: 0.29, yield_strength: 215e6, density: 7900 },
  'Aluminium (6061-T6)': { E: 68.9e9, nu: 0.33, yield_strength: 276e6, density: 2700 },
  'Titanium (Ti-6Al-4V)': { E: 113.8e9, nu: 0.34, yield_strength: 880e6, density: 4430 },
  'Cast Iron (GG25)': { E: 100e9, nu: 0.26, yield_strength: 250e6, density: 7200 },
  'Copper (annealed)': { E: 117e9, nu: 0.34, yield_strength: 70e6, density: 8960 },
}

const loads = (axial = null, bending = null, torsion = null) => ({
  axial: { on: axial !== null, value: axial ?? 50000 },
  bending: { on: bending !== null, value: bending ?? 2000 },
  torsion: { on: torsion !== null, value: torsion ?? 300 },
})

// Ready-made scenarios: one click fills geometry, material and loads.
export const PRESETS = [
  {
    id: 'tension',
    name: 'Lab Tension Bar',
    desc: 'Steel bar, pure axial pull',
    params: {
      length: 1.0, radius: 0.05, elementSize: 0.035,
      materialName: 'Structural Steel (S355)',
      loads: loads(120000),
      bendingX: 0, bendingY: 0,
    },
  },
  {
    id: 'drivetrain',
    name: 'Drivetrain Shaft',
    desc: 'Steel shaft under torsion',
    params: {
      length: 1.2, radius: 0.045, elementSize: 0.03,
      materialName: 'Structural Steel (S355)',
      loads: loads(null, null, 450),
      bendingX: 0, bendingY: 0,
    },
  },
  {
    id: 'cantilever',
    name: 'Cantilever Beam',
    desc: 'Aluminium arm, end bending load',
    params: {
      length: 1.0, radius: 0.05, elementSize: 0.03,
      materialName: 'Aluminium (6061-T6)',
      loads: loads(null, 2500),
      bendingX: 0.04, bendingY: 0,
    },
  },
  {
    id: 'combined',
    name: 'Combined Titanium',
    desc: 'Axial + bending + torsion',
    params: {
      length: 0.8, radius: 0.04, elementSize: 0.03,
      materialName: 'Titanium (Ti-6Al-4V)',
      loads: loads(40000, 1500, 200),
      bendingX: 0.02, bendingY: 0.02,
    },
  },
  {
    id: 'quick',
    name: 'Quick & Coarse',
    desc: 'Fast demo, coarse mesh',
    params: {
      length: 1.0, radius: 0.1, elementSize: 0.06,
      materialName: 'Structural Steel (S355)',
      loads: loads(50000, null, 300),
      bendingX: 0, bendingY: 0,
    },
  },
]

export const MESH_SIZES = [
  { label: 'Coarse', value: 0.06, note: 'fast preview' },
  { label: 'Medium', value: 0.035, note: 'balanced' },
  { label: 'Fine', value: 0.02, note: 'accurate, slower' },
]
