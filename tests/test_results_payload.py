"""Tests for solver/results.py (frontend payload builders)."""
import os
import sys
import unittest

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from solver.results import (axial_profiles, build_results_payload,
                            histogram_bins, surface_triangles)


class TestSurfaceTriangles(unittest.TestCase):
    def test_single_tet_has_4_surface_faces(self):
        tris = surface_triangles(np.array([[0, 1, 2, 3]]))
        self.assertEqual(len(tris), 4)

    def test_shared_face_is_interior(self):
        # Two tets sharing face (0,1,2): 8 faces total, 2 shared -> 6 surface
        cells = np.array([[0, 1, 2, 3], [0, 1, 2, 4]])
        tris = surface_triangles(cells)
        self.assertEqual(len(tris), 6)
        for t in tris:
            self.assertNotEqual(tuple(sorted(t)), (0, 1, 2))


class TestProfilesAndHistogram(unittest.TestCase):
    def test_profiles_shape_and_max(self):
        pts = np.array([[0, 0, 0.0], [0, 0, 0.5], [0, 0, 1.0]])
        prof = axial_profiles(pts, [10.0, 20.0, 30.0], [0.001, 0.002, 0.003], n_bins=3)
        self.assertEqual(len(prof["z"]), 3)
        self.assertAlmostEqual(max(prof["vm_max_Pa"]), 30.0)
        self.assertAlmostEqual(max(prof["disp_max_m"]), 0.003)

    def test_histogram_counts_sum(self):
        h = histogram_bins(np.random.default_rng(0).random(100) * 1e6)
        self.assertEqual(sum(h["counts"]), 100)

    def test_full_payload_keys(self):
        pts = np.array([[0., 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]])
        payload = build_results_payload(
            pts, np.array([[0, 1, 2, 3]]),
            np.zeros((4, 3)), np.array([1.0, 2.0, 3.0, 4.0]),
            summary={"max_von_mises_Pa": 4.0})
        self.assertEqual(set(payload), {"summary", "mesh", "profiles", "histogram"})
        self.assertEqual(len(payload["mesh"]["triangles"]), 4)
        self.assertEqual(len(payload["mesh"]["points"]), 4)


if __name__ == "__main__":
    unittest.main()
