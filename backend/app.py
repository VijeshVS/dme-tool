"""FastAPI backend for the ShaftScope web app.

Wraps the existing solver (Gmsh meshing + sparse tet4 FEA) behind:
  GET  /api/health      -> {status, gmsh}
  GET  /api/materials   -> material presets
  POST /api/simulate    -> summary + 3D mesh + chart series (see solver/results.py)

Run from the project root:  uvicorn backend.app:app --port 8000
"""
import os
import shutil
import threading

import meshio
import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from solver.fea_solver import solve_fea
from solver.material import MATERIALS
from solver.results import build_results_payload

app = FastAPI(title="ShaftScope API")
# Local dev + deployed frontend (Vercel projects match the regex; a custom
# domain can be added via the CORS_ORIGINS env var, comma-separated).
_extra_origins = [o.strip() for o in os.environ.get("CORS_ORIGINS", "").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", *_extra_origins],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_methods=["*"], allow_headers=["*"],
)

# solve_fea writes to fixed paths under output/ (shared Gmsh files), so
# runs must be serialised.
_solve_lock = threading.Lock()


class SimulateRequest(BaseModel):
    length: float = Field(gt=0, le=10)
    radius: float = Field(gt=0, le=2)
    E: float = Field(gt=0)
    nu: float = Field(gt=-1, lt=0.5)
    element_size: float = Field(gt=0, le=1)
    axial: float = 0.0        # N
    bending: float = 0.0      # N
    torsion: float = 0.0      # Nm
    bending_x: float = 0.0    # m, position on the end face
    bending_y: float = 0.0    # m
    material_name: str = "Custom"
    yield_strength: float | None = None


@app.get("/api/health")
def health():
    return {"status": "ok", "gmsh": shutil.which("gmsh")}


@app.get("/api/materials")
def materials():
    return {k: v for k, v in MATERIALS.items() if v is not None}


@app.post("/api/simulate")
def simulate(req: SimulateRequest):
    loads = {"axial": req.axial, "bending": req.bending, "torsion": req.torsion}
    active = [k for k, v in loads.items() if v != 0]
    if not active:
        raise HTTPException(400, "Enable at least one load (axial, bending or torsion) with a non-zero value.")

    params = {
        "length": req.length, "radius": req.radius, "E": req.E, "nu": req.nu,
        "element_size": req.element_size,
        "load_type": "+".join(active),
        "load_value": loads,
        "bending_pos": {"x": req.bending_x, "y": req.bending_y},
        "material_name": req.material_name,
        "yield_strength": req.yield_strength,
    }
    try:
        with _solve_lock:
            summary = solve_fea(params)
            mesh = meshio.read("output/deformed_shaft.vtk")
    except FileNotFoundError as e:
        raise HTTPException(503, f"Required tool not found on the server: {e}. "
                                 "Install Gmsh (`brew install gmsh`) and restart the backend.")
    except ValueError as e:
        raise HTTPException(400, str(e))
    except Exception as e:  # surfaced to the UI instead of a bare 500 page
        raise HTTPException(500, f"Simulation failed: {e}")

    payload = build_results_payload(
        points=np.asarray(mesh.points, dtype=float),
        cells=np.asarray(mesh.cells_dict["tetra"]),
        displacement=np.asarray(mesh.point_data["Displacement"], dtype=float),
        von_mises=np.asarray(mesh.point_data["Von_Mises"], dtype=float),
        summary=summary,
    )
    payload["params"] = params
    return payload
