import os
import time

import meshio
import numpy as np
from scipy import sparse
from scipy.sparse.linalg import spsolve

from solver.material import get_elasticity_matrix
from solver.fea_math import (assemble_global_stiffness, apply_boundary_conditions,
                             compute_von_mises_stress, torsion_load_forces)
from solver.analysis import analytical_peak_stresses, safety_assessment
from mesh.generate_mesh import generate_shaft_mesh


def _validate(params):
    if params["length"] <= 0:
        raise ValueError("Shaft length must be positive")
    if params["radius"] <= 0:
        raise ValueError("Shaft radius must be positive")
    if params.get("element_size", 0) is not None and params["element_size"] <= 0:
        raise ValueError("Mesh element size must be positive")
    # E / nu ranges are validated by get_elasticity_matrix.


def solve_fea(params):
    """Run the shaft FEA described by `params`.

    Returns a results dict (max stress/displacement, mesh size, timing,
    analytical cross-check, safety verdict) and also writes
    output/deformed_shaft.vtk holding the UNDEFORMED points plus
    Displacement and Von_Mises point fields -- the standard convention
    (ParaView/PyVista add Displacement themselves). Previously deformed
    points were written, so every consumer that added Displacement
    double-deformed the shaft.
    """
    _validate(params)
    t_start = time.perf_counter()
    length = params["length"]
    radius = params["radius"]
    E = params["E"]
    nu = params["nu"]
    element_size = params["element_size"]
    load_type = params["load_type"]
    load_value = params["load_value"]  # Dict: 'axial' (N), 'bending' (N), 'torsion' (Nm)
    bending_pos = params.get("bending_pos", {"x": 0.0, "y": 0.0})
    yield_strength = params.get("yield_strength")
    material_name = params.get("material_name", "Custom")

    mesh_file = generate_shaft_mesh(length=length, radius=radius, element_size=element_size)
    mesh_time = time.perf_counter() - t_start

    print("[✓] Reading mesh...")
    mesh = meshio.read(mesh_file)
    points = np.asarray(mesh.points, dtype=float)
    cells = np.asarray(mesh.cells_dict["tetra"])
    num_nodes = len(points)
    print(f"[✓] Mesh: {num_nodes} nodes, {len(cells)} tetra elements")

    D = get_elasticity_matrix(E, nu)

    t0 = time.perf_counter()
    print("[✓] Assembling global stiffness matrix (sparse)...")
    K = assemble_global_stiffness(points, cells, D)
    total_dofs = num_nodes * 3

    F = np.zeros(total_dofs)
    z_max = np.max(points[:, 2])
    load_node_indices = np.flatnonzero(np.isclose(points[:, 2], z_max, atol=1e-6))
    if len(load_node_indices) == 0:
        raise RuntimeError("No nodes found on the loaded (top) face")

    for part in load_type.split("+"):
        part = part.strip().lower()
        if part == "axial" and load_value.get("axial", 0) != 0:
            F[load_node_indices * 3 + 2] += load_value["axial"] / len(load_node_indices)
        elif part == "bending" and load_value.get("bending", 0) != 0:
            bending_force = load_value["bending"]
            target = np.array([bending_pos["x"], bending_pos["y"]])
            distances = np.linalg.norm(points[load_node_indices, :2] - target, axis=1)
            node = load_node_indices[np.argmin(distances)]
            F[node * 3 + 1] += bending_force
            print(f"[✓] Applied bending load of {bending_force} N at node {node} "
                  f"(approx x={points[node,0]:.3f}, y={points[node,1]:.3f})")
        elif part == "torsion" and load_value.get("torsion", 0) != 0:
            fx, fy = torsion_load_forces(points[load_node_indices], load_value["torsion"])
            F[load_node_indices * 3 + 0] += fx
            F[load_node_indices * 3 + 1] += fy
        elif part not in ["axial", "bending", "torsion"]:
            raise ValueError(f"Invalid load component '{part}' in load_type '{load_type}'")

    z_min = np.min(points[:, 2])
    fixed_nodes = np.flatnonzero(np.isclose(points[:, 2], z_min, atol=1e-6))
    fixed_dofs = (fixed_nodes[:, None] * 3 + np.arange(3)).ravel()

    print("[✓] Applying boundary conditions...")
    K_reduced, F_reduced, free_dofs = apply_boundary_conditions(K, F, fixed_dofs)
    print(f"System size before BC: {total_dofs} DOFs")
    print(f"System size after BC:  {K_reduced.shape[0]} DOFs")

    print("[✓] Solving system (sparse direct)...")
    U_reduced = spsolve(K_reduced.tocsc(), F_reduced)
    if not np.all(np.isfinite(U_reduced)):
        raise RuntimeError("Solver returned non-finite displacements "
                           "(singular system? check boundary conditions / mesh)")
    assembly_and_solve_time = time.perf_counter() - t0

    U = np.zeros(total_dofs)
    U[free_dofs] = U_reduced
    displacement = U.reshape((-1, 3))

    print("[✓] Computing von Mises stress...")
    stress = compute_von_mises_stress(points, cells, U, D)

    os.makedirs("output", exist_ok=True)
    output_path = os.path.join("output", "deformed_shaft.vtk")
    meshio.write(
        output_path,
        meshio.Mesh(points=points, cells={"tetra": cells},
                    point_data={"Displacement": displacement, "Von_Mises": stress}),
    )

    disp_mag = np.linalg.norm(displacement, axis=1)
    analytical = analytical_peak_stresses(length, radius, load_type, load_value)
    max_vm = float(stress.max()) if len(stress) else 0.0
    results = {
        "material_name": material_name,
        "num_nodes": int(num_nodes),
        "num_elements": int(len(cells)),
        "free_dofs": int(len(free_dofs)),
        "max_von_mises_Pa": max_vm,
        "max_von_mises_node": int(np.argmax(stress)) if len(stress) else None,
        "max_displacement_m": float(disp_mag.max()) if len(disp_mag) else 0.0,
        "max_displacement_node": int(np.argmax(disp_mag)) if len(disp_mag) else None,
        "analytical": analytical,
        "analytical_error_pct": (
            100.0 * (max_vm - analytical["von_mises_Pa"]) / analytical["von_mises_Pa"]
            if analytical["von_mises_Pa"] > 0 else None
        ),
        "safety": safety_assessment(max_vm, yield_strength),
        "yield_strength_Pa": yield_strength,
        "mesh_time_s": mesh_time,
        "assembly_and_solve_time_s": assembly_and_solve_time,
        "total_time_s": time.perf_counter() - t_start,
        "output_path": output_path,
    }
    print(f"[✓] FEA completed in {results['total_time_s']:.1f}s -- results saved to {output_path}")
    print(f"    max von Mises = {max_vm/1e6:.2f} MPa "
          f"(analytical {analytical['von_mises_Pa']/1e6:.2f} MPa), "
          f"max |u| = {results['max_displacement_m']*1e3:.3f} mm, "
          f"verdict: {results['safety']['verdict']}")
    return results
