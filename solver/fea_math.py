"""
Linear tetrahedral (tet4) element math.

Assembly and stress recovery are vectorised over elements (in chunks, to
bound memory) and stored as a scipy sparse matrix. The previous dense
implementation needed O((3N)^2) memory -- a fine mesh quickly exhausted
RAM; the sparse form only stores the ~dozens of non-zeros per row.
"""
import numpy as np
from scipy import sparse

_CHUNK = 50_000  # elements per vectorised block


def _element_B_volumes(coords_e):
    """coords_e: (n_el, 4, 3) -> B (n_el, 6, 12), volume (n_el,), valid mask.

    For a tet with shape functions N_i, A = [[1, x, y, z], ...] over the 4
    nodes and grad(N_i) = inv(A)[1:, i]. Degenerate elements (volume ~ 0)
    are flagged invalid instead of producing inf/nan stiffness.
    """
    n = len(coords_e)
    A = np.ones((n, 4, 4))
    A[:, :, 1:] = coords_e
    detA = np.linalg.det(A)
    volume = np.abs(detA) / 6.0
    valid = volume > 1e-14

    B = np.zeros((n, 6, 12))
    # grads[e, i, :] = invA[e, 1:, i]  ->  transpose of invA[:, 1:, :]
    grads = np.linalg.inv(A[valid])[:, 1:, :].transpose(0, 2, 1)
    g = grads  # (n_valid, 4, 3)
    Bv = B[valid]
    Bv[:, 0, 0::3] = g[:, :, 0]
    Bv[:, 1, 1::3] = g[:, :, 1]
    Bv[:, 2, 2::3] = g[:, :, 2]
    Bv[:, 3, 0::3] = g[:, :, 1]; Bv[:, 3, 1::3] = g[:, :, 0]
    Bv[:, 4, 1::3] = g[:, :, 2]; Bv[:, 4, 2::3] = g[:, :, 1]
    Bv[:, 5, 0::3] = g[:, :, 2]; Bv[:, 5, 2::3] = g[:, :, 0]
    B[valid] = Bv
    return B, volume, valid


def compute_element_stiffness(coords, D):
    """Single-element stiffness (4 nodes x 3 dof). Kept as the clear,
    reference implementation; the vectorised path below must match it."""
    coords_e = np.asarray(coords, dtype=float)[None, :, :]
    B, volume, valid = _element_B_volumes(coords_e)
    if not valid[0]:
        return np.zeros((12, 12))
    return volume[0] * (B[0].T @ D @ B[0])


def assemble_global_stiffness(points, cells, D):
    """Assemble the global stiffness matrix as CSR sparse.

    points: (n_nodes, 3), cells: (n_el, 4) node ids, D: (6, 6).
    Returns sparse.csr_matrix of shape (3*n_nodes, 3*n_nodes).
    """
    points = np.asarray(points, dtype=float)
    cells = np.asarray(cells)
    n_nodes = len(points)
    rows_all, cols_all, data_all = [], [], []

    for start in range(0, len(cells), _CHUNK):
        chunk = cells[start:start + _CHUNK]
        B, volume, valid = _element_B_volumes(points[chunk])
        if not valid.any():
            continue
        chunk, B, volume = chunk[valid], B[valid], volume[valid]
        # ke = V * B^T D B  for every element at once
        ke = np.einsum('eji,jk,ekl->eil', B, D, B) * volume[:, None, None]

        dofs = (chunk[:, :, None] * 3 + np.arange(3)).reshape(len(chunk), 12)
        rows = np.repeat(dofs[:, :, None], 12, axis=2).reshape(len(chunk), -1)
        cols = np.repeat(dofs[:, None, :], 12, axis=1).reshape(len(chunk), -1)
        rows_all.append(rows.ravel())
        cols_all.append(cols.ravel())
        data_all.append(ke.reshape(len(chunk), -1).ravel())

    if not rows_all:
        return sparse.csr_matrix((3 * n_nodes, 3 * n_nodes))
    K = sparse.coo_matrix(
        (np.concatenate(data_all),
         (np.concatenate(rows_all), np.concatenate(cols_all))),
        shape=(3 * n_nodes, 3 * n_nodes),
    )
    return K.tocsr()


def apply_boundary_conditions(K, F, fixed_dofs):
    """
    Remove fixed DOFs. Works for dense or sparse K.
    Returns (K_reduced, F_reduced, free_dofs).
    """
    total_dofs = K.shape[0]
    free_dofs = np.setdiff1d(np.arange(total_dofs), np.asarray(fixed_dofs))
    K_reduced = K[np.ix_(free_dofs, free_dofs)]
    if sparse.issparse(K_reduced):
        K_reduced = K_reduced.tocsr()
    return K_reduced, F[free_dofs], free_dofs


def compute_von_mises_stress(points, cells, U, D):
    """Element von Mises stress averaged to nodes (bincount accumulation)."""
    points = np.asarray(points, dtype=float)
    cells = np.asarray(cells)
    vm = np.zeros(len(cells))
    for start in range(0, len(cells), _CHUNK):
        chunk = cells[start:start + _CHUNK]
        B, volume, valid = _element_B_volumes(points[chunk])
        if not valid.any():
            continue
        B = B[valid]
        dofs = (chunk[:, :, None] * 3 + np.arange(3)).reshape(len(chunk), 12)
        u_e = np.asarray(U)[dofs][valid]
        strain = np.einsum('eij,ej->ei', B, u_e)
        sigma = strain @ D.T
        vm_e = np.sqrt(
            0.5 * ((sigma[:, 0] - sigma[:, 1])**2
                   + (sigma[:, 1] - sigma[:, 2])**2
                   + (sigma[:, 2] - sigma[:, 0])**2)
            + 3.0 * (sigma[:, 3]**2 + sigma[:, 4]**2 + sigma[:, 5]**2)
        )
        idx = np.flatnonzero(valid) + start
        vm[idx] = vm_e

    stress = np.bincount(cells.ravel(), weights=np.repeat(vm, 4),
                         minlength=len(points))
    counts = np.bincount(cells.ravel(), minlength=len(points))
    nz = counts > 0
    stress[nz] /= counts[nz]
    return stress


def torsion_load_forces(coords_xy, torque):
    """
    Nodal forces on nodes at (x, y) whose moment about z sums to `torque` Nm:
        F_i = T * (-y_i, x_i) / sum_j (x_j^2 + y_j^2)
    so sum(x*Fy - y*Fx) == T exactly, independent of node count/spacing.
    (The old code used F_i = T*(-y_i, x_i) unnormalised, whose resultant
    torque scaled with sum(r^2) of the top-face nodes -- wrong and
    mesh-dependent.)
    Returns (Fx, Fy) arrays shaped like coords_xy.
    """
    coords_xy = np.asarray(coords_xy, dtype=float)
    x, y = coords_xy[:, 0], coords_xy[:, 1]
    denom = np.sum(x**2 + y**2)
    if denom <= 0:
        raise ValueError("Cannot apply torsion: top-face nodes all on the axis (sum r^2 = 0)")
    scale = torque / denom
    return -y * scale, x * scale
