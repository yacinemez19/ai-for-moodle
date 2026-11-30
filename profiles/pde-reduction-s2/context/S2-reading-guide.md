<!-- page 1 -->

PDE Model Reductions – ModIA – J. Monnier – 2026–2027

# Reading guide – session S2

## The Proper Orthogonal Decomposition (POD)

Before the session, read the *extracted booklet* of the session (file `S2-extracted-booklet.pdf`) (pages of the course book), **about one hour**, with the guiding questions below in mind. The session opens with a short quiz (10 minutes) on the *indispensable* parts. The answers to the guiding questions follow, after a page break: read them *after* the booklet.

- **Indispensable:** to be read carefully (the quiz is about these parts)
- **Optional:** context, examples; read if you have time
- **To go further:** for the curious, not required
- `Aa` **light grey:** not part of this reading (exercises: done in class)

### Before the session: read the book (about 1 hour)

| Read | pages | What you must retain |
|---|---|---|
| §2.1 SVD, best low-rank approximation | p. 13 | the SVD and the Schmidt–Eckart–Young theorem (recalls of the ModIA courses). |
| §2.2 POD of a snapshot set | p. 14 | the minimization problem; Theorem 2.3 (statement); its computation through the small correlation matrix (*the method of snapshots*); the choice of the inner product. The proof sketch is optional. |
| §2.3 Choosing $N_{rb}$ | p. 15 | the energy criterion and the relation $\varepsilon_{lost} \leftrightarrow$ relative error $\sqrt{\varepsilon_{lost}}$. |
| §2.4 The POD-Galerkin algorithm | p. 15 | Algorithm 2.1: which steps are offline, which are online. |
| §2.5 Application | p. 16 | the figures: decay of the eigenvalues, errors vs $N_{rb}$, role of the sampling of $\mathbf{P}$ (Fig. 2.2). |
| §2.6 Discussion | p. 17 | *What about Finite Volume schemes?*, *Strengths* and *Limitations*. The *To go further* paragraphs are optional. |

### Guiding questions: keep them in mind while reading

1. What does the Schmidt–Eckart–Young theorem state, and what is its link with the POD?
2. Which minimization problem defines the POD space? How is it computed through the small $M \times M$ correlation matrix of the snapshots (the so-called *method of snapshots*), rather than an $NN \times NN$ matrix?
3. What is the projection error of the snapshots onto the $N_{rb}$ first POD modes? How is $N_{rb}$ chosen, and why does $\varepsilon_{lost} = 10^{-4}$ mean a relative error of about $1\%$?
4. In the POD-Galerkin algorithm, which steps are offline, which are online? Which ones depend on $NN$?
5. What do the numerical results show, and what are the main limitations of POD-Galerkin? Why is it less natural for a Finite Volume code than for a FE code?

<!-- page 2 -->

## Answers to the guiding questions

### 1. Schmidt–Eckart–Young and the POD

Any matrix reads $A = L\Sigma R^T = \sum_i \sigma_i l_i r_i^T$ (SVD), with singular values $\sigma_1 \geq \sigma_2 \geq \cdots \geq 0$; the $l_i$ (resp. $r_i$) are the eigenvectors of $AA^T$ (resp. $A^T A$), with eigenvalues $\sigma_i^2$.

Schmidt–Eckart–Young: the truncated SVD $A_k = \sum_{i \leq k} \sigma_i l_i r_i^T$ is a best rank-$k$ approximation in the Frobenius norm,

$$\|A - A_k\|_F^2 = \min_{\operatorname{rank}(B) \leq k} \|A - B\|_F^2 = \sum_{i > k} \sigma_i^2.$$

In other words, the $k$ first left singular vectors span the $k$-dimensional space which best represents the columns of $A$ in the least-squares sense. Applied to the snapshot matrix $\mathbf{S}$ (one snapshot per column), this *is* the POD (the PCA of statistics).

### 2. The POD problem and its computation (method of snapshots)

Given the snapshots $\mathbf{u}_{\mu,1}, \ldots, \mathbf{u}_{\mu,M}$ and an inner product $N_h$ (identity: Euclidean; mass matrix: $L^2$; stiffness matrix: energy/$H^1$, consistent with Céa’s estimate), the POD space minimizes the projection error of the snapshots:

$$\min_{B^T N_h B = I} \sum_{m=1}^M \left\| \mathbf{u}_{\mu,m} - B B^T N_h \mathbf{u}_{\mu,m} \right\|_{N_h}^2.$$

Computation by the *method of snapshots* (L. Sirovich, 1987; the name means that the eigenvalue problem is posed in the space of the $M$ snapshots, not in the space of the $NN$ degrees of freedom): compute the eigenpairs $(\lambda_m, r_m)$ of the correlation matrix $\mathbf{C} = \mathbf{S}^T N_h \mathbf{S} \in \mathcal{M}_M$, then

$$\xi_m = \lambda_m^{-1/2} \mathbf{S} r_m, \qquad B_{rb} = (\xi_1 \mid \cdots \mid \xi_{N_{rb}});$$

the $\xi_m$ are $N_h$-orthonormal. One diagonalizes the small $M \times M$ matrix (e.g. $M = 100$) instead of the $NN \times NN$ matrix $\mathbf{S}\mathbf{S}^T N_h$ (e.g. $NN = 10^4$): it is much cheaper, and gives the same non-zero eigenvalues.

### 3. Projection error and choice of $N_{rb}$

The POD theorem gives

$$\sum_{m=1}^M \left\| \mathbf{u}_{\mu,m} - B_{rb} B_{rb}^T N_h \mathbf{u}_{\mu,m} \right\|_{N_h}^2 = \sum_{m > N_{rb}} \lambda_m :$$

the sum of the discarded eigenvalues. $\lambda_m$ is the “energy” captured by mode $m$, and $\sum_m \lambda_m = \sum_m \|\mathbf{u}_{\mu,m}\|^2$ is the total energy of the snapshots.

Energy criterion: $N_{rb}$ is the smallest integer such that $\sum_{i \leq N_{rb}} \lambda_i \big/ \sum_i \lambda_i \geq 1 - \varepsilon_{lost}$.

The lost energy is a *squared* relative error: the relative projection error is $\leq \sqrt{\varepsilon_{lost}}$, i.e. $1\%$ for $\varepsilon_{lost} = 10^{-4}$. The decay of the eigenvalues (Fig. 2.1) tells how many modes are needed.

<!-- page 3 -->

### 4. Offline and online steps

*Offline* (once; all steps depend on $NN$):

- sample $\mathbf{P}_\delta = \{\mu_1, \ldots, \mu_M\}$ and compute the $M$ snapshots ($M$ HR solutions);
- build $\mathbf{C}$ and its eigenpairs ($\mathcal{O}(NN M^2 + M^3)$), choose $N_{rb}$, build $B_{rb}$;
- compute the reduced operators $B_{rb}^T A_q B_{rb}$, $B_{rb}^T F_q$ ($\mathcal{O}(Q\, NN\, N_{rb}^2)$).

*Online* (for each new $\mu$; independent of $NN$):

- assemble $R^\mu = \sum_q \theta_q(\mu) B_{rb}^T A_q B_{rb}$ and $f^\mu$ ($\mathcal{O}(Q N_{rb}^2)$);
- solve $R^\mu U_{rb} = f^\mu$ ($\mathcal{O}(N_{rb}^3)$);
- only if needed, reconstruct $U_h \approx B_{rb} U_{rb}$ ($\mathcal{O}(NN\, N_{rb})$).

### 5. Numerical results, limitations, Finite Volume codes

Running example ($NN = 9801$, $M = 100$ snapshots on a $10 \times 10$ grid, energy norm):

- the errors decay exponentially with $N_{rb}$, like the eigenvalues: mean relative error $1.4\%$ with $10$ modes, $0.13\%$ with $18$ modes;
- the RB error is at most $1.7$ times the projection error (the constant $\gamma/\alpha$ is pessimistic);
- one online solution takes $\approx 2 \cdot 10^{-5}\,\mathrm{s}$ versus $3 \cdot 10^{-2}\,\mathrm{s}$ for the HR model;
- with snapshots in $[0.25, 1]^2$ only, the error reaches $27\%$ outside this region (Fig. 2.2): the POD space is optimal for the snapshots, not beyond.

Limitations: the number of parameters $d$ must be small (a grid with $10$ values per parameter needs $10^d$ snapshots); the quality depends on the sample; the online phase is *intrusive* (operators $A_q$, affine decomposition, linear problem; natural for FE only); transport-dominated problems need many modes.

Finite Volume codes: the offline POD works as well (it only needs snapshots), but the online Galerkin projection is not natural. A FV scheme has no bilinear form, only a discrete balance of fluxes on each cell, $R^\mu(U_h) = 0$ (often non-linear). One can project these algebraic equations, $B_{rb}^T R^\mu(B_{rb} U_{rb}) = 0$, but

- it needs the assembled operators of the code (intrusive), and hyper-reduction for the non-linear numerical fluxes;
- the POD modes are global: the local conservation of each cell is lost, and the projection of an upwind scheme may be unstable when advection dominates;

<!-- page 4 -->

- the error analysis (coercivity, Céa) does not apply.

Hence the non-intrusive methods of Chapter 3, which only need snapshots (e.g. shallow-water models for flood forecasting).
