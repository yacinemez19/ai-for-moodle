# TP1 — POD-Galerkin reduction of the running example (opinion dynamics)

Programming practical, J. Monnier, 2026–2027. Chapters 1–2 of the book (Algorithm 2.1). Individual work, not graded. A synthesis sheet is handed in during the session. Fichier condensé : énoncé + code + résultats de référence du notebook + éléments de réponse.

## 1. Setup

**Model (book §1.1.3).** u(μ;x) is the mean polarization time, x ∈ Ω=(0,1)², Ω₁={x₁<½}, Ω₂={x₁>½}:
−div(κ(μ)∇u) + b·∇u = 1 in Ω, u=0 on ∂Ω, with κ=μ₁ on Ω₁, κ=μ₂ on Ω₂, b=(1,1) (the opinions drift with velocity −b), μ ∈ P=[0.05,1]².
- Affine decomposition (Ex. 1.4): A^μ = μ₁A₁ + μ₂A₂ + A₃, so Q_a=3 and θ(μ)=(μ₁,μ₂,1). F^μ=F, Q_l=1.
- Reduced system: R^μ U_rb = f^μ, with R^μ = Σ_q θ_q(μ) B_rbᵀA_qB_rb, f^μ = B_rbᵀF, and U_h ≈ B_rb U_rb.
- Quasi-optimality (Prop. 1.2): ‖u_h−u_rb‖_V ≤ (γ(μ)/α(μ)) inf_{v∈V_rb} ‖u_h−v‖_V.
- POD (Th. 2.3, Alg. 2.1): C = SᵀN_hS ∈ M_M, C r_m = λ_m r_m, ξ_m = λ_m^{-1/2} S r_m. Here N_h = X, the matrix of the energy inner product of H¹₀: (u,v)_X = ∫_Ω ∇u·∇v. The projection error of the snapshots is Σ_{m>N_rb} λ_m.
- Energy criterion (2.3.1): N_rb is the smallest N with Σ_{m≤N} λ_m / Σ λ_m ≥ 1−ε_lost.
- Péclet: Pe = |b|L/κ (layers of width ~κ/|b|), Pe_h = |b|h/(2κ), and P1 Galerkin has no oscillations if Pe_h ≤ 1. Here |b|=√2, κ≥0.05, h=1/100, so Pe ≤ 28 and Pe_h ≤ 0.14: no stabilization is needed.

**Discretization (`fem2d.py`).** P1-Lagrange FE on a structured triangulation of (0,1)²: n×n squares, each cut into 2 triangles, with n=100 and h=1/100. The unknowns are the values at the interior nodes (homogeneous Dirichlet u=0), so NN=(n−1)²=9801. All matrices are scipy.sparse CSR of size NN×NN:
- `stiffness(mesh, region, coef)`: K_ij = ∫ coef ∇φ_j·∇φ_i, optionally restricted to a sub-region;
- `advection(mesh, b)`: B_ij = ∫ (b·∇φ_j) φ_i, with b a constant vector;
- `mass(mesh)`: M_ij = ∫ φ_j φ_i, not used in TP1;
- `load(mesh, f)`: F_i = ∫ f φ_i, with f constant.

A₁ and A₂ have 34 056 nnz each, A₃ has 67 817 and X has 52 281. A dense NN×NN matrix would take 768 MB.

**Experiment parameters (notebook).**
- A3–A7: P_train is a 10×10 log-uniform grid of P (M=100, `K_GRID=10`). P_test has 50 random log-uniform parameters (`sample_random`, seed 0). POD with N_max=30. A5 uses μ=P_test[0]=(0.337, 0.528) and N_RB=10. A7 uses N_LIST=(5,10,20), timing the HR solve on P_test[:20].
- B0: reference on a 30×30 log grid of P (900 HR solves). `error_map(P_train, N=10)` builds a POD-Galerkin model from P_train and plots the RB error on this grid.
- B1a: BOX=[[0.25,1],[0.25,1]], a 10×10 grid in the box. B1b: M_SIDE=4 (M=16) and N_B1=10; the random sample uses seed 1.
- B1c, default P_MY (16 points): (0.05,0.05), (0.05,1), (1,0.05), (1,1), (0.1,0.1), (0.1,0.5), (0.5,0.1), (0.5,0.5), (0.2,0.2), (0.07,0.2), (0.2,0.07), (0.3,1), (1,0.3), (0.07,0.07), (0.15,0.4), (0.4,0.15).
- B2a, non-affine: P_na is a 10×10 grid (μ₁ log-uniform, μ₂ uniform). P_na_test has 20 random parameters (seed 3). N_NA=10. B2b uses meshes N_MESH=(50,100,150), a 5×5 grid of snapshots for each mesh, and N_rb=10.

**Code `pod_galerkin.py` ↔ Algorithm 2.1 ↔ notebook cells**

| step | code | cell |
|---|---|---|
| HR model: A_q, F, θ_q, HR solve | `class OpinionModel` (`Aq=[K1,K2,advection]`, `X=K1+K2`, `F=load(1)`, `theta`, `assemble`, `solve`=spsolve) | A1–A2 |
| offline 1–2: sample, snapshots S (NN×M) | `sample_grid(model,k,box,log)` (log-uniform by default), `sample_random`, `compute_snapshots` | A3 |
| offline 3–4: POD, N_rb | `pod(S,X,N_max=30)` → `lam`, `B_all` (eigh, decreasing order, keeps λ>1e-13 λ₁); `n_rb_energy(lam,eps)` | A4 |
| offline 5: BᵀA_qB, BᵀF | `ReducedModel(model,B_all)` → `Aq_rb`, `F_rb` (nested bases: leading N×N blocks) | A5 |
| online 6–7 | `ReducedModel.solve(mu,N)`: assembles R from θ and the `Aq_rb[:N,:N]` blocks, then `np.linalg.solve` | A5 |
| online 8 | `reconstruct(U_rb)` = B U_rb | A5 |
| validation | `xnorm`, `project` (Π U = B Bᵀ X U), `relative_errors` (RB error and projection error, X-norm), `Timer`, `time_per_call` | A6–A7 |

Variant `'nonaffine'` (Part B2): κ(μ;x) = μ₁ e^{μ₂x₁}, μ ∈ [0.1,1]×[−1,1]. Here `Aq=None`, and `solve` does `R = Bᵀ(model.assemble(mu) @ B)`.

## 2. Holes H1–H6 (one line each) and checks

| hole | line | check printed by the notebook |
|---|---|---|
| H1 `theta` | `np.array([mu[0], mu[1], 1.0])` | max u_h(0.1,0.5) = 0.2850 |
| H2 `pod` | `C = S.T @ (X @ S)` | N_rb = 4, 10, 18, 27 |
| H3 `pod` | `B_all = S @ R[:, :N_max] / np.sqrt(lam[:N_max])` | ‖BᵀXB−I‖_max = 3.2e-8 (< 1e-6) |
| H4 `__init__` | `[B_all.T @ (A @ B_all) for A in model.Aq]` | rel. error 1.40e-2 (μ=P_test[0], N=10) |
| H5 `solve` | `sum(t * A[:N,:N] for t, A in zip(theta(mu), Aq_rb))` | same |
| H6 `project` | `B @ (B.T @ (X @ U))` | N=10: RB max 3.89e-2, proj max 3.88e-2, ratio 1.46 |

## 3. Reference results (notebook run; the times depend on the machine)

- One HR solve takes ≈ 0.02–0.04 s. S is 9801×100 (7.8 MB), built in 4.2 s (0.042 s/snapshot). P_test has 50 random log-uniform parameters (seed 0).
- POD: 0.04 s. The first eigenvalues carry 85.6 %, 10.6 %, 1.9 %, 1.3 % and 0.4 % of the energy. N_rb = 4/10/18/27 for ε_lost = 1e-2/1e-4/1e-6/1e-8.
- Offline step 5: 0.006 s. Stored: 3 matrices 30×30 + F_rb(30), 21.8 kB.
- A5, μ=(0.337,0.528), N=10: U_rb = (0.3433, 0.2122, 0.0779, −0.0508, 0.0819, …), while BᵀXu_h = (0.3432, 0.2120, 0.0784, −0.0506, 0.0820, …).
- A6, relative errors in the X-norm over the 50 test parameters (full notebook table):

| N_rb | RB mean | RB max | proj. max | max ratio RB/proj |
|---|---|---|---|---|
| 1 | 5.14e-1 | 8.77e-1 | 8.24e-1 | 1.37 |
| 2 | 2.69e-1 | 5.18e-1 | 4.02e-1 | 1.30 |
| 3 | 2.00e-1 | 3.63e-1 | 3.37e-1 | 1.58 |
| 4 | 1.32e-1 | 2.84e-1 | 2.71e-1 | 1.66 |
| 5 | 6.73e-2 | 1.69e-1 | 1.35e-1 | 1.46 |
| 6 | 5.10e-2 | 1.18e-1 | 1.18e-1 | 1.26 |
| 7 | 3.85e-2 | 1.01e-1 | 8.70e-2 | 1.30 |
| 8 | 2.70e-2 | 7.19e-2 | 7.16e-2 | 1.57 |
| 9 | 1.72e-2 | 3.89e-2 | 3.88e-2 | 1.46 |
| 10 | 1.44e-2 | 3.89e-2 | 3.88e-2 | 1.46 |
| 11 | 9.82e-3 | 3.12e-2 | 3.11e-2 | 1.25 |
| 12 | 7.18e-3 | 2.06e-2 | 2.06e-2 | 1.23 |
| 13 | 5.14e-3 | 1.49e-2 | 1.49e-2 | 1.26 |
| 14 | 3.54e-3 | 9.48e-3 | 9.46e-3 | 1.26 |
| 15 | 3.01e-3 | 9.38e-3 | 9.36e-3 | 1.28 |
| 16 | 2.17e-3 | 7.22e-3 | 7.20e-3 | 1.22 |
| 17 | 1.78e-3 | 6.70e-3 | 6.68e-3 | 1.25 |
| 18 | 1.36e-3 | 4.08e-3 | 4.07e-3 | 1.26 |
| 19 | 9.85e-4 | 2.68e-3 | 2.67e-3 | 1.32 |
| 20 | 7.80e-4 | 1.94e-3 | 1.94e-3 | 1.35 |

  The ratio RB/proj stays ≤ 1.66 for every N. The max error has plateaus at N = 9→10 and 14→15 (pairs of close eigenvalues).
- A7: offline total 4.3 s (snapshots 4.2 s, POD 0.04 s, operators 0.01 s). It is paid off after ≈117 queries.

| N_rb | online time | speed-up | max test error |
|---|---|---|---|
| 5 | 9.6e-6 s | ≈3800 | 1.7e-1 |
| 10 | 1.4e-5 s | ≈2700 | 3.9e-2 |
| 20 | 2.3e-5 s | ≈1600 | 1.9e-3 |

- B0: 900 HR solves on a 30×30 log grid take 27 s. The error maps use N_rb = 10.
- B1a: max error over P is 4.0e-2 with snapshots on all of P, and 2.75e-1 with a 10×10 grid in the box [0.25,1]².
- B1b (M=16, N_rb=10): log-uniform grid 3.5e-2 < uniform grid 8.3e-2 < random 1.0e-1. The default P_MY gives 6.2e-2.
- B2: N_rb = 6 and 11 for ε = 1e-4 and 1e-6. Max test error 5.0e-3 at N=10. Speed-up 3.4 (affine case: ≈2200). Online time 2.7e-3 / 5.5e-3 / 2.6e-2 s for NN = 2401 / 9801 / 22201; the speed-up stays between 3 and 5.

## 4. Questions and key answer elements

**A1.** (b) K1=∫_{Ω₁}∇u·∇v gives a₁, K2 gives a₂, `advection` = ∫(b·∇u)v gives a₃, and F=∫_Ω v gives l. NN = 99² because the boundary nodes are eliminated (u=0). (c) X = K1+K2 is the matrix of (u,v)_X = ∫∇u·∇v on V_h ⊂ H¹₀(Ω). It is a norm on H¹₀ by the Poincaré inequality (equivalent to ‖·‖_{H¹(Ω)} on H¹₀). It is the energy norm: it is the symmetric part of A(μ) for μ=(1,1), since advection is skew-symmetric. It is also the norm in which α(μ)=min(μ₁,μ₂).

**A2.** (a) The maximum is in the upper-right part (≈(0.8,0.8) for μ=(0.05,0.05)). The drift −b goes towards the lower-left, so the upper-right is upstream and has the longest path to the boundary, with layers on the top and right edges. (b) max u: (0.05,1) → 0.340 in Ω₁; (1,0.05) → 0.381 in Ω₂; (0.05,0.05) → 0.634; (1,1) → 0.073 (almost centred). Polarization takes longer in the least volatile community. Pe = √2/κ: 28 for κ=0.05 (advection dominates), 1.4 for κ=1 (diffusion dominates).

**A3.** (a) See §3: M=100 snapshots cost M HR solves. (b) u behaves roughly like 1/μ and Pe = √2/μ, so the solution changes a lot between 0.05 and 0.1 and little between 0.5 and 1. A log grid puts the same number of points per decade.

**A4.** (b) The matrix diagonalized is C = SᵀXS, M×M = 100×100, SPSD. SSᵀX is NN×NN: dense, 768 MB, O(NN³). It has the same nonzero eigenvalues, and its eigenvectors are ξ = λ^{-1/2} S r (method of snapshots, efficient when M ≪ NN). (c) The decay is roughly exponential: about 7–9 more modes per factor 100 on ε. ε_lost = 1e-4 gives Σ‖u_m−Πu_m‖²_X / Σ‖u_m‖²_X ≤ 1e-4, i.e. a relative error ≤ 1 % in quadratic mean over the snapshots. It is guaranteed neither for each snapshot nor for a μ outside the sample. (d) ξ₁ is positive, the "mean solution" with its maximum at the upper-right. ξ₂ is a left/right correction (μ₁ vs μ₂). ξ₃ and ξ₄ are localized at the interface x₁=½ and in the boundary layers (top and right edges).

**A5.** (b) The stored objects are BᵀA_qB (Q_a matrices N_max×N_max) and BᵀF. The online steps are θ(μ) in O(Q_a), the assembly of R in O(Q_a N²) and a dense solve in O(N³): nothing depends on NN. Only reconstruction costs O(NN·N). (c) U_rb ≠ BᵀXu_h. BᵀXu_h is the X-orthogonal projection (best approximation). U_rb is the Galerkin projection, orthogonal for a(μ;·,·), which is non-symmetric. They coincide only if a = (·,·)_X. Céa gives quasi-optimality only (Fig. 1.1).

**A6.** (b) The test parameters are independent of the snapshots so that the error measures generalization; on training parameters it only measures the POD truncation. (c) The error decays roughly exponentially. The RB curve sticks to the projection curve and follows √(Σ_{k>N}λ_k/Σλ_k). (d) The column "max of the ratio RB/proj" (≤1.66) measures the ratio of both sides of the estimate. For μ=(0.05,1): α=0.05 and γ ≤ 1+√2/(π√2) = 1+1/π ≈ 1.32, so γ/α ≈ 26. The bound is valid but pessimistic by a factor ≈16, because it uses the worst coercivity constant.

**A7.** (b) The snapshots dominate the offline cost. Break-even ≈ offline/(t_HR − t_RB) ≈ M + a few queries.

**B1.1.** Inside the box the error is small (≈1e-4). Outside it is large, especially for small μ. The POD is optimal for the training set: it minimizes the mean quadratic projection error over the snapshots, not over P, and it does not extrapolate.
**B1.2.** The uniform grid puts 3/4 of its points at μ ≥ 0.37, where the solutions look alike. The random sample leaves holes at the corners and edges. The log grid covers the corners and edges with a density matched to 1/μ. 16 log points ≈ 100 points at N_rb=10, because the error is limited by N_rb, not by M: the offline cost can be divided by about 6.
**B1.3.** Cover the corners and edges, use a log scale and put more points at small μ (large Pe). No attempt beat the 4×4 log grid (3.5e-2). The worst samples are grids clustered near 0.05 that drop μ=1. A systematic approach is a greedy algorithm (add the μ of maximal error or error estimate).
**B2.1.** `solve` calls `model.assemble(mu)`, which is HR code in O(NN). Then A(μ)B costs O(nnz·N) and Bᵀ(AB) costs O(NN·N²). Only the final N×N solve is independent of NN.
**B2.2.** The approximation stays good; the efficiency is lost (the offline/online splitting is broken). The fix is an approximate affine decomposition with a number of terms independent of NN: EIM/DEIM, κ(μ;x) ≈ Σ θ_q(μ) κ_q(x), then precompute BᵀA_qB.
**B3.1.** The black box allows steps 1–2 (calls to the black box), 3–4 (S plus X, which depends only on the mesh) and 8. It does not allow step 5 (it needs A_q and F) or steps 6–7. Instead, compute U_rb(μ_m) = BᵀXU_h(μ_m), then regress μ ↦ U_rb(μ) (RBF, Gaussian process, neural network). Online: evaluate the regressor, then compute B U_rb. This is POD-NN, the topic of TP2.

## 5. Synthesis sheet

| step | operations | cost | used from the HR code |
|---|---|---|---|
| offline 1–2 | sample P, M HR solves → S | M × sparse solve in NN (dominant) | the HR solver |
| offline 3–4 | C=SᵀXS, M×M eigenproblem, modes, N_rb | O(NN·M²)+O(M³) | X (mesh) |
| offline 5 | BᵀA_qB, BᵀF | O(Q_a·NN·N_rb²) | the matrices A_q, F and the affine decomposition |
| online 6–7 | θ_q(μ), R(μ), N_rb×N_rb solve | O(Q_a N_rb²)+O(N_rb³), independent of NN | nothing (θ_q only) |
| online 8 | B U_rb | O(NN·N_rb) | the mesh |

POD-Galerkin is **intrusive** because the Galerkin projection needs the internal operators of the HR code (A_q, F, affine decomposition), not only its solutions.
