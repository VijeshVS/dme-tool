import numpy as np

# Material presets: E and yield strength in Pa, density in kg/m^3.
# Values are typical textbook/handbook figures for the named alloy/condition.
MATERIALS = {
    "Custom": None,
    "Structural Steel (S355)": {
        "E": 200e9, "nu": 0.30, "yield_strength": 355e6, "density": 7850,
    },
    "Stainless Steel (304)": {
        "E": 193e9, "nu": 0.29, "yield_strength": 215e6, "density": 7900,
    },
    "Aluminium (6061-T6)": {
        "E": 68.9e9, "nu": 0.33, "yield_strength": 276e6, "density": 2700,
    },
    "Titanium (Ti-6Al-4V)": {
        "E": 113.8e9, "nu": 0.34, "yield_strength": 880e6, "density": 4430,
    },
    "Cast Iron (GG25)": {
        "E": 100e9, "nu": 0.26, "yield_strength": 250e6, "density": 7200,
    },
    "Copper (annealed)": {
        "E": 117e9, "nu": 0.34, "yield_strength": 70e6, "density": 8960,
    },
}


def get_material(name):
    """Return the preset dict for `name`, or None for 'Custom'/unknown."""
    preset = MATERIALS.get(name)
    return dict(preset) if preset else None


def get_elasticity_matrix(E, nu):
    """Isotropic linear-elastic constitutive matrix D (Voigt order
    [xx, yy, zz, xy, yz, zx] with engineering shear strains)."""
    if E <= 0:
        raise ValueError(f"Young's modulus E must be positive, got {E}")
    if not -1.0 < nu < 0.5:
        raise ValueError(f"Poisson's ratio nu must be in (-1, 0.5), got {nu}")
    factor = E / ((1 + nu) * (1 - 2 * nu))
    D = factor * np.array([
        [1 - nu, nu, nu, 0, 0, 0],
        [nu, 1 - nu, nu, 0, 0, 0],
        [nu, nu, 1 - nu, 0, 0, 0],
        [0, 0, 0, (1 - 2*nu)/2, 0, 0],
        [0, 0, 0, 0, (1 - 2*nu)/2, 0],
        [0, 0, 0, 0, 0, (1 - 2*nu)/2],
    ])
    return D
