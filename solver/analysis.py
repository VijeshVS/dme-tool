"""Closed-form (textbook) shaft formulas + safety assessment.

These give an independent sanity check on the FEA numbers: for a solid
circular cantilever shaft the peak values have simple analytical forms,
so a large FEA/analytical discrepancy flags a meshing or setup problem
rather than real physics.
"""
import numpy as np


def analytical_peak_stresses(length, radius, load_type, load_value):
    """
    Peak stresses for a solid circular shaft (fixed at z=0, loaded at z=L):
      axial:    sigma = P / A
      bending:  sigma = M*c / I,  with M = F*L (transverse end load)
      torsion:  tau   = T*r / J
    Combined peak von Mises uses sigma = |sigma_axial| + sigma_bending
    (worst outer fibre, conservative) and the torsional shear:
      sigma_vm = sqrt(sigma^2 + 3*tau^2)
    Saint-Venant end effects near the fixed face are not captured, so
    expect agreement within a few % on a reasonable mesh.
    """
    parts = {p.strip().lower() for p in load_type.split("+")}
    A = np.pi * radius**2
    I = np.pi * radius**4 / 4.0        # second moment of area
    J = 2.0 * I                        # polar second moment

    sigma_axial = abs(load_value.get("axial", 0.0)) / A if "axial" in parts else 0.0
    sigma_bending = (
        abs(load_value.get("bending", 0.0)) * length * radius / I
        if "bending" in parts else 0.0
    )
    tau_torsion = abs(load_value.get("torsion", 0.0)) * radius / J if "torsion" in parts else 0.0

    sigma = sigma_axial + sigma_bending
    return {
        "axial_stress_Pa": sigma_axial,
        "bending_stress_Pa": sigma_bending,
        "torsional_shear_Pa": tau_torsion,
        "von_mises_Pa": float(np.sqrt(sigma**2 + 3.0 * tau_torsion**2)),
    }


def safety_assessment(max_von_mises_Pa, yield_strength_Pa):
    """Factor of safety against yield, with a plain-language verdict."""
    if not yield_strength_Pa or yield_strength_Pa <= 0:
        return {"factor_of_safety": None, "verdict": "N/A (no yield strength)"}
    fos = yield_strength_Pa / max_von_mises_Pa if max_von_mises_Pa > 0 else float("inf")
    if fos >= 1.5:
        verdict = "PASS"
    elif fos >= 1.0:
        verdict = "MARGINAL (FoS < 1.5)"
    else:
        verdict = "FAIL - exceeds yield strength"
    return {"factor_of_safety": float(fos), "verdict": verdict}
