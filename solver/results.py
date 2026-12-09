"""Payload builders that turn a solved VTK mesh into the JSON the
frontend renders (3D surface mesh, axial profiles, histogram).

Pure numpy -- no FastAPI/Gmsh needed, so these are unit-testable.
"""
import numpy as np
from collections import Counter


def surface_triangles(cells):
    """Faces of the tetra mesh that belong to exactly one element
    (the outer skin), as an (n_tri, 3) int array of node ids.
    Interior faces are shared by 2 tets and cancel out."""
    cells = np.asarray(cells)
    faces = np.array([
        cells[:, [0, 1, 2]], cells[:, [0, 1, 3]],
        cells[:, [0, 2, 3]], cells[:, [1, 2, 3]],
    ])  # (4, n_el, 3)
    flat = faces.reshape(-1, 3)
    keys = [tuple(sorted(f)) for f in flat]
    counts = Counter(keys)
    tris = [k for k in keys if counts[k] == 1]
    return np.array(tris, dtype=int) if tris else np.empty((0, 3), dtype=int)


def axial_profiles(points, von_mises, disp_magnitude, n_bins=60):
    """Bin nodes along the shaft axis (z) and summarise stress/disp per bin.
    Returns dict of plain lists: z, vm_max, vm_mean, disp_max."""
    z = np.asarray(points)[:, 2]
    vm = np.asarray(von_mises, dtype=float)
    disp = np.asarray(disp_magnitude, dtype=float)
    edges = np.linspace(z.min(), z.max(), n_bins + 1) if len(z) else np.array([0.0, 1.0])
    idx = np.clip(np.digitize(z, edges[1:-1]), 0, n_bins - 1) if len(z) else np.array([], dtype=int)
    centers = 0.5 * (edges[:-1] + edges[1:])
    vm_max = np.zeros(n_bins); vm_mean = np.zeros(n_bins); d_max = np.zeros(n_bins)
    filled = np.zeros(n_bins, dtype=bool)
    for b in range(n_bins):
        m = idx == b
        if m.any():
            filled[b] = True
            vm_max[b] = vm[m].max(); vm_mean[b] = vm[m].mean(); d_max[b] = disp[m].max()
    if filled.any() and not filled.all():
        # Coarse meshes have empty z-bins; interpolate instead of plotting 0.
        xs = np.flatnonzero(filled)
        vm_max = np.interp(np.arange(n_bins), xs, vm_max[xs])
        vm_mean = np.interp(np.arange(n_bins), xs, vm_mean[xs])
        d_max = np.interp(np.arange(n_bins), xs, d_max[xs])
    return {
        "z": np.round(centers, 6).tolist(),
        "vm_max_Pa": np.round(vm_max, 3).tolist(),
        "vm_mean_Pa": np.round(vm_mean, 3).tolist(),
        "disp_max_m": np.round(d_max, 9).tolist(),
    }


def histogram_bins(values, n_bins=30):
    values = np.asarray(values, dtype=float)
    if len(values) == 0 or values.max() == 0:
        return {"edges_Pa": [0.0, 1.0], "counts": [0]}
    counts, edges = np.histogram(values, bins=n_bins)
    return {"edges_Pa": np.round(edges, 3).tolist(), "counts": counts.astype(int).tolist()}


def build_results_payload(points, cells, displacement, von_mises, summary):
    """Assemble the full /api/simulate response body (JSON-ready)."""
    points = np.asarray(points, dtype=float)
    displacement = np.asarray(displacement, dtype=float)
    von_mises = np.asarray(von_mises, dtype=float)
    tris = surface_triangles(cells)
    return {
        "summary": summary,
        "mesh": {
            "points": np.round(points, 6).tolist(),
            "displacement": np.round(displacement, 9).tolist(),
            "von_mises_Pa": np.round(von_mises, 3).tolist(),
            "triangles": tris.astype(int).tolist(),
        },
        "profiles": axial_profiles(points, von_mises, np.linalg.norm(displacement, axis=1)),
        "histogram": histogram_bins(von_mises),
    }
