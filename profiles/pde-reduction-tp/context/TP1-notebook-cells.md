# TP1 — notebook `TP1_POD_Galerkin.ipynb` (cells only, outputs omitted: see TP1-POD-Galerkin.md §3)


# TP1 — POD-Galerkin reduction of the running example (opinion dynamics)
*PDE Model Reductions — INSA Toulouse / ENSEEIHT*

**How to use this notebook.** The questions are in `TP1-instructions.pdf`; this notebook runs the
experiments: run the cells in order (`Shift+Enter`), read the outputs, and change only the lines
marked `# <-- you may change` (then run the cell again).

* `pod_galerkin.py`: the POD-Galerkin method (Algorithm 2.1 of the book), **read it during Part A**.
  Six one-line holes (H1 to H6): when a question asks for it, open the file in an editor, replace the
  call `_hole(...)` by your line, save, and run the cell again (the expected values are printed).
* `fem2d.py` ($P^1$ finite elements) and `tp1_plots.py` (plots): no need to read them.

Model (book, Section 1.1.3): $-\mathrm{div}(\kappa(\mu)\nabla u)+\mathbf b\cdot\nabla u=1$ in
$\Omega=(0,1)^2$, $u=0$ on $\partial\Omega$, $\kappa=\mu_1$ in $\Omega_1=\{x_1<1/2\}$, $\kappa=\mu_2$ in
$\Omega_2=\{x_1>1/2\}$, $\mathbf b=(1,1)$, $\mu=(\mu_1,\mu_2)\in[0.05,1]^2$:
$u(\mu;x)$ is the mean polarization time of a user of initial opinion $x$.

```python
%matplotlib inline
%config InlineBackend.figure_format = 'retina'
%load_ext autoreload
%autoreload 2
# autoreload: your changes in pod_galerkin.py are taken into account when a cell is run again
import numpy as np
import matplotlib.pyplot as plt
import pod_galerkin as pg      # the method: read it!
import tp1_plots as tp         # the plots
```

---
## Part A — the POD-Galerkin method, step by step
### A1. The HR model (high-resolution FE model)
**Hole H1** (method `OpinionModel.theta`): complete it, then run the cell.

```python
model = pg.OpinionModel(n=100)          # running example of the book: P1 FE, 100 x 100 cells
print('number of FE unknowns NN =', model.NN)
for q, A in enumerate(model.Aq, start=1):
    print('A_%d: %d x %d sparse matrix, %d non-zero entries' % (q, A.shape[0], A.shape[1], A.nnz))
print('F: vector of size %d;   X (inner product matrix): %d non-zero entries' % (len(model.F), model.X.nnz))
print('a full (dense) NN x NN matrix would need %.0f MB of memory' % (model.NN ** 2 * 8 / 1e6))

mu = (0.1, 0.5)                         # <-- you may change
print('theta(mu) =', model.theta(mu), ' for mu =', mu)
print('check of H1: max of u_h for mu = (0.1, 0.5): %.4f   (expected: 0.2850)' % model.solve((0.1, 0.5)).max())
```

### A2. HR solutions: the mean polarization time

```python
mus = [(0.05, 1.0), (1.0, 0.05), (0.05, 0.05), (1.0, 1.0)]     # <-- you may change
with pg.Timer() as t:
    U = model.solve(mus[0])
print('one HR solve (NN = %d): %.3f s' % (model.NN, t.elapsed))
Us = [model.solve(mu) for mu in mus]
tp.fields(model.mesh, Us, [r'$\mu=(%.2g,\,%.2g)$, max %.3f' % (mu[0], mu[1], U.max()) for mu, U in zip(mus, Us)]);
```

### A3. Offline phase, steps 1–2: parameter sample and snapshots

```python
K_GRID = 10                                  # <-- you may change: K_GRID x K_GRID grid, M = K_GRID^2
P_train = pg.sample_grid(model, K_GRID)     # step 1: log-uniform grid of P = [0.05, 1]^2
P_test = pg.sample_random(model, 50, seed=0)   # 50 random test parameters (validation only)
tp.sample(P_train, model, others=[(P_test, 'test', 'x')]);

with pg.Timer() as t_snap:
    S = pg.compute_snapshots(model, P_train)     # step 2: M HR solves
print('snapshot matrix S: %d x %d, %.1f MB, computed in %.1f s (%.3f s per snapshot)'
      % (S.shape[0], S.shape[1], S.nbytes / 1e6, t_snap.elapsed, t_snap.elapsed / S.shape[1]))
U_test = pg.compute_snapshots(model, P_test)     # HR solutions of the test set (validation only)
```

### A4. Offline phase, steps 3–4: POD in the energy inner product
**Holes H2 and H3** (function `pod`): complete them, then run the cell.

```python
with pg.Timer() as t_pod:
    lam, B_all = pg.pod(S, model.X, N_max=30)   # steps 3-4: the 30 first POD modes are kept
print('POD: %.2f s;  correlation matrix C = S^T X S of size %d x %d' % (t_pod.elapsed, S.shape[1], S.shape[1]))
for eps in (1e-2, 1e-4, 1e-6, 1e-8):
    print('eps_lost = %.0e  ->  N_rb = %2d    (sqrt(eps_lost) = %.0e)' % (eps, pg.n_rb_energy(lam, eps), np.sqrt(eps)))
G = B_all.T @ (model.X @ B_all)
print('X-orthonormality of the modes: max |B^T X B - I| = %.1e' % np.abs(G - np.eye(len(G))).max())
print('check of H2, H3: expected N_rb = 4, 10, 18, 27 and an orthonormality defect smaller than 1e-6')
tp.eigenvalues(lam);

N_SHOW = 4                                  # <-- you may change: number of modes plotted
tp.fields(model.mesh, [B_all[:, k] for k in range(N_SHOW)],
          [r'mode $\xi_{%d}$' % (k + 1) for k in range(N_SHOW)], cmap='RdBu_r', sym=True);
```

### A5. Offline step 5, then the online phase (steps 6–8)
**Holes H4 and H5** (class `ReducedModel`): complete them, then run the cell.

```python
with pg.Timer() as t_off:
    rom = pg.ReducedModel(model, B_all)          # step 5: reduced operators B^T A_q B, B^T F
print('offline step 5: %.3f s' % t_off.elapsed)
print('stored for the online phase:', [A.shape for A in rom.Aq_rb], 'and F_rb', rom.F_rb.shape,
      '-> %.1f kB' % ((sum(A.nbytes for A in rom.Aq_rb) + rom.F_rb.nbytes) / 1e3))

N_RB = 10                                   # <-- you may change (1 <= N_RB <= 30)
mu = P_test[0]                              # <-- you may change, e.g. mu = (0.07, 0.6)
with pg.Timer() as t_on:
    U_rb = rom.solve(mu, N_RB)                   # steps 6-7: system of size N_RB
print('online solve for mu = (%.3g, %.3g): %.1e s' % (mu[0], mu[1], t_on.elapsed))
u_rb = rom.reconstruct(U_rb)                     # step 8 (optional): back to the FE mesh
u_h = model.solve(mu)                            # HR solution, for comparison only
print('U_rb          =', np.round(U_rb, 4))
print('B^T X u_h     =', np.round(B_all[:, :N_RB].T @ (model.X @ u_h), 4), ' (coordinates of the projection)')
print('relative error ||u_h - u_rb||_X / ||u_h||_X = %.2e' % (pg.xnorm(u_h - u_rb, model.X) / pg.xnorm(u_h, model.X)))
print('check of H4, H5: expected 1.40e-02 for mu = P_test[0] and N_RB = 10')
tp.fields(model.mesh, [u_h, u_rb, u_h - u_rb], ['HR solution', 'RB solution, N_rb = %d' % N_RB, 'difference'],
          cmap=['viridis', 'viridis', 'RdBu_r'], sym=[False, False, True]);
```

### A6. Validation: errors versus $N_{rb}$ (50 test parameters)
**Hole H6** (function `project`): complete it, then run the cell.

```python
Ns = np.arange(1, 21)
res = [pg.relative_errors(rom, P_test, U_test, N) for N in Ns]
err_rb, err_proj = np.array([r[0] for r in res]), np.array([r[1] for r in res])
tp.errors(Ns, err_rb, err_proj);
print(' N_rb |  RB mean    RB max  | proj. max | max of the ratio RB / proj.')
for N, e, p in zip(Ns, err_rb, err_proj):
    print('%5d | %.2e  %.2e | %.2e  | %.2f' % (N, e.mean(), e.max(), p.max(), (e / p).max()))
print('check of H6: expected for N_rb = 10: RB max 3.89e-02, projection max 3.88e-02, ratio 1.46')
```

### A7. Costs: online speed-up, break-even number of queries

```python
N_LIST = (5, 10, 20)                        # <-- you may change
t_hr = pg.time_per_call(model.solve, P_test[:20])
offline = t_snap.elapsed + t_pod.elapsed + t_off.elapsed
print('one HR solve: %.2e s' % t_hr)
print('offline phase: %.1f s (snapshots %.1f s, POD %.2f s, reduced operators %.2f s)'
      % (offline, t_snap.elapsed, t_pod.elapsed, t_off.elapsed))
for N in N_LIST:
    t_rb = pg.time_per_call(lambda mu: rom.solve(mu, N), P_test, repeat=20)
    e = pg.relative_errors(rom, P_test, U_test, N)[0].max()
    print('N_rb = %2d: online solve %.1e s, speed-up %5.0f, max test error %.1e, offline cost paid off after %d queries'
          % (N, t_rb, t_hr / t_rb, e, np.ceil(offline / (t_hr - t_rb))))
```

### A8. Synthesis sheet
No code: fill the synthesis sheet (last page of the instructions) and hand it in to the teacher.

---
## Part B — reflection and exploration
Run first the cell **B0** (needed by B1, about 30 s).

### B0. HR solutions on a fine 30 x 30 grid of the parameter space (reference for B1)

```python
g_fine = np.geomspace(0.05, 1.0, 30)
P_fine = pg.sample_grid(model, 30)                   # 900 parameters covering P
with pg.Timer() as t:
    U_fine = pg.compute_snapshots(model, P_fine)
print('900 HR solves: %.0f s' % t.elapsed)

def error_map(P_train, N=10, title='', ax=None):
    # POD-Galerkin model built from the snapshots at P_train (N modes), RB errors on the fine grid
    lam_, B_ = pg.pod(pg.compute_snapshots(model, P_train), model.X, N_max=N)
    err = pg.relative_errors(pg.ReducedModel(model, B_), P_fine, U_fine, B_.shape[1])[0]
    tp.param_map(g_fine, g_fine, err, P_train, title, ax=ax)
    return err.max()
```

### B1. Where should the snapshots be taken?
**(a)** Snapshots in a sub-region of $\mathcal P$ only.

```python
BOX = [[0.25, 1.0], [0.25, 1.0]]            # <-- you may change: the box where the snapshots are taken
fig, ax = plt.subplots(1, 2, figsize=(10, 4))
e1 = error_map(pg.sample_grid(model, 10), 10, '10 x 10 grid of P', ax[0])
e2 = error_map(pg.sample_grid(model, 10, box=BOX), 10, '10 x 10 grid of the box', ax[1])
print('max error over P: snapshots on P %.2e, snapshots in the box %.2e' % (e1, e2))
fig.tight_layout()
```

**(b)** A small budget: $M=16$ snapshots, three classical samples.

```python
M_SIDE = 4                                  # <-- you may change: M = M_SIDE^2 snapshots
N_B1 = 10                                   # <-- you may change: dimension of the RB space (N_B1 <= M)
samples = {'log-uniform grid': pg.sample_grid(model, M_SIDE),
           'uniform grid': pg.sample_grid(model, M_SIDE, log=False),
           'random (log-uniform)': pg.sample_random(model, M_SIDE ** 2, seed=1)}
fig, ax = plt.subplots(1, 3, figsize=(15, 4))
for a, (name, Ps) in zip(ax, samples.items()):
    print('%-22s M = %d: max error over P %.2e' % (name, len(Ps), error_map(Ps, N_B1, '%s, M = %d' % (name, len(Ps)), a)))
fig.tight_layout()
```

**(c)** Your own sample of 16 parameters (edit the list).

```python
P_MY = np.array([[0.05, 0.05], [0.05, 1.0], [1.0, 0.05], [1.0, 1.0],      # <-- you may change: your sample
                 [0.1, 0.1], [0.1, 0.5], [0.5, 0.1], [0.5, 0.5],
                 [0.2, 0.2], [0.07, 0.2], [0.2, 0.07], [0.3, 1.0],
                 [1.0, 0.3], [0.07, 0.07], [0.15, 0.4], [0.4, 0.15]])
print('max error over P, my sample: %.2e' % error_map(P_MY, N_B1, 'my sample, M = %d' % len(P_MY)))
```

### B2. A non-affine variant: what happens to the online cost?
Variant `'nonaffine'`: $\kappa(\mu;x)=\mu_1e^{\mu_2x_1}$ (the volatility varies continuously with the
opinion on topic 1), $\mathbf b=(1,1)$, $\mu\in[0.1,1]\times[-1,1]$.

```python
model_na = pg.OpinionModel(n=100, variant='nonaffine')
P_na, P_na_test = pg.sample_grid(model_na, 10), pg.sample_random(model_na, 20, seed=3)
S_na = pg.compute_snapshots(model_na, P_na)
U_na_test = pg.compute_snapshots(model_na, P_na_test)
lam_na, B_na = pg.pod(S_na, model_na.X)
rom_na = pg.ReducedModel(model_na, B_na)
print('N_rb for eps_lost = 1e-4, 1e-6: %d, %d' % (pg.n_rb_energy(lam_na, 1e-4), pg.n_rb_energy(lam_na, 1e-6)))

N_NA = 10                                   # <-- you may change
e_na = pg.relative_errors(rom_na, P_na_test, U_na_test, N_NA)[0]
t_hr_na = pg.time_per_call(model_na.solve, P_na_test[:10])
t_rb_na = pg.time_per_call(lambda mu: rom_na.solve(mu, N_NA), P_na_test)
t_rb_af = pg.time_per_call(lambda mu: rom.solve(mu, N_NA), P_test, repeat=20)  # affine model of Part A
print('N_rb = %d: max test error %.1e' % (N_NA, e_na.max()))
print('non-affine: HR solve %.2e s, online RB solve %.2e s, speed-up %.1f' % (t_hr_na, t_rb_na, t_hr_na / t_rb_na))
print('affine (Part A): HR solve %.2e s, online RB solve %.2e s, speed-up %.0f' % (t_hr, t_rb_af, t_hr / t_rb_af))
```

```python
# online cost of the non-affine reduced model versus the size NN of the FE model
# (25 snapshots on a 5 x 5 grid for each mesh, N_rb = 10)
N_MESH = (50, 100, 150)                     # <-- you may change: number of cells per direction
for n in N_MESH:
    m_ = pg.OpinionModel(n=n, variant='nonaffine')
    lam_, B_ = pg.pod(pg.compute_snapshots(m_, pg.sample_grid(m_, 5)), m_.X, N_max=10)
    rom_ = pg.ReducedModel(m_, B_)
    t_hr_ = pg.time_per_call(m_.solve, P_na_test[:5])
    t_rb_ = pg.time_per_call(lambda mu: rom_.solve(mu, B_.shape[1]), P_na_test[:10])
    print('n = %3d, NN = %6d: HR solve %.2e s, online RB solve %.2e s, speed-up %.1f' % (n, m_.NN, t_hr_, t_rb_, t_hr_ / t_rb_))
```

### B3. Towards TP2: non-intrusive methods
No code: see the instructions.
