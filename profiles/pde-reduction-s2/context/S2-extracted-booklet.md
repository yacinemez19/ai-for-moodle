<!-- page 1 -->

# PDE Model Reductions

**Reduced bases (POD), hybrid POD–Neural Networks and Auto-Encoders**

*Extracted booklet — Session S2: The Proper Orthogonal Decomposition (POD)*
*Pages 13–20 of the book: Chapter 2*

## How to read this booklet

Read these pages before session S2, about one hour, with the guiding questions of the reading guide (`S2-reading-guide.pdf`) in mind. The session opens with a short quiz (10 minutes) on the *indispensable* parts. The page numbers are those of the full book (`Book-Reduction.pdf`); the contents on the next page are clickable.

- **Indispensable:** to be read carefully (the quiz is about these parts)
- **Optional:** context, examples; read if you have time
- **To go further:** for the curious, not required
- `Aa` **light grey:** not part of this reading (exercises: done in class)

Jérôme Monnier
Department of Applied Mathematics, INSA Toulouse
ModIA program, INSA Toulouse & Toulouse INP – ENSEEIHT, 2026–2027

<!-- page 2 -->

## Contents of the book

Session S2: entries in colour are in this booklet (click to go to the page); entries in light grey are not part of this reading.

- Notations and key equations . . . iii *(light grey)*
- Introduction . . . 1 *(light grey)*
- 1 Reduced basis methods: principles . . . 5 *(light grey)*
  - 1.1 The parametrized finite element model . . . 5
    - 1.1.1 The continuous problem . . . 5
    - 1.1.2 The high-resolution (HR) model . . . 6
    - 1.1.3 The running example: opinion dynamics . . . 6
  - 1.2 The reduced basis approximation . . . 7
  - 1.3 Error of the reduced solution . . . 8
  - 1.4 Offline–online decomposition . . . 8
  - 1.5 How small can a reduced space be? . . . 9
  - 1.6 Exercises . . . 10
- **2 The Proper Orthogonal Decomposition (POD) . . . 13** *(in colour)*
  - **2.1 Recalls: SVD and best low-rank approximation . . . 13**
  - **2.2 POD of a snapshot set . . . 14**
  - **2.3 Choosing the dimension $N_{rb}$ . . . 15**
  - **2.4 The POD-Galerkin algorithm . . . 15**
  - **2.5 Application: opinion dynamics on a social network . . . 16**
  - **2.6 Discussion . . . 17**
  - 2.7 Exercises . . . 20 *(light grey)*
- 3 Non-intrusive and non-linear reductions . . . 21 *(light grey)*
  - 3.1 Limits of the POD-Galerkin method . . . 21
  - 3.2 The POD–NN method . . . 22
  - 3.3 Applications . . . 24
    - 3.3.1 The running example: POD–NN versus POD-Galerkin . . . 24
    - 3.3.2 Crowd dynamics: a crowd leaving a region . . . 25
  - 3.4 Model reduction with auto-encoders . . . 25
    - 3.4.1 Auto-encoders . . . 25
    - 3.4.2 Linear auto-encoders and the POD . . . 26
    - 3.4.3 Reduction with auto-encoders . . . 26
  - 3.5 To go further: physics-aware hybrids . . . 27
  - 3.6 Synthesis . . . 28
  - 3.7 Exercises . . . 29
- Bibliography . . . 31 *(light grey)*
- Historical references . . . 33 *(light grey)*

<!-- page 3 -->

# 2 The Proper Orthogonal Decomposition (POD)

**[Indispensable]**

### Objectives

- Recall the SVD and the best low-rank approximation of a matrix (Schmidt–Eckart–Young).
- Build a POD basis from a set of snapshots, in the Euclidean, $L^2$ or energy inner product.
- Choose the dimension $N_{rb}$ and implement the complete POD-Galerkin algorithm.

### Key points

- Method of snapshots: eigenpairs of the small $M \times M$ matrix $\mathbf{C} = \mathbf{S}^T N_h \mathbf{S}$, then $\xi_m = \lambda_m^{-1/2} \mathbf{S} r_m$.
- The POD space is optimal for the snapshots, in the least-squares sense; moreover, the projection error of the snapshots equals the sum of the discarded eigenvalues, $\sum_{m > N_{rb}} \lambda_m$.
- The decay of the eigenvalues tells how many modes are needed; the energy criterion $1 - \varepsilon_{lost}$ gives a relative error $\approx \sqrt{\varepsilon_{lost}}$.

**[Optional]**

### A brief history

The POD has been rediscovered in several fields, under several names.

- *Statistics and linear algebra:* Principal Component Analysis [H1, H3]; best low-rank approximation of a matrix [H2, H4].
- *Stochastic processes:* Karhunen–Loève expansion [H5, H6].
- *Fluid mechanics:* J. L. Lumley introduces the POD to extract the coherent structures of turbulent flows [H7]; L. Sirovich proposes the *method of snapshots* [H9]; POD-Galerkin models of turbulence [H12].
- *Parametrized PDEs:* reduced basis methods in structural mechanics [H8]; certified reduced basis methods with a-posteriori error bounds in the 2000s [H13], together with the Empirical Interpolation Method [H14] and its discrete version DEIM [H16].

**[Indispensable]**

## 2.1 Recalls: SVD and best low-rank approximation

**Theorem 2.1 (Singular Value Decomposition).** *Any $A \in \mathcal{M}_{N \times M}$ (real) reads $A = L \Sigma R^T$ with $L = (l_1 \mid \cdots \mid l_N)$ and $R = (r_1 \mid \cdots \mid r_M)$ orthogonal, $\Sigma = \operatorname{diag}(\sigma_1, \ldots, \sigma_D) \in \mathcal{M}_{N \times M}$, $D = \min(N, M)$, $\sigma_1 \geq \cdots \geq \sigma_D \geq 0$. Equivalently $A = \sum_{i=1}^r \sigma_i l_i r_i^T$, $r = \operatorname{rank}(A)$, with*

$$A r_i = \sigma_i l_i, \qquad A^T l_i = \sigma_i r_i, \qquad A^T A r_i = \sigma_i^2 r_i, \qquad A A^T l_i = \sigma_i^2 l_i. \tag{2.1.1}$$

<!-- page 4 -->

The $\sigma_i$ are the *singular values*, the $l_i$ (resp. $r_i$) the *left* (resp. *right*) *singular vectors*: the eigenvectors of $A A^T$ (resp. $A^T A$).

**Theorem 2.2 (Schmidt–Eckart–Young).** *For $k \leq r$, the truncated SVD $A_k = \sum_{i=1}^k \sigma_i l_i r_i^T$ is a best rank-$k$ approximation of $A$ in the Frobenius norm:*

$$\|A - A_k\|_F^2 = \min_{\operatorname{rank}(B) \leq k} \|A - B\|_F^2 = \sum_{i=k+1}^r \sigma_i^2. \tag{2.1.2}$$

In other words, the $k$ first left singular vectors span the $k$-dimensional space that best represents the columns of $A$ in the least-squares sense. This is exactly what the POD does with the snapshots; in statistics, the same tool is called the Principal Component Analysis (PCA).

## 2.2 POD of a snapshot set

**The problem.** Given the snapshots $\mathbf{u}_{\mu,1}, \ldots, \mathbf{u}_{\mu,M}$ and an inner product $(u, v)_{N_h} = u^T N_h v$ on $\mathbf{R}^{NN}$ ($N_h$ SPD, see below), we look for the $N_{rb}$-dimensional space minimizing the projection error of the snapshots:

$$\min_{B \in \mathcal{M}_{NN \times N_{rb}},\, B^T N_h B = I} \sum_{m=1}^M \left\| \mathbf{u}_{\mu,m} - B B^T N_h \mathbf{u}_{\mu,m} \right\|_{N_h}^2, \tag{2.2.1}$$

$B B^T N_h$ being the $N_h$-orthogonal projector onto the range of $B$.

**Choice of the inner product.** $N_h = I$: Euclidean product of the dof vectors (simplest); $N_h = M_h$ the mass matrix: $L^2(\Omega)$ product; $N_h$ the stiffness matrix of $-\Delta + I$ (or of $-\Delta$ with Dirichlet conditions): $H^1$ (energy) product, consistent with the error estimate (1.3.2).

**Theorem 2.3 (POD).** *Let $\mathbf{C} = \mathbf{S}^T N_h \mathbf{S} \in \mathcal{M}_M$ be the correlation matrix, $(\lambda_m, r_m)$ its eigenpairs, $\lambda_1 \geq \cdots \geq \lambda_M \geq 0$, $\|r_m\|_2 = 1$, and, for $\lambda_m > 0$,*

$$\xi_m = \frac{1}{\sqrt{\lambda_m}} \mathbf{S} r_m \in \mathbf{R}^{NN}, \qquad B_{rb} = (\xi_1 \mid \cdots \mid \xi_{N_{rb}}). \tag{2.2.2}$$

*The $\xi_m$ are $N_h$-orthonormal, $B_{rb}$ solves (2.2.1), and*

$$\sum_{m=1}^M \left\| \mathbf{u}_{\mu,m} - B_{rb} B_{rb}^T N_h \mathbf{u}_{\mu,m} \right\|_{N_h}^2 = \sum_{m=N_{rb}+1}^M \lambda_m. \tag{2.2.3}$$

**[To go further]**

*Sketch.* $\xi_k^T N_h \xi_l = (\lambda_k \lambda_l)^{-1/2} r_k^T \mathbf{C} r_l = \delta_{kl}$. With the Cholesky factorization $N_h = L L^T$, (2.2.1) is the Euclidean problem for $\tilde{\mathbf{S}} = L^T \mathbf{S}$, whose SVD has right singular vectors $r_m$ and singular values $\sqrt{\lambda_m}$; apply Theorem 2.2 to $\tilde{\mathbf{S}}$ (Exercise 2.4). $\square$

**[Indispensable]**

**Remark 2.4 (Method of snapshots).** Only the small $M \times M$ eigenvalue problem for $\mathbf{C}$ is solved, not the $NN \times NN$ one for $\mathbf{S} \mathbf{S}^T N_h$: this is the *method of snapshots* [H9], so called because the eigenvalue problem is posed in the space of the $M$ snapshots, not in the space of the $NN$ degrees of freedom. If the snapshots are nearly linearly dependent, the small eigenvalues are inaccurate; they are discarded anyway.

**Remark 2.5.** The POD space is optimal *for the snapshots*. For a new parameter, its quality depends on how well the sample $\mathbf{P}_\delta$ explores $\mathbf{P}$ (see Fig. 2.2, in the 2D parameter plane): grids are affordable for $d \leq 2$ or $3$; random or Latin hypercube samples, or the greedy algorithm (Section 2.6), are used beyond.

<!-- page 5 -->

**[Indispensable / Optional]**

## 2.3 Choosing the dimension $N_{rb}$

**[Optional]** **Why “energy”?** The eigenvalues measure the “energy” of each mode: $\lambda_m = \sum_{j=1}^M (\xi_m, \mathbf{u}_{\mu,j})_{N_h}^2$ is the part of the snapshots captured by the mode $\xi_m$, and $\sum_{m=1}^M \lambda_m = \sum_{j=1}^M \|\mathbf{u}_{\mu,j}\|_{N_h}^2$ is the total “energy” of the snapshot set. The word comes from turbulence [H7]: when the snapshots are velocity fields and $\|\cdot\| = \|\cdot\|_{L^2}$, $\frac{1}{2} \|\mathbf{u}_{\mu,j}\|^2$ is the kinetic energy of the flow. It is kept for any field and any inner product.

**[Indispensable]**

**Energy criterion.** Given a tolerance $\varepsilon_{lost}$, $N_{rb}$ is the smallest integer such that

$$R(N_{rb}) = \sum_{i=1}^{N_{rb}} \lambda_i \Big/ \sum_{i=1}^M \lambda_i \geq 1 - \varepsilon_{lost}. \tag{2.3.1}$$

By (2.2.3), the relative projection error of the snapshots is then $\leq \sqrt{\varepsilon_{lost}}$: an energy loss of $10^{-4}$ means a relative error of $1\%$. Typical values are $\varepsilon_{lost} = 10^{-4}$ to $10^{-8}$.

[FIGURE page 5: Graphiques et cartes de chaleur — Haut gauche : décroissance des valeurs propres normalisées $\lambda_k/\lambda_1$ ($10^0$ à $\sim 10^{-11}$) pour $k \in [0, 40]$ ; Haut droite : énergie perdue $1 - \sum_{k \leq N_{rb}} \lambda_k / \sum_k \lambda_k$ en fonction de $N_{rb} \in [0, 40]$, avec les seuils $\varepsilon_{lost} = 10^{-4} : N_{rb} = 10$ et $\varepsilon_{lost} = 10^{-6} : N_{rb} = 18$ ; Bas : cartes de chaleur 2D des quatre premiers modes POD $\xi_1, \xi_2, \xi_3, \xi_4$]

**Figure 2.1:** Opinion-dynamics model (Section 1.1.3), $M = 100$ snapshots, energy inner product. Top: exponential decay of the eigenvalues and choice of $N_{rb}$. Bottom: the four first POD modes.

## 2.4 The POD-Galerkin algorithm

<!-- page 6 -->

**[Indispensable]**

### Algorithm 2.1 POD-Galerkin reduced basis method

**Offline phase (once; HR cost)**

1. Choose a sample $\mathbf{P}_\delta = \{\mu_1, \ldots, \mu_M\} \subset \mathbf{P}$ (grid, random, Latin hypercube).
2. Compute the snapshots $\mathbf{u}_{\mu,m}$ (HR solver) and $\mathbf{S} = (\mathbf{u}_{\mu,1} \mid \cdots \mid \mathbf{u}_{\mu,M})$.
3. Build $\mathbf{C} = \mathbf{S}^T N_h \mathbf{S}$; compute its eigenpairs $(\lambda_m, r_m)$, $\|r_m\|_2 = 1$.
4. Choose $N_{rb}$ by (2.3.1); set $\xi_m = \lambda_m^{-1/2} \mathbf{S} r_m$, $B_{rb} = (\xi_1 \mid \cdots \mid \xi_{N_{rb}})$.
5. Compute and store the reduced operators $B_{rb}^T A_q B_{rb}$ and $B_{rb}^T F_q$.

**Online phase (for each new $\mu$; cost independent of $NN$)**

6. Assemble $R^\mu = \sum_q \theta_q^a(\mu) B_{rb}^T A_q B_{rb}$ and $f^\mu = \sum_q \theta_q^l(\mu) B_{rb}^T F_q$.
7. Solve $R^\mu U_{rb} = f^\mu$ ($N_{rb} \times N_{rb}$, full).
8. If needed, reconstruct $U_h \approx B_{rb} U_{rb}$, or compute outputs directly from $U_{rb}$.

## 2.5 Application: opinion dynamics on a social network

We apply Algorithm 2.1 to the running example (Section 1.1.3).

- *A 2D problem ($\Omega = (0, 1)^2$, $n = 2$):* $P^1$ FE on a uniform mesh with $\approx 10^2$ points per direction, hence $NN = 99^2 = 9801 \approx 10^4$ unknowns.
- *Only $d = 2$ parameters $\mu = (\mu_1, \mu_2) \in \mathbf{P} = [0.05, 1]^2$, the two volatilities:* the parameter space can be sampled by a grid and visualized (Fig. 2.2).
- With $|\mathbf{b}| = \sqrt{2}$ and $L = 1$, the local Péclet number $\mathrm{Pe} = |\mathbf{b}| L / \mu_i$ ranges from $\approx 1.4$ ($\mu_i = 1$, diffusion-dominated) to $\approx 28$ ($\mu_i = 0.05$, advection matters): a moderately advective regime, still well handled by a linear RB (compare with Fig. 1.3).
- $M = 100$ snapshots on a log-uniform $10 \times 10$ grid, energy inner product, and $50$ random test parameters (this is the first practical).

<!-- page 7 -->

**[Indispensable]**

[FIGURE page 7: Deux cartes 2D dans l'espace des paramètres $\mathbf{P} = [0.05, 1]^2$ en échelles logarithmiques $(\mu_1, \mu_2)$ indiquant $\log_{10}$ de l'erreur relative RB ($N_{rb} = 10$, de $-3.5$ à $0.0$) aux $30 \times 30$ paramètres de test et les paramètres des snapshots (points blancs) : à gauche, snapshots sur une grille $10 \times 10$ de tout $\mathbf{P}$ ; à droite, snapshots dans la sous-région $[0.25, 1]^2$ uniquement]

**Figure 2.2:** The parameter space $\mathbf{P} = [0.05, 1]^2$ (log scales), snapshot parameters (white dots) and relative RB error ($N_{rb} = 10$, colors, $\log_{10}$ scale) at $30 \times 30$ test parameters. Left: snapshots on a $10 \times 10$ grid covering $\mathbf{P}$: the error is small everywhere (max. $4\%$). Right: snapshots in the sub-region $[0.25, 1]^2$ only: the error is small there, but large outside (max. $27\%$). The POD space is optimal for the snapshots, not outside the sampled region.

[FIGURE page 7: À gauche, graphique de l'erreur relative (norme énergie, $10^{-3}$ à $10^0$) en fonction de $N_{rb} \in [1, 20]$ comparant RB solution (max, mean) et best approximation (projection, max, mean). À droite, visualisations 2D de la solution HR ($NN = 9801$), de la solution RB ($N_{rb} = 10$) et de leur différence $|u_h - u_{rb}|$]

**Figure 2.3:** Left: relative errors on the test set versus $N_{rb}$, for the RB solution and for the best approximation in $V_{rb}$ (projection). Right: HR and RB solutions ($N_{rb} = 10$) for a test parameter, and their difference.

- The errors decay exponentially with $N_{rb}$, like the eigenvalues: mean relative error $1.4\%$ (max. $4\%$) with $10$ modes, $0.13\%$ (max. $0.4\%$) with $18$ modes.
- The RB error is at most $1.7$ times the projection error: the constant $\gamma/\alpha$ of (1.3.2) is pessimistic.
- One online solution takes $\approx 2 \cdot 10^{-5}\,\mathrm{s}$ versus $\approx 3 \cdot 10^{-2}\,\mathrm{s}$ for the HR model; the offline phase ($\approx 4\,\mathrm{s}$) pays off after about $100$ queries (Fig. I.4).

**[Optional]**

## 2.6 Discussion

**A Galerkin method, i.e. a FE-type framework.** The *offline* POD only uses the snapshots: they can be computed by any solver (FE, Finite Volumes, finite differences, a commercial code). The *online* phase, on the contrary, is a *Galerkin projection*: the RB solution is defined by the variational problem (1.2.1) posed in $V_{rb} \subset V_h$, exactly as the FE solution is defined in $V_h \subset V$.

<!-- page 8 -->

Everything relies on the weak form: the bilinear form $a(\mu; \cdot, \cdot)$, its affine decomposition, its coercivity (stability of the reduced system, quasi-optimality (1.3.2)).

**[To go further]**

*To go further.* The Galerkin principle (approximation in a finite-dimensional space, residual orthogonal to this space, or to another one for Petrov–Galerkin methods) is much more general than the FE method: spectral methods (global Fourier, Chebyshev or Legendre bases), discontinuous Galerkin (DG) methods (polynomials discontinuous across the cells, at the crossroads of FE and FV: the lowest-order DG scheme is a FV scheme), boundary element methods (Galerkin formulations of boundary integral equations, widely used in electromagnetism and acoustics), isogeometric analysis. . . Even the conjugate gradient method is a Galerkin projection onto Krylov spaces. The RB method is one more member of this family, with a global basis learnt from the snapshots.

**[Indispensable]**

**What about Finite Volume schemes?** A FV scheme is generally not formulated as a Galerkin method: there is no bilinear form, only a discrete (often non-linear) system $R^\mu(U_h) = 0$ expressing the balance of fluxes on each cell. Its reduction is less natural:

- one can still project the algebraic equations, $B_{rb}^T R^\mu(B_{rb} U_{rb}) = 0$ (“algebraic” Galerkin projection), but this requires the assembled operators of the code (intrusive), and the non-linear numerical fluxes must be evaluated on all the cells (hyper-reduction is needed);
- the properties which make the quality of a FV scheme are lost: the POD modes are global, so the *local conservation* of each cell is not preserved, and the projection of an *upwind* scheme may be unstable for advection-dominated problems (Petrov–Galerkin or least-squares projections are then preferred);
- the error analysis of Proposition 1.2 (coercivity, Céa) does not apply.

This is one of the motivations of the non-intrusive methods of Chapter 3, which only need the snapshots and apply to FV codes as well, e.g. to the shallow-water equations used in flood forecasting [1].

**Strengths.** Optimal space for the snapshots, with an error estimate in terms of the discarded eigenvalues; the offline phase only needs snapshots (any HR solver); very cheap and accurate online phase for affinely parametrized linear problems.

**Limitations.**

- The parameter dimension $d$ must be small: a grid with $10$ values per parameter already requires $M = 10^d$ snapshots.
- The quality of $V_{rb}$ for new parameters depends on the sample $\mathbf{P}_\delta$.
- The online phase is *intrusive*: it needs the operators $A_q$ of the HR code, an affine decomposition (otherwise EIM/DEIM), and a linear problem (otherwise hyper-reduction); it is natural for FE (Galerkin) discretizations only.
- Transport-dominated problems require many modes (Kolmogorov barrier, Section 1.5).

**[To go further]**

**To go further: a certified error bound.** For linear coercive problems, the RB error can be *bounded online*, at a cost independent of $NN$ [8]. Let $e(\mu) = u_h(\mu) - u_{rb}(\mu)$ and let $r(\mu)(v) = l(\mu; v) - a(\mu; u_{rb}(\mu), v) = a(\mu; e(\mu), v)$, $v \in V_h$, be the residual. Taking $v = e$, $\alpha(\mu)\|e\|_V^2 \leq a(\mu; e, e) = r(\mu)(e) \leq \|r(\mu)\|_{V'} \|e\|_V$, hence

<!-- page 9 -->

$$\|u_h(\mu) - u_{rb}(\mu)\|_V \leq \Delta(\mu) = \frac{\|r(\mu)\|_{V'}}{\alpha_{LB}(\mu)}, \qquad 0 < \alpha_{LB}(\mu) \leq \alpha(\mu), \tag{2.6.1}$$

and, since $\|r(\mu)\|_{V'} \leq \gamma(\mu)\|e\|_V$, the *effectivity* satisfies $1 \leq \Delta(\mu) / \|e(\mu)\|_V \leq \gamma(\mu) / \alpha_{LB}(\mu)$: the bound is guaranteed, and not too pessimistic.

- *Computable online.* In matrix form, $\|r(\mu)\|_{V'}^2 = R^T N_h^{-1} R$ with $R = F^\mu - A^\mu B_{rb} U_{rb}$. By the affine decomposition, $R^T N_h^{-1} R$ is a sum of terms $\theta_q(\mu) \theta_{q'}(\mu) \, U_{rb}^T \bigl( B_{rb}^T A_q^T N_h^{-1} A_{q'} B_{rb} \bigr) U_{rb}$ (and similar terms with $F$), whose small matrices are computed offline: the online cost is $\mathcal{O}(Q^2 N_{rb}^2)$.
- A lower bound of the coercivity constant is needed; in general it is computed offline (e.g. by the successive constraint method). For the running example it is free: $\mathbf{b}$ being constant and $u = 0$ on $\partial\Omega$, $\int_\Omega (\mathbf{b} \cdot \nabla u)\, u = \frac{1}{2} \int_\Omega \mathbf{b} \cdot \nabla(u^2) = 0$, hence, with $\|u\|_V^2 = \int_\Omega |\nabla u|^2$ (the energy inner product of Section 2.5),

$$a(\mu; u, u) = \mu_1 \int_{\Omega_1} |\nabla u|^2 + \mu_2 \int_{\Omega_2} |\nabla u|^2 \geq \min(\mu_1, \mu_2) \|u\|_V^2, \qquad \alpha_{LB}(\mu) = \min(\mu_1, \mu_2).$$

- *Uses:* stopping criterion for $N_{rb}$, selection of the snapshots in the greedy algorithm below, and online decision: trust the RB solution, or call the HR model. This is what *certified reduced basis methods* mean. Non-intrusive methods (Chapter 3) offer no such guarantee.

[FIGURE page 9: À gauche, graphique de la borne d'erreur $\Delta(\mu)$ et de l'erreur vraie (max et mean, relatives à $\|u_h(\mu)\|_X$) en fonction de $N_{rb} \in [1, 16]$ sur 50 paramètres de test. À droite, nuage de points de l'effectivité $\Delta(\mu)/\|e(\mu)\|_X$ (entre $1$ et $3.7$) en fonction du contraste $\max(\mu_1, \mu_2)/\min(\mu_1, \mu_2) \in [1, 10]$ pour $N_{rb} = 10$]

**Figure 2.4:** Running example, bound (2.6.1) with $\alpha_{LB}(\mu) = \min(\mu_1, \mu_2)$. Left: bound $\Delta(\mu)$ and true error versus $N_{rb}$ (both divided by $\|u_h(\mu)\|_V$ for the plot): the bound is always above the error and decays at the same rate. Right: effectivity $\Delta(\mu)/\|e(\mu)\|_V$ for $N_{rb} = 10$, between $1$ and $3.7$ (mean $1.7$); it grows with the contrast of the coefficients, i.e. with $\gamma(\mu)/\alpha_{LB}(\mu)$.

**To go further: the greedy algorithm.** Instead of computing many snapshots and compressing them, the greedy algorithm builds $V_{rb}$ iteratively, one HR solution per iteration: given $V_{rb}^{(n)}$, find the parameter of a large training set where an *a-posteriori* error estimator $\eta_n(\mu)$ of the RB solution is maximal, compute the HR solution there and add it to the basis. For linear coercive problems, $\eta_n(\mu) = \Delta(\mu)$, the certified bound (2.6.1), cheap to evaluate online [8]; see also the *a-posteriori* estimators of the FEM course (Section 3.5).

<!-- page 10 -->

**[Indispensable]**

### In a nutshell

- POD: eigenpairs of the small correlation matrix $\mathbf{C} = \mathbf{S}^T N_h \mathbf{S}$, modes $\xi_m = \lambda_m^{-1/2} \mathbf{S} r_m$.
- Optimal for the snapshots: projection error $= \sum_{m > N_{rb}} \lambda_m$.
- $N_{rb}$ from the energy criterion; relative error $\approx \sqrt{\varepsilon_{lost}}$.
- POD-Galerkin = POD offline + Galerkin projection online; intrusive, efficient for affine linear problems with a few parameters.

## 2.7 Exercises *(light grey: not part of this reading)*

*Hints and solutions: see the exercise sheets.*

**Exercise 2.1 (POD by hand).** Consider the $M = 2$ snapshots $s_1 = (1, 1, 0)^T$, $s_2 = (1, 0, 1)^T$ in $\mathbf{R}^3$ (Euclidean inner product, $N_h = I$) and $\mathbf{S} = (s_1 \mid s_2) \in \mathcal{M}_{3\times 2}$.

1. Compute the correlation matrix $\mathbf{C} = \mathbf{S}^T \mathbf{S}$, its eigenvalues $\lambda_k = \sigma_k^2$ and eigenvectors $r_k$.
2. Deduce the POD modes $\xi_k = \sigma_k^{-1} \mathbf{S} r_k$ and check that they are orthonormal.
3. With $N_{rb} = 1$, compute the projection error $\sum_j \|s_j - \xi_1 \xi_1^T s_j\|^2$ and compare it with $\lambda_2$. Which fraction of the “energy” of the snapshots is captured?

**Exercise 2.2 (Projection error).** Let $\mathbf{S} = L \Sigma R^T$ be a SVD of $\mathbf{S} \in \mathcal{M}_{NN \times M}$ with left singular vectors $(\xi_k)_k$, and $\Pi_N = \sum_{k=1}^N \xi_k \xi_k^T$. Show that

$$\sum_{j=1}^M \|s_j - \Pi_N s_j\|^2 = \|\mathbf{S} - \Pi_N \mathbf{S}\|_F^2 = \sum_{k > N} \sigma_k^2.$$

Compare with the Schmidt–Eckart–Young theorem.

**Exercise 2.3 (Choice of $N_{rb}$).** The eigenvalues of the correlation matrix are $\lambda_k = 10^{1-k}$, $k = 1, \ldots, 6$.

1. Find the smallest $N_{rb}$ satisfying the energy criterion $\sum_{k \leq N_{rb}} \lambda_k \big/ \sum_k \lambda_k \geq 1 - \varepsilon_{lost}$, for $\varepsilon_{lost} = 10^{-3}$.
2. What is then the relative projection error $\|\mathbf{S} - \Pi_{N_{rb}} \mathbf{S}\|_F / \|\mathbf{S}\|_F$? Comment.

**Exercise 2.4 (POD in the energy norm).** Let $N_h \in \mathcal{M}_{NN}$ be symmetric positive definite and $(u, v)_{N_h} = u^T N_h v$. Let $(\lambda_k, r_k)$ be the eigenpairs of $\mathbf{C} = \mathbf{S}^T N_h \mathbf{S}$, $\lambda_1 \geq \lambda_2 \geq \cdots > 0$, $\|r_k\|_2 = 1$, and $\xi_k = \lambda_k^{-1/2} \mathbf{S} r_k$.

1. Show that the $\xi_k$ are $N_h$-orthonormal.
2. Using the Cholesky factorization $N_h = L L^T$, relate them to the SVD of $L^T \mathbf{S}$.
