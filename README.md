# ShaftFEA Studio

Interactive 3D finite-element analysis of a solid circular shaft
(cantilever: base fixed, loads at the free end) — now with a web UI:
React + Tailwind frontend, FastAPI backend, the original Gmsh + sparse
tet4 solver underneath.

```
frontend/                React + Vite + Tailwind app
  src/App.jsx            dashboard layout, KPI cards, run flow
  src/components/        ControlPanel (presets/sliders/loads), ShaftViewer3D
                         (Three.js deformed mesh, stress colours, animation),
                         Charts (stress/displacement profiles, histogram)
  src/presets.js         ready-made scenarios + material fallback data
backend/app.py           FastAPI: GET /api/health, GET /api/materials,
                         POST /api/simulate (mesh + profiles + histogram JSON)
solver/fea_solver.py     driver: mesh -> assemble -> load -> solve -> VTK + results
solver/fea_math.py       tet4 stiffness/stress recovery, BCs, torsion distribution
solver/material.py       elasticity matrix + material presets (E, nu, yield)
solver/analysis.py       closed-form checks + yield safety verdict
solver/results.py        payload builders: surface mesh, axial profiles, histogram
mesh/generate_mesh.py    Gmsh tetrahedral meshing
tests/                   unit/integration tests (no Gmsh needed)
main.py                  legacy Tkinter GUI (kept, superseded by the web app)
output/                  shaft.vtk (mesh), deformed_shaft.vtk (results)
```

## Running the web app

Prerequisites: Python 3.11/3.12, Node 18+, Gmsh binary on PATH
(`brew install gmsh` / `apt install gmsh`), Tkinter not needed.

Terminal 1 — backend (from project root):

```bash
python3.11 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt        # or backend/requirements.txt (lighter)
uvicorn backend.app:app --port 8000
```

Terminal 2 — frontend:

```bash
cd frontend
npm install
npm run dev                            # http://localhost:5173 (proxies /api -> :8000)
```

Open http://localhost:5173, pick a ready-made scenario (or tune geometry,
material and loads yourself), hit **Run Simulation**. You get KPI cards
(peak von Mises, max displacement, analytical cross-check %, safety vs
yield), an interactive 3D deformed shaft coloured by stress (animate the
load, exaggerate deflection, orbit/zoom), and stress/displacement/distribution
charts.

### Legacy desktop GUI

```bash
python main.py   # Tkinter + PyVista, same solver
```

## Solver highlights

- Sparse vectorised assembly (CSR) + sparse direct solve — fine meshes
  that were impossible with the original dense O((3N)²) matrix now run
  in well under a second.
- Torsion nodal forces normalised so the resultant torque equals the
  requested Nm exactly, independent of mesh density.
- `deformed_shaft.vtk` stores undeformed points + Displacement/Von_Mises
  fields (standard convention; the old file double-deformed in viewers).
- Material presets with yield strengths; Factor of Safety verdict
  (PASS / MARGINAL / FAIL) and closed-form peak-stress cross-check
  (σ=P/A, σ=FLR/I, τ=TR/J) shown alongside every FEA result.
- Web 3D view rotates nodes properly under torsion (finite-twist
  display) instead of linearly scaling tangential displacement into a cone.

## Verification

```bash
python -m unittest discover -s tests   # 17 tests, synthetic meshes, no Gmsh needed
```

Covers sparse-vs-dense assembly, torsion resultant, strain patch test,
analytical formulas, safety verdicts, surface-mesh/profile/histogram
payload builders, and an end-to-end synthetic solve.

## Model assumptions & limitations

- Linear elasticity, small deflections, isotropic material; tet4
  constant-strain elements (stiff in bending — treat bending peaks and
  the fixed-face stress with care; refine the mesh for accuracy).
- Bending is a single-node transverse point load at the free end, so its
  local peak is mesh-singular; the analytical comparison uses σ = FLR/I.
- Solid shaft only; fully clamped base. Loads distributed over the
  free-end face nodes (element size ≪ radius needed).

## Suggested next steps

1. Mesh-convergence study (3 sizes + Richardson extrapolation) in the UI.
2. tet10 quadratic elements for bending accuracy.
3. Hollow/stepped shafts; simply-supported boundary options.
4. Fatigue (Goodman) and modal (natural frequency) analysis.
