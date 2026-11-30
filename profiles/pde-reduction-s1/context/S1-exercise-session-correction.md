<!-- page 1 -->
# Exercise of the session S1 – Reduced basis methods: principles

This exercise is Exercise 1.2 of the book. Questions 1–4 in class; question 5 to go further.

**Exercise S1 (A 1D thermal block).** On $\Omega = (0, 1)$ consider $-(\mu(x)u')' = 1$, $u(0) = u(1) = 0$, with $\mu(x) = 1$ on $(0, \frac{1}{2})$ and $\mu(x) = \mu_1$ on $(\frac{1}{2}, 1)$, $\mu_1 \in \mathbf{P} = [0.1, 10]$.

1. Write the weak form and show that it is affinely parametrized: give $Q_a$, $Q_l$, the functions $\theta_q$ and the forms $a_q$, $l_q$.
2. The problem is discretized by $P_1$-Lagrange FE on a uniform mesh containing the node $x = \frac{1}{2}$, with $N_N$ interior nodes. Write $A^\mu$ in terms of two $\mu$-independent matrices $A_1, A_2$. Which entries of $A_1, A_2$ are non-zero?
3. A RB of dimension $N_{rb} = 2$ is built from the two snapshots $\mu_1 = 1$ and $\mu_1 = 10$ (orthonormalized). Detail what is computed offline and online, and count the online operations.
4. Compare with the cost of a direct HR solution (the matrix is tridiagonal). In which situations is the reduction worth it?
5. *(To go further)* Compute the exact solution and show that, for all $\mu_1$, $u(\cdot; \mu_1)$ belongs to a fixed space of dimension 3. Consequence for the singular values of a snapshot matrix?

## Detailed solution

### 1. Weak form and affine decomposition.

We use the notations of the book (Chapter 1): the problem is written in the form (1.1.1), $a(\mu; u, v) = l(\mu; v)$ for all $v \in V$, then the forms are decomposed as in (1.4.1). Here $\mu = \mu_1$ and $\mathbf{P} = [0.1, 10]$ ($d = 1$).

Let $V = H_0^1(0, 1)$. Multiply the equation by $v \in V$ and integrate by parts; the boundary terms vanish since $v(0) = v(1) = 0$:

$$\underbrace{\int_0^1 \mu(x)\, u' v'\, dx}_{a(\mu; u, v)} = \underbrace{\int_0^1 v\, dx}_{l(\mu; v)} \qquad \forall v \in V.$$

Since $\mu$ is constant on each sub-interval,

$$a(\mu; u, v) = \underbrace{1}_{\theta_1^a(\mu)} \cdot \underbrace{\int_0^{1/2} u' v'\, dx}_{a_1(u, v)} + \underbrace{\mu_1}_{\theta_2^a(\mu)} \cdot \underbrace{\int_{1/2}^1 u' v'\, dx}_{a_2(u, v)}, \qquad l(\mu; v) = \underbrace{1}_{\theta_1^l(\mu)} \cdot \underbrace{\int_0^1 v\, dx}_{l_1(v)}.$$

Hence $Q_a = 2$, $\theta^a(\mu) = (1, \mu_1)$, and $Q_l = 1$, $\theta_1^l = 1$: the right-hand side does not depend on $\mu$.

The form is coercive: $a(\mu; v, v) \ge \min(1, \mu_1) \int_0^1 |v'|^2 \ge 0.1 |v|_{H^1}^2$; Lax–Milgram applies for every $\mu_1 \in \mathbf{P}$.

### 2. The matrices $A_1, A_2$.

Nodes $x_i = i h$, $h = \frac{1}{N_N + 1}$, with $N_N$ odd so that $x_k = \frac{1}{2}$ for $k = \frac{N_N + 1}{2}$. The element $[x_{i-1}, x_i]$ contributes $\frac{1}{h} \begin{pmatrix} 1 & -1 \\ -1 & 1 \end{pmatrix}$ to the rows and columns $i-1, i$

<!-- page 2 -->
(only the interior nodes are kept). By linearity of the assembly,

$$A^\mu = A_1 + \mu_1 A_2,$$

$A_1$ (resp. $A_2$) being assembled with the elements of $(0, \frac{1}{2})$ (resp. $(\frac{1}{2}, 1)$) only. For $N_N = 5$ ($h = \frac{1}{6}$, $k = 3$):

$$A_1 = \frac{1}{h} \begin{pmatrix} 2 & -1 & 0 & 0 & 0 \\ -1 & 2 & -1 & 0 & 0 \\ 0 & -1 & 1 & 0 & 0 \\ 0 & 0 & 0 & 0 & 0 \\ 0 & 0 & 0 & 0 & 0 \end{pmatrix}, \qquad A_2 = \frac{1}{h} \begin{pmatrix} 0 & 0 & 0 & 0 & 0 \\ 0 & 0 & 0 & 0 & 0 \\ 0 & 0 & 1 & -1 & 0 \\ 0 & 0 & -1 & 2 & -1 \\ 0 & 0 & 0 & -1 & 2 \end{pmatrix}.$$

In general: $A_1$ is non-zero only in the block of the nodes $1, \dots, k$, $A_2$ only in the block of the nodes $k, \dots, N_N$; the two blocks overlap at the interface node $x_k = \frac{1}{2}$ only, where $(A_1)_{kk} = (A_2)_{kk} = \frac{1}{h}$, so that $(A^\mu)_{kk} = \frac{1 + \mu_1}{h}$. The right-hand side is $F_i = \int_0^1 \varphi_i = h$, independent of $\mu$.

[FIGURE page 2: contenu non extrait automatiquement]

- Top diagram labels: $\mu = 1$: these elements give $A_1$; $\mu = \mu_1$: these elements give $A_2$; basis functions $\varphi_1, \varphi_2, \varphi_3, \varphi_4, \varphi_5$; nodes $x_0 = 0, x_1, x_2, x_3 = \frac{1}{2}, x_4, x_5, x_6 = 1$; $h = \frac{1}{6}$.
- Bottom diagram:

$$h A^\mu = h A_1 + \mu_1 h A_2 = \begin{bmatrix} 2 & -1 & 0 & 0 & 0 \\ -1 & 2 & -1 & 0 & 0 \\ 0 & -1 & 1 + \mu_1 & -\mu_1 & 0 \\ 0 & 0 & -\mu_1 & 2\mu_1 & -\mu_1 \\ 0 & 0 & 0 & -\mu_1 & 2\mu_1 \end{bmatrix}$$

  - Blue: from $A_1$ (elements of $(0, \frac{1}{2})$)
  - Orange: from $\mu_1 A_2$ (elements of $(\frac{1}{2}, 1)$)

*Question 2 with $N_N = 5$. Top: the mesh and the basis functions $\varphi_1, \dots, \varphi_5$; the boundary nodes $x_0, x_6$ (open circles) are eliminated by the Dirichlet conditions. Bottom: the matrix $h A^\mu$. The two sub-domains contribute to two blocks which overlap only at the interface node $x_3 = \frac{1}{2}$, shared by $\varphi_3$.*

### 3. Offline and online.

**Offline (once):**

- two HR solutions, for $\mu_1 = 1$ and $\mu_1 = 10$ (tridiagonal systems): the snapshots $s_1 = U_h(1)$, $s_2 = U_h(10)$;
- Gram–Schmidt orthonormalization of the two snapshots (recalled in the Appendix at the end): $B_{rb} = [\xi_1 \mid \xi_2] \in \mathcal{M}_{N_N \times 2}$, $B_{rb}^T B_{rb} = I_2$;

<!-- page 3 -->
- the reduced matrices $B_{rb}^T A_q B_{rb} \in \mathcal{M}_2$ ($q = 1, 2$) of (1.4.3) and the reduced right-hand side $f^\mu = f = B_{rb}^T F \in \mathbb{R}^2$ (independent of $\mu$ here): all costs are $\mathcal{O}(N_N)$, since the $A_q$ are tridiagonal.

Only $4 + 4 + 2 = 10$ numbers are stored.

**Online (for each new $\mu_1$):**

- assemble $R_\mu = B_{rb}^T A_1 B_{rb} + \mu_1 B_{rb}^T A_2 B_{rb}$: 4 multiplications and 4 additions;
- solve the $2 \times 2$ system $R_\mu U_{rb} = f$ (e.g. Cramer’s rule): about 10 operations.

Total: about 20 operations, independent of $N_N$. If the whole field is needed, $U_h \approx B_{rb} U_{rb}$ costs $3 N_N$ more operations; a scalar output such as the mean value $\int_0^1 u_h = F^T U_h \approx (F^T B_{rb}) U_{rb}$ costs 3 operations, the vector $F^T B_{rb}$ being computed offline.

### 4. Comparison with the HR model.

**Here, in 1D.** The Thomas algorithm solves a tridiagonal system in about $8 N_N$ operations. For $N_N = 10^3$, this is about $10^4$ operations: a few microseconds. The online RB model is cheaper, but both costs are negligible, and the offline phase already costs two HR solutions: in 1D, reduction is not worth it.

**Cost of one HR solution in general.** In 2D and 3D the FE matrices are still sparse (a few to a few tens of non-zeros per row), but on an unstructured mesh they have no simple band structure, and Gaussian elimination creates fill-in. Number of operations for one solution of $A^\mu U_h = F^\mu$, in terms of $N_N$ (orders of magnitude, constants omitted):

| solver | 1D | 2D | 3D |
| --- | --- | --- | --- |
| dense Gaussian elimination (sparsity ignored) | $N_N^3$ | $N_N^3$ | $N_N^3$ |
| band Cholesky (structured mesh, bandwidth $\sim N_N^{1-1/d}$) | $N_N$ | $N_N^2$ | $N_N^{7/3}$ |
| sparse direct solver (nested dissection ordering) | $N_N$ | $N_N^{3/2}$ | $N_N^2$ |
| conjugate gradient, no preconditioner | $N_N^2$ | $N_N^{3/2}$ | $N_N^{4/3}$ |
| multigrid, or CG preconditioned by multigrid | $N_N$ | $N_N$ | $N_N$ |

($d$: space dimension.) The conjugate gradient needs $\mathcal{O}(\sqrt{\kappa})$ iterations of cost $\mathcal{O}(N_N)$, with $\kappa(A^\mu) = \mathcal{O}(h^{-2}) = \mathcal{O}(N_N^{2/d})$, for a given accuracy. The memory of a sparse direct solver also grows faster than $N_N$: $\mathcal{O}(N_N \log N_N)$ in 2D, $\mathcal{O}(N_N^{4/3})$ in 3D. Multigrid is optimal, but with a large constant, and it is not available for every problem. Example, 3D with $N_N = 10^6$: a sparse direct solver needs about $10^{12}$ operations and 1 GB of memory (tens of seconds to minutes on a laptop), while the online RB solution with $N_{rb} = 20$ costs about $N_{rb}^3 \approx 10^4$ operations.

**It is worth it when**

<!-- page 4 -->
- one HR solution is expensive: 2D or 3D models ($N_N = 10^4$ to $10^8$, and the cost of a sparse solver grows faster than $N_N$), unsteady models (times $N_t$ time steps), non-linear models (times the number of Newton iterations);
- and many solutions are needed (optimization, calibration, uncertainty quantification, real time), so that the offline cost is paid back.

### 5. (To go further) A solution manifold of dimension 3.

This computation can be done by hand only because the problem is very particular: the PDE is in fact an ODE with boundary conditions (a two-point boundary value problem); it is 1D, scalar, linear, with a piecewise constant coefficient, and it is easy to integrate by hand.

Let $\sigma = \mu u'$ be the flux. The equation reads $\sigma' = -1$, hence $\sigma(x) = c - x$, with $c$ a constant ($\sigma$ is continuous at $x = \frac{1}{2}$).

On $(0, \frac{1}{2})$: $u' = c - x$ and $u(0) = 0$ give $u(x) = cx - \frac{x^2}{2}$, so $u(\frac{1}{2}) = \frac{c}{2} - \frac{1}{8}$.

On $(\frac{1}{2}, 1)$: $u' = \frac{c - x}{\mu_1}$, hence

$$u(x) = \frac{c}{2} - \frac{1}{8} + \frac{1}{\mu_1} \left( c\left(x - \frac{1}{2}\right) - \frac{x^2}{2} + \frac{1}{8} \right).$$

The condition $u(1) = 0$ reads $\frac{c}{2} - \frac{1}{8} + \frac{1}{\mu_1} \left( \frac{c}{2} - \frac{3}{8} \right) = 0$, i.e.

$$c = \frac{\mu_1 + 3}{4(\mu_1 + 1)}.$$

Replacing $\frac{c}{\mu_1}$ by $\frac{3}{4\mu_1} - c + \frac{1}{4}$ (direct check), one obtains, on the whole interval,

$$u(x; \mu_1) = c(\mu_1)\, g_1(x) + g_2(x) + \frac{1}{\mu_1} g_3(x),$$

with three functions which do not depend on $\mu_1$:

$$g_1 = \begin{cases} x & \text{on } (0, \frac{1}{2}), \\ 1 - x & \text{on } (\frac{1}{2}, 1), \end{cases} \qquad g_2 = \begin{cases} -\frac{x^2}{2} & \text{on } (0, \frac{1}{2}), \\ \frac{x - 1}{4} & \text{on } (\frac{1}{2}, 1), \end{cases} \qquad g_3 = \begin{cases} 0 & \text{on } (0, \frac{1}{2}), \\ -\frac{1}{2}(x - 1)\left(x - \frac{1}{2}\right) & \text{on } (\frac{1}{2}, 1). \end{cases}$$

Hence the solution manifold $\{u(\cdot; \mu_1), \mu_1 \in \mathbf{P}\}$ lies in the fixed space $\operatorname{span}\{g_1, g_2, g_3\}$ of dimension 3 (it is a curve in this space).

<!-- page 5 -->
[FIGURE page 5: contenu non extrait automatiquement]

- Left plot: $u(x; \mu_1)$ vs $x \in [0.0, 1.0]$ for $\mu = 1$ on $(0, \frac{1}{2})$, $\mu = \mu_1$ on $(\frac{1}{2}, 1)$, with curves for $\mu_1 = 0.1, 0.3, 1, 3, 10$.
- Right plot: "the solution manifold: a curve in a space of dimension 3", axes POD coord. 1, POD coord. 2, POD coord. 3, with marked snapshots $\mu_1 = 1$, $\mu_1 = 10$ (red) and endpoint $\mu_1 = 0.1$.

*Left: the solutions $u(\cdot; \mu_1)$ for a few values of $\mu_1$ (kink at $x = \frac{1}{2}$: the flux $\mu u'$ is continuous, not $u'$). Right: the solution manifold, $\mu_1 \in [0.1, 10]$, seen through its three POD coordinates, which are exact here since the snapshots have rank 3; in grey, its shadows on the coordinate planes. Red: the two snapshots of question 3; the reduced space $V_{rb}$ of question 3 is the plane spanned by these two vectors (through the origin), which does not contain the whole curve.*

**Consequence.** In 1D, the $P^1$ solution of this problem is exact at the nodes. Any snapshot matrix $\mathbf{S}$ therefore has rank $\le 3$: $\sigma_k = 0$ for $k \ge 4$ (numerically: 6.9, 1.1, 0.19, then $10^{-15}$ for 30 snapshots). With $N_{rb} = 3$ POD modes the best approximation error is zero, hence the RB solution is exact for every $\mu_1$ (quasi-optimality); with the $N_{rb} = 2$ basis of question 3, the error is small but not zero. In the language of §1.5: $d_N = 0$ for $N \ge 3$.

*Recall:* this is the exception, not the rule. In 2D and 3D, and even more for non-linear PDEs, it is another story: there is no closed-form solution, and the solution manifold is in general not contained in a fixed space of small dimension. At best it is *close* to one, when the Kolmogorov width $d_N$ decays fast (diffusion), much less for transport (§1.5); and this space is not known: it has to be computed from snapshots. This is the POD, Chapter 2.

## Appendix: the Gram–Schmidt orthonormalization (recall)

**Problem.** Given $N$ linearly independent vectors $v_1, \dots, v_N \in \mathbb{R}^{N_N}$ (e.g. snapshots) and an inner product $(x, y) = x^T y$ (Euclidean, as in question 3; more generally $(x, y)_{N_h} = x^T N_h y$ with $N_h$ symmetric positive definite, §2.2), build an orthonormal basis $\xi_1, \dots, \xi_N$ of the same space.

**Algorithm.**

$$\xi_1 = \frac{v_1}{\|v_1\|}; \qquad \text{for } n = 2, \dots, N: \quad w_n = v_n - \sum_{j=1}^{n-1} (v_n, \xi_j)\, \xi_j, \qquad \xi_n = \frac{w_n}{\|w_n\|}.$$

$w_n$ is $v_n$ minus its orthogonal projection onto $\operatorname{span}\{\xi_1, \dots, \xi_{n-1}\}$; it is non-zero since the $v_n$ are linearly independent.

<!-- page 6 -->
**Properties.**

- $(\xi_i, \xi_j) = \delta_{ij}$, i.e. $B^T B = I_N$ for $B = [\xi_1 \mid \cdots \mid \xi_N]$ ($B^T N_h B = I_N$ for the $N_h$ product);
- $\operatorname{span}\{\xi_1, \dots, \xi_n\} = \operatorname{span}\{v_1, \dots, v_n\}$ for every $n$;
- in matrix form, $[v_1 \mid \cdots \mid v_N] = B T$ with $T$ upper triangular: the QR factorization;
- cost: about $2 N^2 N_N$ operations (Euclidean product).

**Question 3** ($N = 2$, snapshots $s_1 = U_h(1)$, $s_2 = U_h(10)$):

$$\xi_1 = \frac{s_1}{\|s_1\|}, \qquad w_2 = s_2 - (s_2^T \xi_1)\, \xi_1, \qquad \xi_2 = \frac{w_2}{\|w_2\|}.$$

**Why orthonormalize?** Snapshots are often almost collinear (here the angle between $s_1$ and $s_2$ is about $25^\circ$; with many snapshots, some are much closer). With the raw snapshots as a basis, $R_\mu = B_{rb}^T A^\mu B_{rb}$ may be ill-conditioned. With an orthonormal basis and a symmetric positive definite $A^\mu$, the eigenvalues of $R_\mu$ lie in $[\lambda_{\min}(A^\mu), \lambda_{\max}(A^\mu)]$ (Rayleigh quotients), hence $\kappa(R_\mu) \le \kappa(A^\mu)$.

**In practice.** In floating-point arithmetic, the classical algorithm above loses orthogonality when the $v_n$ are nearly dependent. Use the *modified* version, identical in exact arithmetic: $w \leftarrow v_n$, then for $j = 1, \dots, n - 1$, $w \leftarrow w - (w, \xi_j)\, \xi_j$; or orthogonalize twice; or call a QR factorization (`numpy.linalg.qr`). The POD (Chapter 2) directly gives an orthonormal basis.
