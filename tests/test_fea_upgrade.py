"""Tests for the sparse solver upgrade. Run from project root:
    python -m pytest tests/ -q      (or)      python -m unittest discover tests
No Gmsh installation needed: meshes here are built synthetically.
"""
import os
import sys
import tempfile
import unittest

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from solver.material import MATERIALS, get_elasticity_matrix, get_material
from solver.fea_math import (assemble_global_stiffness, compute_element_stiffness,
                             compute_von_mises_stress, torsion_load_forces)
from solver.analysis import analytical_peak_stresses, safety_assessment

E_STEEL, NU = 200e9, 0.3


def beam_mesh(nx=2, ny=2, nz=8, sx=0.2, sy=0.2, sz=1.0):
    """Structured box subdivided into 6 tets per cube (main-diagonal split)."""
    xs = np.linspace(0, sx, nx + 1); ys = np.linspace(0, sy, ny + 1); zs = np.linspace(0, sz, nz + 1)

    def nid(i, j, k):
        return (k * (ny + 1) + j) * (nx + 1) + i

    points = np.array([(x, y, z) for z in zs for y in ys for x in xs], dtype=float)
    cells = []
    split = [((1, 0, 0), (1, 1, 0)), ((1, 1, 0), (0, 1, 0)), ((0, 1, 0), (0, 1, 1)),
             ((0, 1, 1), (0, 0, 1)), ((0, 0, 1), (1, 0, 1)), ((1, 0, 1), (1, 0, 0))]
    for k in range(nz):
        for j in range(ny):
            for i in range(nx):
                c = {(a, b, d): nid(i + a, j + b, k + d)
                     for a in (0, 1) for b in (0, 1) for d in (0, 1)}
                for a, b in split:
                    cells.append([c[(0, 0, 0)], c[a], c[b], c[(1, 1, 1)]])
    return points, np.array(cells)


class TestMaterial(unittest.TestCase):
    def test_presets_sane(self):
        for name, m in MATERIALS.items():
            if m is None:
                continue
            self.assertGreater(m["E"], 0)
            self.assertTrue(-1 < m["nu"] < 0.5)
            self.assertGreater(m["yield_strength"], 0)

    def test_invalid_inputs_rejected(self):
        for E, nu in [(0, 0.3), (-1e9, 0.3), (200e9, 0.5), (200e9, 1.0)]:
            with self.assertRaises(ValueError):
                get_elasticity_matrix(E, nu)

    def test_custom_has_no_preset(self):
        self.assertIsNone(get_material("Custom"))


class TestSparseAssembly(unittest.TestCase):
    def test_matches_dense_reference(self):
        points, cells = beam_mesh(nx=1, ny=1, nz=2)
        D = get_elasticity_matrix(E_STEEL, NU)
        K_sparse = assemble_global_stiffness(points, cells, D).toarray()
        K_dense = np.zeros((len(points) * 3, len(points) * 3))
        for tet in cells:
            ke = compute_element_stiffness(points[tet], D)
            dofs = np.array([[n * 3, n * 3 + 1, n * 3 + 2] for n in tet]).ravel()
            K_dense[np.ix_(dofs, dofs)] += ke
        np.testing.assert_allclose(K_sparse, K_dense, rtol=1e-8, atol=1e-3)

    def test_symmetric(self):
        points, cells = beam_mesh()
        D = get_elasticity_matrix(E_STEEL, NU)
        K = assemble_global_stiffness(points, cells, D)
        np.testing.assert_allclose((K - K.T).toarray(), 0, atol=1e-3)


class TestTorsionForces(unittest.TestCase):
    def test_resultant_torque_equals_requested(self):
        rng = np.random.default_rng(0)
        coords = rng.uniform(-0.1, 0.1, size=(37, 2))
        T = 250.0
        fx, fy = torsion_load_forces(coords, T)
        torque = np.sum(coords[:, 0] * fy - coords[:, 1] * fx)
        self.assertAlmostEqual(torque, T, places=6)

    def test_on_axis_nodes_rejected(self):
        with self.assertRaises(ValueError):
            torsion_load_forces(np.zeros((3, 2)), 100.0)


class TestStressPatch(unittest.TestCase):
    def test_uniaxial_strain_single_tet(self):
        pts = np.array([[0., 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]])
        D = get_elasticity_matrix(E_STEEL, NU)
        eps = 1e-3
        U = np.zeros(12)
        for n, (x, y, z) in enumerate(pts):
            U[n * 3] = eps * x
        sigma = D @ np.array([eps, 0, 0, 0, 0, 0])
        expected = np.sqrt(0.5 * ((sigma[0] - sigma[1])**2 + (sigma[1] - sigma[2])**2
                                   + (sigma[2] - sigma[0])**2))
        vm = compute_von_mises_stress(pts, np.array([[0, 1, 2, 3]]), U, D)
        np.testing.assert_allclose(vm, expected, rtol=1e-9)


class TestAnalytical(unittest.TestCase):
    def test_pure_axial(self):
        a = analytical_peak_stresses(1.0, 0.1, "axial", {"axial": 100e3})
        self.assertAlmostEqual(a["von_mises_Pa"], 100e3 / (np.pi * 0.1**2), places=3)

    def test_pure_torsion(self):
        T, r = 500.0, 0.1
        J = np.pi * r**4 / 2
        a = analytical_peak_stresses(1.0, r, "torsion", {"torsion": T})
        self.assertAlmostEqual(a["von_mises_Pa"], np.sqrt(3) * T * r / J, places=3)

    def test_safety_verdicts(self):
        self.assertEqual(safety_assessment(100e6, 355e6)["verdict"], "PASS")
        self.assertTrue(safety_assessment(300e6, 355e6)["verdict"].startswith("MARGINAL"))
        self.assertTrue(safety_assessment(400e6, 355e6)["verdict"].startswith("FAIL"))
        self.assertIsNone(safety_assessment(1e6, None)["factor_of_safety"])


class TestEndToEndSynthetic(unittest.TestCase):
    def test_axial_beam_vs_analytical(self):
        import meshio
        import solver.fea_solver as solver

        points, cells = beam_mesh()
        with tempfile.TemporaryDirectory() as td:
            mesh_path = os.path.join(td, "shaft.vtk")
            meshio.write(mesh_path, meshio.Mesh(points=points, cells={"tetra": cells}))
            orig = solver.generate_shaft_mesh
            solver.generate_shaft_mesh = lambda **kw: mesh_path
            cwd = os.getcwd()
            try:
                os.chdir(td)
                results = solver.solve_fea({
                    "length": 1.0, "radius": 0.1, "E": E_STEEL, "nu": NU,
                    "element_size": 0.05, "load_type": "axial",
                    "load_value": {"axial": 100e3, "bending": 0.0, "torsion": 0.0},
                    "yield_strength": 355e6, "material_name": "Structural Steel (S355)",
                })
            finally:
                solver.generate_shaft_mesh = orig
                os.chdir(cwd)

            # Output VTK must hold UNDEFORMED points (regression: GUI used to double-deform)
            out = meshio.read(os.path.join(td, "output", "deformed_shaft.vtk"))
            np.testing.assert_allclose(out.points, points)

            expected_vm = 100e3 / (np.pi * 0.1**2)
            # Coarse synthetic mesh + clamp end effects: agree within 35%.
            self.assertLess(abs(results["max_von_mises_Pa"] - expected_vm) / expected_vm, 0.35)
            expected_uz = 100e3 * 1.0 / (np.pi * 0.1**2 * E_STEEL)
            self.assertLess(abs(results["max_displacement_m"] - expected_uz) / expected_uz, 0.25)
            self.assertEqual(results["safety"]["verdict"], "PASS")


if __name__ == "__main__":
    unittest.main()
