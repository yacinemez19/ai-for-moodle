<!-- page 1 -->
PDE Model Reductions – ModIA – J. Monnier – 2026–2027

# Reading guide – session S1

## Reduced basis methods: principles

Before the session, read the extracted booklet of the session (file `S1-extracted-booklet.pdf`) (pages of the course book), about one hour, with the guiding questions below in mind. The session opens with a short quiz (10 minutes) on the indispensable parts. The answers to the guiding questions follow, after a page break: read them after the booklet.

- **Indispensable:** to be read carefully (the quiz is about these parts)
- **Optional:** context, examples; read if you have time
- **To go further:** for the curious, not required
- **Aa (light grey):** not part of this reading (exercises: done in class)

### Before the session: read the book (about 1 hour)

| Read | pages | What you must retain |
| --- | --- | --- |
| Introduction | p. 1 | why reduce (many-query, real time); the solution manifold; the offline–online strategy box; when does it pay off (Fig. I.4). Skim the two tables. |
| §1.1 The parametrized FE model | p. 5 | FE recalls: $A^\mu U_h = F^\mu$, orders of magnitude of $N_N$; the running example. The paragraph *Why does $u$ solve...* can be skipped. |
| §1.2–1.3 RB approximation, error | p. 7 | the reduced system $(B_{rb}^T A^\mu B_{rb}) U_{rb} = B_{rb}^T F^\mu$; Fig. 1.1; quasi-optimality (Proposition 1.2, read the 3-line proof). |
| §1.4 Offline–online | p. 8 | affine parametrization (Definition 1.3, Example 1.4); the cost table. Remark 1.5: just the idea. |
| §1.5 How small can a reduced space be? (optional) | p. 9 | Optional part, not in the quiz. The idea of the Kolmogorov width (Intuition, Fig. 1.2); diffusion vs transport (Fig. 1.3). |

**Prerequisites (FEM course):** Lax–Milgram, Céa’s lemma, $P_1$ stiffness matrix.

### Guiding questions: keep them in mind while reading

1. Why would one solve the same PDE many times, and why is model reduction possible at all?
2. How is the reduced system obtained from the FE system $A^\mu U_h = F^\mu$? What are the sizes of $B_{rb}$ and of $B_{rb}^T A^\mu B_{rb}$?
3. What does the quasi-optimality estimate (Proposition 1.2) say, and why does it reduce everything to the choice of $V_{rb}$?
4. What is an affine parametrization (see the running example), and why does it make the online cost independent of $N_N$?
5. *(Optional part)* What does the Kolmogorov $N$-width measure? Why is transport harder to reduce than diffusion?

<!-- page 2 -->
## Answers to the guiding questions

### 1. Why solve the same PDE many times? Why is reduction possible?

Many applications need the solution of a parametrized PDE for a large number of parameter values $\mu$, or in a very short time:

- optimization and design, calibration and data assimilation: $10^2$ to $10^4$ solutions;
- uncertainty quantification by Monte Carlo: $10^3$ to $10^6$ solutions;
- control, digital twins: a prediction in a few milliseconds.

A high-resolution (HR) finite element model has $N_N = 10^5$ to $10^8$ unknowns: far too expensive in these many-query or real-time contexts.

Reduction is possible because, when $\mu$ varies, the HR solutions $u_h(\mu)$ do not fill the space $V_h$ (of dimension $N_N$): they stay close to the solution manifold $\mathcal{M}_h = \{u_h(\mu), \mu \in \mathbf{P}\}$, a set of very small dimension (a surface for two parameters, Fig. I.3). A few well-chosen basis functions approximate all of them.

### 2. The reduced system and its size

Choose $N_{rb} \ll N_N$ functions $\xi_1, \dots, \xi_{N_{rb}} \in V_h$, and store their FE coordinates as the columns of $B_{rb} \in \mathcal{M}_{N_N \times N_{rb}}$. The RB solution is the Galerkin projection onto $V_{rb} = \operatorname{span}\{\xi_n\}$: the same variational problem, posed in $V_{rb}$.

Writing $U_h \approx B_{rb} U_{rb}$ and testing with the $\xi_n$ gives

$$\underbrace{B_{rb}^T A^\mu B_{rb}}_{R_\mu \in \mathcal{M}_{N_{rb}}} U_{rb} = \underbrace{B_{rb}^T F^\mu}_{\in \mathbb{R}^{N_{rb}}}.$$

$B_{rb}$ is $N_N \times N_{rb}$; $R_\mu$ is $N_{rb} \times N_{rb}$: small, but full (the $\xi_n$ are global functions), and invertible since it inherits the coercivity of $a$. The vector $B_{rb} U_{rb} \in \mathbb{R}^{N_N}$ gives the RB solution on the mesh.

### 3. Quasi-optimality

For all $\mu$,

$$\|u_h(\mu) - u_{rb}(\mu)\|_V \le \frac{\gamma(\mu)}{\alpha(\mu)} \inf_{v \in V_{rb}} \|u_h(\mu) - v\|_V.$$

It is Céa’s lemma, with $V_h$ replaced by $V_{rb} \subset V_h$ (Galerkin orthogonality, then coercivity and continuity).

Consequence: up to the constant $\gamma/\alpha$, the RB error is the best approximation error of $u_h(\mu)$ in $V_{rb}$. The reduced model is good for all $\mu$ if and only if $V_{rb}$ approximates well all the HR solutions: the whole question is the choice of a small space $V_{rb}$ (Chapter 2, POD). It is useless to make this error much smaller than the FE error.

<!-- page 3 -->
### 4. Affine parametrization and online cost

The problem is affinely parametrized if $a(\mu; u, v) = \sum_{q=1}^{Q_a} \theta_q(\mu)\, a_q(u, v)$ (and similarly for $l$), with scalar functions $\theta_q$ and forms $a_q$ independent of $\mu$; equivalently $A^\mu = \sum_q \theta_q(\mu) A_q$.

Running example:

$$a(\mu; u, v) = \mu_1 \int_{\Omega_1} \nabla u \cdot \nabla v + \mu_2 \int_{\Omega_2} \nabla u \cdot \nabla v + 1 \cdot \int_{\Omega} (\mathbf{b} \cdot \nabla u)\, v,$$

so $Q_a = 3$, $\theta(\mu) = (\mu_1, \mu_2, 1)$; $l(v) = \int_\Omega v$, $Q_l = 1$.

Then $B_{rb}^T A^\mu B_{rb} = \sum_q \theta_q(\mu) \left( B_{rb}^T A_q B_{rb} \right)$. The small matrices $B_{rb}^T A_q B_{rb}$ are computed once, offline (cost $\mathcal{O}(Q N_N N_{rb}^2)$). Online, for each new $\mu$: assemble $Q$ small matrices ($\mathcal{O}(Q N_{rb}^2)$) and solve the reduced system ($\mathcal{O}(N_{rb}^3)$): no operation of size $N_N$. Without an affine form, $A^\mu$ would have to be assembled for each $\mu$ (cost $\mathcal{O}(N_N)$), or approximated by EIM/DEIM. In the running example, the offline phase pays off after about 100 queries (Fig. I.4).

### 5. (Optional part) Kolmogorov width; diffusion versus transport

$$d_N(\mathcal{M}_h) = \inf_{\dim W_N = N} \sup_{u \in \mathcal{M}_h} \inf_{w \in W_N} \|u - w\|_V$$

is the best worst-case error that any linear space of dimension $N$ can achieve on the solution manifold: geometrically, the half-width of the thinnest slab around an $N$-dimensional subspace containing $\mathcal{M}_h$ (Fig. 1.2). Linear reduction is efficient if and only if $d_N$ decays fast.

- Diffusion-dominated problems, smooth dependence on $\mu$: the manifold is nearly “flat”, $d_N$ decays exponentially, a few modes are enough.
- Transport-dominated problems (fronts, travelling structures): translated pulses are almost orthogonal to each other, the manifold keeps turning towards new directions; for translated steps $d_N \sim c N^{-1/2}$. This is the Kolmogorov barrier: many modes are needed (Fig. 1.3).
