# ShaftScope

Interactive 3D finite-element analysis of a solid circular shaft
(cantilever: base fixed, loads at the free end) — now with a web UI:
React + Tailwind frontend, FastAPI backend, the original Gmsh + sparse
tet4 solver underneath.

```
frontend/                React + Vite + Tailwind app (react-router)
  src/App.jsx            shell: header nav (Home | Analyze Load | Applications) + routes
  src/pages/             LandingPage (/ — problem statement, existing systems,
                         objectives, methodology, result, with a live 3D demo),
                         StudioPage (/analyze-load), ApplicationsGallery,
                         ApplicationDetail (per-machine scenes + insights)
  src/components/        ControlPanel (presets/sliders/loads), ShaftViewer3D
                         (Three.js deformed mesh, stress colours, animation),
                         ApplicationScene (machine context props per app),
                         Charts (stress/displacement profiles, histogram)
  src/applications.js    Drivetrain / Pump / Gearbox / Cantilever scenarios:
                         preset loads + failure-mode insight text
  src/hooks/             useSimulation (shared params/run/materials state)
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

The **Applications** tab (`/applications`) adds guided, machine-context
scenarios — Drivetrain, Motor & Pump, Industrial Gearbox, Cantilever/Trailer
Axle (`/applications/:id`). Each auto-runs its signature load case, shows the
shaft inside a stylized machine (gearbox+wheel, motor+coupling+impeller,
meshing gears+bearings, mounting plate+pulley+belt), and explains where
stress peaks, what fails first, and a design tip. Context scenes are
schematic: the solver shaft is cantilever-fixed while real shafts sit in
bearings at both ends — read patterns and safety verdicts, not
certification-grade numbers.

## Deployment (Vercel frontend + Render backend)

**Backend → Render** (Docker image includes the Gmsh binary):
`render.yaml` is a Render Blueprint — Dashboard → New → Blueprint → pick this
repo, or create it with the Render CLI (see below). Service gets a URL like
`https://shaftscope-api.onrender.com` with `GET /api/health` as health check.
(Free instances sleep when idle — first request after idle can take ~30–60 s.)

**Frontend → Vercel**: import the repo with **Root Directory = `frontend`**,
and set the build-time env var pointing at the backend:

```
VITE_API_BASE_URL=https://shaftscope-api.onrender.com
```

`frontend/vercel.json` adds the SPA rewrite so `/analyze-load` and
`/applications/:id` work on refresh. Backend CORS already allows
`*.vercel.app` origins (plus `localhost:5173` for dev); for a custom domain
set `CORS_ORIGINS=https://your-domain` on the Render service.

Or via CLIs from the repo root:

```bash
# backend (Docker runtime; the repo-root Dockerfile is picked up automatically)
render services create --name shaftscope-api --type web_service \
  --repo https://github.com/VijeshVS/dme-tool --branch main \
  --runtime docker --plan free --health-check-path /api/health

# frontend (set VITE_API_BASE_URL to the Render URL in Vercel env first)
cd frontend && vercel deploy --prod
```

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
