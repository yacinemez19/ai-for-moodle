<!-- page 1 -->
# Exercise of the session S1 – Reduced basis methods: principles

This exercise is Exercise 1.2 of the book. Questions 1–4 in class; question 5 to go further.

## Notations and equations of the book (Chapter 1)

- **Parametrized problem (1.1.1):** find $u(\mu) \in V$ such that $a(\mu; u(\mu), v) = l(\mu; v)$ for all $v \in V$, with $\mu \in \mathbf{P} \subset \mathbb{R}^d$, $a(\mu; \cdot, \cdot)$ continuous and coercive (constants $\gamma(\mu), \alpha(\mu)$).
- **HR (finite element) model (1.1.2):** $V_h = \operatorname{span} \Phi$, $\Phi = (\varphi_i)_{1 \le i \le N_N}$, $u_h(\mu) = \sum_i u_i(\mu)\varphi_i$, $U_h = (u_i)_i$:
  $$A^\mu U_h = F^\mu, \qquad A^\mu_{ij} = a(\mu; \varphi_j, \varphi_i), \qquad F^\mu_i = l(\mu; \varphi_i).$$
- **Affine parametrization (Definition 1.3):**
  $$a(\mu; u, v) = \sum_{q=1}^{Q_a} \theta_q^a(\mu)\, a_q(u, v), \qquad l(\mu; v) = \sum_{q=1}^{Q_l} \theta_q^l(\mu)\, l_q(v)$$
  $$\Longleftrightarrow \qquad A^\mu = \sum_{q=1}^{Q_a} \theta_q^a(\mu) A_q, \qquad F^\mu = \sum_{q=1}^{Q_l} \theta_q^l(\mu) F_q,$$
  with $(A_q)_{ij} = a_q(\varphi_j, \varphi_i)$ and $(F_q)_i = l_q(\varphi_i)$ independent of $\mu$.
- **Reduced basis (1.2.2):** $V_{rb} = \operatorname{span} \Xi \subset V_h$, $\Xi = (\xi_1, \dots, \xi_{N_{rb}})$, $B_{rb} = [\xi_1 \mid \cdots \mid \xi_{N_{rb}}] \in \mathcal{M}_{N_N \times N_{rb}}$ (FE coordinates of the $\xi_n$):
  $$R_\mu U_{rb} = f^\mu, \qquad R_\mu = B_{rb}^T A^\mu B_{rb} \in \mathcal{M}_{N_{rb}}, \qquad f^\mu = B_{rb}^T F^\mu \in \mathbb{R}^{N_{rb}}, \qquad U_h \approx B_{rb} U_{rb}.$$
- **Offline–online (1.4.3):** $R_\mu = \sum_q \theta_q^a(\mu) \left( B_{rb}^T A_q B_{rb} \right)$, the small matrices $B_{rb}^T A_q B_{rb}$ being computed offline; online cost $\mathcal{O}(Q_a N_{rb}^2)$ (assembly) + $\mathcal{O}(N_{rb}^3)$ (solution), independent of $N_N$.
- **Quasi-optimality (Proposition 1.2):** $\|u_h(\mu) - u_{rb}(\mu)\|_V \le \frac{\gamma(\mu)}{\alpha(\mu)} \inf_{v_{rb} \in V_{rb}} \|u_h(\mu) - v_{rb}\|_V$.
- **Solution manifold, snapshots (§1.5):** $\mathcal{M}_h = \{u_h(\mu), \mu \in \mathbf{P}\}$; the snapshot matrix $\mathbf{S} = (u_{\mu,1} \mid \cdots \mid u_{\mu,M}) \in \mathcal{M}_{N_N \times M}$ contains the dof vectors of $u_h(\mu_1), \dots, u_h(\mu_M)$.

## Exercise S1 (A 1D thermal block)

On $\Omega = (0, 1)$ consider $-(\mu(x)u')' = 1$, $u(0) = u(1) = 0$, with $\mu(x) = 1$ on $(0, \frac{1}{2})$ and $\mu(x) = \mu_1$ on $(\frac{1}{2}, 1)$, $\mu_1 \in \mathbf{P} = [0.1, 10]$.

1. Write the weak form and show that it is affinely parametrized: give $Q_a$, $Q_l$, the functions $\theta_q$ and the forms $a_q$, $l_q$.
2. The problem is discretized by $P_1$-Lagrange FE on a uniform mesh containing the node $x = \frac{1}{2}$, with $N_N$ interior nodes. Write $A^\mu$ in terms of two $\mu$-independent matrices $A_1, A_2$. Which entries of $A_1, A_2$ are non-zero?
3. A RB of dimension $N_{rb} = 2$ is built from the two snapshots $\mu_1 = 1$ and $\mu_1 = 10$ (orthonormalized). Detail what is computed offline and online, and count the online operations.
4. Compare with the cost of a direct HR solution (the matrix is tridiagonal). In which situations is the reduction worth it?
5. *(To go further)* Compute the exact solution and show that, for all $\mu_1$, $u(\cdot; \mu_1)$ belongs to a fixed space of dimension 3. Consequence for the singular values of a snapshot matrix?

### Hints

1. Multiply by $v \in H_0^1(0, 1)$, integrate by parts, then split $\int_0^1 \mu\, u' v'$ on the two sub-intervals: $\mu$ is
<!-- page 2 -->
constant on each of them.
2. Recall the element stiffness matrix of $P_1$ elements, $\frac{1}{h} \begin{pmatrix} 1 & -1 \\ -1 & 1 \end{pmatrix}$. $A_1$ is assembled with the elements of $(0, \frac{1}{2})$ only, $A_2$ with those of $(\frac{1}{2}, 1)$ only. Write them for $N_N = 5$ ($h = \frac{1}{6}$, the node $\frac{1}{2}$ is $x_3$).
3. Offline: everything which involves vectors of size $N_N$. Online, for a new $\mu_1$: only $2 \times 2$ matrices and 2-vectors. Count additions and multiplications.
4. A tridiagonal system is solved by the Thomas algorithm (Gaussian elimination without fill-in): how many operations? Is one HR solution expensive in 1D? And in 2D or 3D?
5. Introduce the flux $\sigma = \mu u'$: $\sigma' = -1$, hence $\sigma(x) = c - x$. Integrate on each sub-interval; the condition $u(1) = 0$ gives $c$ as a function of $\mu_1$. Then collect the terms in $c$, $1$ and $\frac{1}{\mu_1}$.
