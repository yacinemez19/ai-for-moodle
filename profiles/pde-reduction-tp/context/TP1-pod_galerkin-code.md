# TP1 — `pod_galerkin.py` (complete version, holes H1–H6 filled)

In the student version, each `---- HOLE Hk` line is replaced by `_hole('Hk')`.

```python
"""
pod_galerkin.py -- the POD-Galerkin reduced basis method, applied to the running example of the
course book: opinion dynamics on a social network (book, Section 1.1.3).

TP1 of the course "PDE Model Reductions". READ THIS FILE during Part A of the practical:
each function is labelled with the step of the POD-Galerkin algorithm of the book (Algorithm 2.1)
that it implements. SIX ONE-LINE HOLES, H1 to H6, are left at the key steps of the method: complete
them when the instructions ask for it (search for "HOLE"); a hole not yet completed stops the
notebook with a message naming it.

    HR (high-resolution) model ....... class OpinionModel
    OFFLINE phase (once) ............. sample_grid, sample_random     step 1    parameter sample P_delta
                                       compute_snapshots              step 2    snapshot matrix S
                                       pod, n_rb_energy               steps 3-4 POD basis B_rb
                                       ReducedModel(model, B)         step 5    reduced operators
    ONLINE phase (for each new mu) ... ReducedModel.solve             steps 6-7 reduced system
                                       ReducedModel.reconstruct       step 8    U_h ~ B_rb U_rb
    validation ....................... xnorm, project, relative_errors, Timer

Notations (as in the book): NN = number of FE unknowns, M = number of snapshots, N_rb = dimension
of the reduced basis, B_rb = [xi_1 | ... | xi_Nrb] (NN x N_rb), X = matrix of the inner product
(N_h in the book), here the energy inner product of H^1_0:  (u, v)_X = int_Omega grad u . grad v.
"""
import time
import numpy as np
import scipy.sparse.linalg as spla
import fem2d


def _hole(name):
    """Placeholder of a line to complete (student version of the code)."""
    raise NotImplementedError('%s of pod_galerkin.py is not completed yet: replace the call '
                              "_hole('%s') by your expression (see the comment '---- HOLE %s' "
                              'just above it), save the file and run the cell again' % (name, name, name))


# =================================================================================================
#  HR model
# =================================================================================================
class OpinionModel:
    """Mean polarization time u(mu; x) in the opinion space Omega = (0,1)^2 (book, Section 1.1.3):

            -div(kappa grad u) + b . grad u = 1  in Omega,      u = 0 on the boundary,

    discretized by P1 finite elements on an n x n mesh: NN = (n-1)^2 unknowns (interior nodes).
    Its FE matrix is affine in mu (book, Definition 1.3, Example 1.4):  A(mu) = sum_q theta_q(mu) A_q.

    variant = 'book'      kappa = mu1 in Omega_1 = {x1 < 1/2}, mu2 in Omega_2 = {x1 > 1/2},
                          b = (1, 1); mu = (mu1, mu2) in [0.05, 1]^2, the volatilities of the two
                          communities. This is the running example of the book.
    variant = 'nonaffine' [Part B] kappa(mu; x) = mu1 exp(mu2 x1), b = (1, 1);
                          mu in [0.1, 1] x [-1, 1]. No affine decomposition: A(mu) has to be
                          assembled on the FE mesh for each mu.
    """

    def __init__(self, n=100, variant='book'):
        m = fem2d.Mesh(n)
        self.mesh, self.NN, self.variant = m, m.NN, variant
        K1 = fem2d.stiffness(m, lambda x, y: x < 0.5)      # int_{Omega_1} grad u . grad v
        K2 = fem2d.stiffness(m, lambda x, y: x >= 0.5)     # int_{Omega_2} grad u . grad v
        self.X = (K1 + K2).tocsr()                          # energy inner product of H^1_0
        self.F = fem2d.load(m, 1.0)                         # l(v) = int_Omega v   (Q_l = 1)
        if variant == 'book':
            self.Aq = [K1, K2, fem2d.advection(m, (1.0, 1.0))]   # a_1, a_2 (diffusion), a_3 (advection)
            self.bounds = np.array([[0.05, 1.0], [0.05, 1.0]])
            self.log_scale = (True, True)                   # sample mu1, mu2 log-uniformly
        elif variant == 'nonaffine':
            self.Aq = None                                  # no affine decomposition
            self.A_adv = fem2d.advection(m, (1.0, 1.0))
            self.bounds = np.array([[0.1, 1.0], [-1.0, 1.0]])
            self.log_scale = (True, False)
        else:
            raise ValueError('unknown variant: ' + variant)
        self.affine = self.Aq is not None
        self.d = len(self.bounds)                           # number of parameters

    def theta(self, mu):
        """Coefficients theta_q(mu) of the affine decomposition A(mu) = sum_q theta_q(mu) A_q."""
        if self.variant == 'book':
            # ---- HOLE H1 (one line to complete): the coefficients theta_q(mu) of the affine
            #      decomposition A(mu) = sum_q theta_q(mu) A_q, as a numpy array (book, Example 1.4)
            return np.array([mu[0], mu[1], 1.0])
        raise ValueError('the variant %s has no affine decomposition' % self.variant)

    def kappa(self, mu, x1, x2):
        """Diffusivity (volatility) kappa(mu; x)."""
        if self.variant == 'book':
            return np.where(x1 < 0.5, mu[0], mu[1])
        return mu[0] * np.exp(mu[1] * x1)

    def assemble(self, mu):
        """FE matrix A(mu), NN x NN sparse. Its cost grows with NN (loop over all the triangles
        for the non-affine variant)."""
        if self.affine:
            return sum(t * A for t, A in zip(self.theta(mu), self.Aq))
        return fem2d.stiffness(self.mesh, coef=lambda x, y: self.kappa(mu, x, y)) + self.A_adv

    def solve(self, mu):
        """HR solution U_h(mu) in R^NN: one sparse linear system of size NN (sparse LU)."""
        return spla.spsolve(self.assemble(mu).tocsc(), self.F)


# =================================================================================================
#  OFFLINE phase
# =================================================================================================
def _axis(lo, hi, k, log):
    return np.geomspace(lo, hi, k) if log else np.linspace(lo, hi, k)


def sample_grid(model, k, box=None, log=None):
    """Step 1: tensor grid of k values per parameter (log-uniform for the parameters with
    model.log_scale True, or for all of them if log=True; uniform if log=False), in the parameter
    domain or in a sub-box [[lo1, hi1], [lo2, hi2]]."""
    box = model.bounds if box is None else np.asarray(box, dtype=float)
    logs = model.log_scale if log is None else (log,) * model.d
    axes = [_axis(lo, hi, k, lg) for (lo, hi), lg in zip(box, logs)]
    return np.array(np.meshgrid(*axes, indexing='ij')).reshape(model.d, -1).T


def sample_random(model, M, seed=0, box=None):
    """Step 1 (alternative): M independent random parameters, log-uniform (or uniform)."""
    rng = np.random.default_rng(seed)
    box = model.bounds if box is None else np.asarray(box, dtype=float)
    P = np.empty((M, model.d))
    for i, ((lo, hi), lg) in enumerate(zip(box, model.log_scale)):
        P[:, i] = np.exp(rng.uniform(np.log(lo), np.log(hi), M)) if lg else rng.uniform(lo, hi, M)
    return P


def compute_snapshots(model, P):
    """Step 2: snapshot matrix S = [U_h(mu_1) | ... | U_h(mu_M)]  (NN x M): M HR solves."""
    return np.column_stack([model.solve(mu) for mu in P])


def pod(S, X, N_max=30):
    """Steps 3-4: POD of the snapshots in the X inner product, by the method of snapshots
    (book, Section 2.2 and Algorithm 2.1):
        C = S^T X S  (M x M),   C r_k = lambda_k r_k,   xi_k = lambda_k^(-1/2) S r_k.
    Returns lam (all the M eigenvalues, decreasing order) and B_all = [xi_1 | ... | xi_Nmax],
    the N_max first POD modes (X-orthonormal: B_all^T X B_all = I)."""
    # ---- HOLE H2 (one line to complete): the correlation matrix C (M x M) of the method of
    #      snapshots, in the X inner product (Algorithm 2.1, step 3)
    C = S.T @ (X @ S)
    lam, R = np.linalg.eigh(C)               # symmetric eigenvalue solver, increasing order
    lam, R = lam[::-1], R[:, ::-1]           # -> decreasing order
    lam = np.maximum(lam, 0.0)               # round-off errors can give tiny negative values
    # keep only the numerically meaningful modes (lambda_k > 1e-13 lambda_1)
    N_max = min(N_max, int(np.sum(lam > 1e-13 * lam[0])))
    # ---- HOLE H3 (one line to complete): the N_max first POD modes xi_k = lambda_k^(-1/2) S r_k as
    #      the columns of B_all (step 4); r_k is the column R[:, k-1]
    B_all = S @ R[:, :N_max] / np.sqrt(lam[:N_max])
    return lam, B_all


def n_rb_energy(lam, eps_lost):
    """Energy criterion (book, eq. (2.3.1)): smallest N_rb such that
    sum_{k <= N_rb} lambda_k / sum_k lambda_k >= 1 - eps_lost."""
    ratio = np.cumsum(lam) / lam.sum()
    return int(np.argmax(ratio >= 1.0 - eps_lost) + 1)


class ReducedModel:
    """POD-Galerkin reduced model on the X-orthonormal basis B_all = [xi_1 | ... | xi_Nmax].
    The POD bases are nested: the N first columns of B_all are the POD basis of dimension N, so
    every N <= N_max can be used online with the leading N x N blocks of the stored matrices."""

    def __init__(self, model, B_all):
        """OFFLINE, step 5: reduced operators B^T A_q B (N_max x N_max) and B^T F (N_max),
        computed once from the FE matrices A_q and F of the HR model. Cost O(Q NN N_max^2)."""
        self.model, self.B = model, B_all
        self.N_max = B_all.shape[1]
        self.F_rb = B_all.T @ model.F
        if model.affine:
            # ---- HOLE H4 (one line to complete): the list of the reduced matrices B^T A_q B, one
            #      for each A_q of model.Aq (step 5; compare with self.F_rb)
            self.Aq_rb = [B_all.T @ (A @ B_all) for A in model.Aq]
        else:
            self.Aq_rb = None        # nothing can be precomputed for A(mu): see solve()

    def solve(self, mu, N):
        """ONLINE, steps 6-7: reduced system R(mu) U_rb = f of size N (N <= N_max)."""
        if self.model.affine:
            # step 6: assembly from the stored small matrices, cost O(Q N^2), independent of NN
            # ---- HOLE H5 (one line to complete): the reduced matrix R(mu) (N x N) assembled from
            #      the stored matrices self.Aq_rb and the coefficients self.model.theta(mu) (step 6)
            R = sum(t * A[:N, :N] for t, A in zip(self.model.theta(mu), self.Aq_rb))
        else:
            # no affine decomposition: A(mu) must be assembled on the FE mesh (cost O(NN)),
            # then projected (cost O(NN N^2)), for EACH new mu
            B = self.B[:, :N]
            R = B.T @ (self.model.assemble(mu) @ B)
        return np.linalg.solve(R, self.F_rb[:N])   # step 7: full N x N system, cost O(N^3)

    def reconstruct(self, U_rb):
        """Step 8 (optional): RB solution on the FE mesh, U_h ~ B U_rb. Cost O(NN N)."""
        return self.B[:, :len(U_rb)] @ U_rb


# =================================================================================================
#  validation tools
# =================================================================================================
def xnorm(V, X):
    """X-norm (energy norm) of a vector, or of each column of a matrix."""
    V = np.asarray(V)
    if V.ndim == 1:
        return np.sqrt(V @ (X @ V))
    return np.sqrt(np.einsum('ij,ij->j', V, X @ V))


def project(U, B, X):
    """X-orthogonal projection onto span(B) (B X-orthonormal): Pi U = B B^T X U  (book, Ch. 2)."""
    # ---- HOLE H6 (one line to complete): the X-orthogonal projection of U (a vector, or each
    #      column of a matrix) onto span(B), B being X-orthonormal
    return B @ (B.T @ (X @ U))


def relative_errors(rom, P, U_h, N):
    """Relative errors in the X-norm, for the parameters P (rows) whose HR solutions are the
    columns of U_h: RB solution  ||u_h - u_rb||_X / ||u_h||_X  and best approximation in V_rb
    (projection)  ||u_h - Pi u_h||_X / ||u_h||_X."""
    X, B = rom.model.X, rom.B[:, :N]
    U_rb = B @ np.column_stack([rom.solve(mu, N) for mu in P])
    nrm = xnorm(U_h, X)
    return xnorm(U_h - U_rb, X) / nrm, xnorm(U_h - project(U_h, B, X), X) / nrm


class Timer:
    """with Timer() as t: ...   then t.elapsed is the CPU (wall-clock) time in seconds."""

    def __enter__(self):
        self.t0 = time.perf_counter()
        return self

    def __exit__(self, *args):
        self.elapsed = time.perf_counter() - self.t0


def time_per_call(f, args, repeat=1):
    """Mean wall-clock time of f(a) over the arguments a in args (repeated `repeat` times)."""
    t0 = time.perf_counter()
    for _ in range(repeat):
        for a in args:
            f(a)
    return (time.perf_counter() - t0) / (repeat * len(args))
```
