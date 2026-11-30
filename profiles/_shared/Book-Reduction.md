<!-- page 1 -->

# PDE Model Reductions

**Reduced bases (POD), hybrid POD–Neural Networks and Auto-Encoders**

[FIGURE page 1: contenu non extrait automatiquement]
*Left: high-resolution FE solution at four times (a crowd leaving a region, Chapter 3), $u_h(\mu; x, t)$, $\mu = (0.015, 1)$, $N_N = 6241$ ($t = 0.00, 0.17, 0.34, 0.50$). Right: the three first POD modes $\xi_k$ and their relative energies ($\lambda_1/\lambda_1 = 1$, $\lambda_2/\lambda_1 = 0.23$, $\lambda_3/\lambda_1 = 0.045$; reduced basis: $u_h \approx \sum_k \alpha_k(t; \mu)\,\xi_k(x)$; red / blue: positive / negative values); a few modes suffice to represent all the solutions.*

**Jérôme Monnier**  
Department of Applied Mathematics, INSA Toulouse  
ModIA program — Modélisation & Intelligence Artificielle  
Double degree INSA Toulouse & Toulouse INP – ENSEEIHT  
2026–2027

This edition has been prepared with the help of the AI assistant Claude (Anthropic), from the previous version of the lecture notes of J. Monnier (INSA Toulouse). All the content has been proofread and checked, except the solutions of the exercises, which will be checked along the course.

<!-- page 2 -->

<!-- page 3 -->

## Contents

- Notations and key equations — iii
- Introduction — 1
- **1 Reduced basis methods: principles** — 5
  - 1.1 The parametrized finite element model — 5
    - 1.1.1 The continuous problem — 5
    - 1.1.2 The high-resolution (HR) model — 6
    - 1.1.3 The running example: opinion dynamics — 6
  - 1.2 The reduced basis approximation — 7
  - 1.3 Error of the reduced solution — 8
  - 1.4 Offline–online decomposition — 8
  - 1.5 How small can a reduced space be? — 9
  - 1.6 Exercises — 10
- **2 The Proper Orthogonal Decomposition (POD)** — 13
  - 2.1 Recalls: SVD and best low-rank approximation — 13
  - 2.2 POD of a snapshot set — 14
  - 2.3 Choosing the dimension $N_{rb}$ — 15
  - 2.4 The POD-Galerkin algorithm — 15
  - 2.5 Application: opinion dynamics on a social network — 16
  - 2.6 Discussion — 17
  - 2.7 Exercises — 20
- **3 Non-intrusive and non-linear reductions** — 21
  - 3.1 Limits of the POD-Galerkin method — 21
  - 3.2 The POD–NN method — 22
  - 3.3 Applications — 24
    - 3.3.1 The running example: POD–NN versus POD-Galerkin — 24
    - 3.3.2 Crowd dynamics: a crowd leaving a region — 24
  - 3.4 Model reduction with auto-encoders — 25
    - 3.4.1 Auto-encoders — 25
    - 3.4.2 Linear auto-encoders and the POD — 26
    - 3.4.3 Reduction with auto-encoders — 26
  - 3.5 To go further: physics-aware hybrids — 27
  - 3.6 Synthesis — 28
  - 3.7 Exercises — 29
- Bibliography — 31
- Historical references — 33

<!-- page 4 -->

<!-- page 5 -->

## Notations and key equations

### Parametrized problem

| Notation | Description |
| --- | --- |
| $\Omega \subset \mathbb{R}^n$, $\mu \in \mathcal{P} \subset \mathbb{R}^d$ | space domain; parameter and parameter set ($d$ small) |
| $V$, $(\cdot, \cdot)_V$, $\|\cdot\|_V$ | energy space (e.g. $H_0^1(\Omega)$), its inner product and norm |
| $a(\mu; \cdot, \cdot)$, $l(\mu; \cdot)$ | bilinear and linear forms; $\alpha(\mu)$, $\gamma(\mu)$: coercivity and continuity constants |

### High-resolution (HR) FE model

| Notation | Description |
| --- | --- |
| $V_h = \mathrm{span}\,\Phi$ | FE space, $\Phi = (\varphi_i)_{1 \le i \le N_N}$, $N_N = \dim V_h$ (large) |
| $U_h \in \mathbb{R}^{N_N}$; $A^\mu$, $F^\mu$ | dof vector of $u_h(\mu)$; stiffness matrix and right-hand side |
| $N_h$ | SPD Gram matrix of the inner product used for the POD: $N_h = I$ (dof vectors), mass matrix ($L^2$) or stiffness matrix ($H^1$) |

### Reduced basis (RB) model

| Notation | Description |
| --- | --- |
| $V_{rb} = \mathrm{span}\,\Xi \subset V_h$ | reduced space, $\Xi = (\xi_n)_{1 \le n \le N_{rb}}$, $N_{rb} = \dim V_{rb} \ll N_N$ |
| $B_{rb} \in \mathcal{M}_{N_N \times N_{rb}}$ | coordinates of the RB vectors in $\Phi$: $\Xi = B_{rb}^T \Phi$ |
| $U_{rb} \in \mathbb{R}^{N_{rb}}$ | reduced coordinates: $u_{rb} = \Xi^T U_{rb}$, i.e. $U_h \approx B_{rb} U_{rb}$ |
| $A_q$, $\theta_q(\mu)$ | affine decomposition $A^\mu = \sum_{q=1}^Q \theta_q(\mu) A_q$ |

### Snapshots and POD

| Notation | Description |
| --- | --- |
| $\mathcal{P}^\delta = \{\mu_1, \dots, \mu_M\}$ | training sample; $u_{\mu,m}$: dof vector of $u_h(\mu_m)$ |
| $S \in \mathcal{M}_{N_N \times M}$ | snapshot matrix $(u_{\mu,1} \mid \cdots \mid u_{\mu,M})$ |
| $C$, $(\lambda_m, r_m)$ | correlation matrix $S^T N_h S \in \mathcal{M}_M$ and its eigenpairs, $\lambda_1 \ge \lambda_2 \ge \dots$; $\sigma_m = \sqrt{\lambda_m}$ |
| $\varepsilon_{\text{lost}}$ | energy fraction lost by the truncation (choice of $N_{rb}$) |

### Learning-based reductions

| Notation | Description |
| --- | --- |
| $\mathcal{N}(\mu)$ or $\mathcal{N}(\mu, t)$ | neural network predicting the reduced coordinates (POD–NN) |
| $F_E$, $F_D$, $G$ | encoder $\mathbb{R}^{N_N} \to \mathbb{R}^{N_{rb}}$, decoder $\mathbb{R}^{N_{rb}} \to \mathbb{R}^{N_N}$, regression $\mathbb{R}^d \to \mathbb{R}^{N_{rb}}$ (AE) |

**Acronyms.** AE: Auto-Encoder (LAE: linear AE) – BVP: Boundary Value Problem – DEIM / EIM: (Discrete) Empirical Interpolation Method – dof: degree of freedom – FE(M): Finite Element (Method) – FV: Finite Volume – HR: High Resolution (also called high fidelity) – ML: Machine Learning – MLP: Multi-Layer Perceptron – NN: Neural Network – PCA / pPCA: (probabilistic) Principal Component Analysis – PDE: Partial Differential Equation – POD: Proper Orthogonal Decomposition – POD–NN: POD + Neural Network method – RB: Reduced Basis – ROM: Reduced Order Model – SPD: Symmetric Positive Definite – SVD: Singular Value Decomposition.

<!-- page 6 -->

### Key equations

- **HR model:**
  $$a(\mu; u_h, v_h) = l(\mu; v_h) \quad \forall v_h \in V_h \iff A^\mu U_h = F^\mu$$
- **RB model:**
  $$\left(B_{rb}^T A^\mu B_{rb}\right) U_{rb} = B_{rb}^T F^\mu, \qquad U_h \approx B_{rb} U_{rb}$$
- **Quasi-optimality:**
  $$\|u_h(\mu) - u_{rb}(\mu)\|_V \le \frac{\gamma(\mu)}{\alpha(\mu)} \inf_{v \in V_{rb}} \|u_h(\mu) - v\|_V$$
- **Affine decomposition:**
  $$A^\mu = \sum_{q=1}^Q \theta_q(\mu) A_q \implies B_{rb}^T A^\mu B_{rb} = \sum_{q=1}^Q \theta_q(\mu) \left(B_{rb}^T A_q B_{rb}\right)$$
- **Eckart–Young:**
  $$\min_{\mathrm{rank}(B) \le k} \|A - B\|_F^2 = \sum_{i > k} \sigma_i^2(A)$$
- **POD modes:**
  $$C r_m = \lambda_m r_m, \qquad \xi_m = \lambda_m^{-1/2} S r_m, \qquad B_{rb} = (\xi_1 \mid \cdots \mid \xi_{N_{rb}})$$
- **POD error:**
  $$\sum_{m=1}^M \|u_{\mu,m} - B_{rb} B_{rb}^T N_h u_{\mu,m}\|_{N_h}^2 = \sum_{m > N_{rb}} \lambda_m \qquad (\text{optimal})$$
- **Choice of $N_{rb}$:**
  $$\left.\sum_{i \le N_{rb}} \lambda_i \middle/ \sum_{i \le M} \lambda_i \right. \ge 1 - \varepsilon_{\text{lost}}$$
- **POD–NN:**
  $$U_{rb}^\mu = \mathcal{N}(\mu) \approx B_{rb}^T N_h U_h^\mu$$
- **POD–NN error ($N_h = I$):**
  $$\|U_h^\mu - B_{rb} \mathcal{N}(\mu)\|^2 = \underbrace{\|U_h^\mu - B_{rb} B_{rb}^T U_h^\mu\|^2}_{\text{projection}} + \underbrace{\|B_{rb}^T U_h^\mu - \mathcal{N}(\mu)\|^2}_{\text{regression}}$$
- **Auto-Encoder:**
  $$\min_{W_E, W_D} \sum_m \|U_h^m - F_D(F_E(U_h^m))\|^2, \qquad U_h^\mu \approx F_D\big(G(\mu)\big)$$

### Key prerequisites

- **Variational formulations.** Weak form of an elliptic boundary value problem, coercivity and continuity of a bilinear form, Lax–Milgram theorem.
- **Finite elements.** Internal (Galerkin) approximation $V_h \subset V$, $\mathbb{P}_1$-Lagrange basis functions, assembly of the stiffness and mass matrices, the linear system $AU = F$, Céa's lemma and the a-priori error estimate in $h^k$.
- **Time-dependent problems.** Semi-discretization in space, mass matrix, implicit Euler ($\theta$-)scheme.
- **Linear algebra.** Orthogonal projection, symmetric eigenvalue problems, Singular Value Decomposition (recalled in Chapter 2).
- **Machine learning.** Multi-layer perceptron, loss function, training by stochastic gradient (Adam), training / validation / test sets; basic use of PyTorch.

<!-- page 7 -->

## Introduction

**Solving the same PDE many times.** Many applications require the solution of a parametrized PDE for a large number of parameter values $\mu$ (physical coefficients, boundary conditions, geometry, sources), or in a very short time:

| Application | Description | Typical cost |
| --- | --- | --- |
| optimization, design | find the best $\mu$: gradient or global search | $10^2$–$10^4$ solves |
| calibration, data assimilation | identify an uncertain $\mu$ from observations | $10^2$–$10^4$ solves |
| uncertainty quantification | propagate the distribution of $\mu$ (Monte Carlo) | $10^3$–$10^6$ solves |
| control, digital twin | predict in real time, on-board | ms per solve |

A high-resolution (HR) finite element model, with $N_N = 10^5$–$10^8$ unknowns, is far too expensive in these contexts. A reduced order model (ROM) replaces it by a model with a few unknowns, built once for all from a few HR solutions.

**One equation, many applications.** The methods of this course are illustrated on the advection–diffusion(–reaction) equation

$$\partial_t u \underbrace{- \operatorname{div}(\kappa \nabla u)}_{\text{diffusion}} + \underbrace{b \cdot \nabla u}_{\text{advection}} + \underbrace{c\, u}_{\text{reaction}} = f.$$

Diffusion models random motion at the microscopic scale, advection a transport by a velocity field (a drift), reaction a creation or a decay. This equation is ubiquitous:

| field | unknown $u$ | diffusion $\kappa$ / advection $b$ |
| --- | --- | --- |
| heat transfer | temperature | conductivity / fluid velocity |
| environment, hydrology | pollutant, sediment or solute concentration | turbulent dispersion / wind, current, Darcy velocity |
| ecology, epidemiology | population density, infected individuals | random motion / migration, travel flows |
| social sciences | crowd density, spread of an information or an opinion | individual mobility / collective drift (commuting, media) |
| finance | option price (Black–Scholes, in log-price) | volatility / interest rate |
| probability | density, mean exit time of a random walker | diffusion coefficient / drift |

It is also the building block of most non-linear transport models (Navier–Stokes, shallow water, chemotaxis, $\dots$).

**Non-dimensional form, Péclet number.** With a characteristic length $L$, a characteristic velocity $U = |b|$, the time scale $L/U$ and a constant diffusivity $\kappa$, the change of variables $x' = x/L$, $t' = tU/L$ gives (without reaction, $b' = b/U$)

$$\partial_{t'} u - \frac{1}{\mathrm{Pe}} \Delta' u + b' \cdot \nabla' u = f', \qquad \mathrm{Pe} = \frac{UL}{\kappa} = \frac{\text{advection}}{\text{diffusion}}.$$

<!-- page 8 -->

The Péclet number is the only parameter left: $\mathrm{Pe} \ll 1$, diffusion-dominated regime (smooth solutions); $\mathrm{Pe} \gg 1$, advection-dominated regime (fronts, boundary layers, transported structures; FEM course Section 3.3, stabilization). These two regimes are precisely the two regimes of model reduction: easy for diffusion, much harder for transport (Section 1.5).

**Running example: opinion dynamics on a social network.** The opinion of a user on two topics is a point $x$ of the opinion space $\Omega = (0, 1)^2$ ($x_1, x_2$: positions on the two topics). Exposed to the contents of the network, opinions fluctuate randomly (diffusion), with a volatility $\mu_1$ in the community $\Omega_1 = \{x_1 < \frac{1}{2}\}$ and $\mu_2$ in the community $\Omega_2 = \{x_1 > \frac{1}{2}\}$, while the recommendation algorithm induces a systematic drift towards the corner $(0, 0)$. A user whose opinion reaches the boundary of $\Omega$ holds an extreme opinion. The unknown is the mean polarization time

$$u(x) = \text{average time needed by a user of initial opinion } x \text{ to reach an extreme opinion}.$$

Hence $u = 0$ on the boundary, and $u$ is large for moderate opinions, upstream of the drift (Fig. I.2). This mean time solves a steady advection–diffusion equation (Section 1.1.3); drift–diffusion (Fokker–Planck) equations are classical models of opinion formation [15]. How does $u$ depend on the volatilities $\mu = (\mu_1, \mu_2)$?

*Historical note.* This equation comes from heat transfer: it is the heat equation of J. Fourier (1822), completed by a convection term, and heat transfer remains its most classical application. Our running example is, mathematically, the "thermal block" (temperature in a medium made of two materials), the standard benchmark of reduced basis methods.

[FIGURE page 8: contenu non extrait automatiquement]
**Figure I.1:** Mean polarization time (opinion dynamics, Section 1.1.3, two parameters): one query of the reduced model, compared with the HR finite element model (high resolution: $N_N = 9801$ unknowns; reduced basis: $N_{rb} = 10$ unknowns; difference: relative error $1.4\%$; cost of one query (online) comparing unknowns, time (s), memory (B) for HR vs. RB (online)). With 10 unknowns instead of 9801, the reduced basis (RB) solution is $\approx 3 \cdot 10^3$ times faster, needs $\approx 4 \cdot 10^2$ times less memory, and differs from the HR solution by $1.4\%$.

**Why is model reduction possible?** When the input parameter $\mu$ of the PDE varies, the solution $u_h(\mu)$ changes (Fig. I.2), but all the solutions remain close to a set of very small dimension in $V_h$, the *solution manifold*: a surface for two parameters, a curve for one parameter (Fig. I.3). A few well chosen basis functions suffice to approximate all of them.

<!-- page 9 -->

[FIGURE page 9: contenu non extrait automatiquement]
**Figure I.2:** Mean polarization time $u(\mu; x)$ over the opinion space $(x_1, x_2)$, for four values of the volatilities $\mu = (\mu_1, \mu_2)$ of the two communities ($\mu = (0.05, 1)$, $(1, 0.05)$, $(0.1, 0.1)$, $(1, 1)$; bright: long time before reaching an extreme opinion).

[FIGURE page 9: contenu non extrait automatiquement]
**Figure I.3:** The solution manifold $\{u_h(\mu), \mu \in \mathcal{P}\}$ seen through its three first POD coordinates $(u_h, \xi_1)_V, (u_h, \xi_2)_V, (u_h, \xi_3)_V$. Each point is the HR solution $u_h(\mu)$ ($N_N = 9801$ unknowns) for a different value of the parameter $\mu$. Left: opinion-dynamics model, $20 \times 20$ values of the volatilities $(\mu_1, \mu_2)$ of the two communities (diffusion: 2 parameters $\to$ a 2D surface in $V_h$; colour: $\mu_1$). Right: one-parameter variant where $\mu$ is the direction of the drift (the bias of the recommendation algorithm), 60 values (advection: 1 parameter (direction) $\to$ a curve in $V_h$).

### The offline–online strategy

- **OFFLINE (expensive, once):**
  sample $\mu_1, \dots, \mu_M$ in $\mathcal{P}$ $\longrightarrow$ $M$ HR solutions (snapshots $S$) $\longrightarrow$ reduced basis $B_{rb}$ (POD, Chapter 2) $\longrightarrow$ reduced operators $B_{rb}^T A_q B_{rb}$, $B_{rb}^T F_q$
- **ONLINE (cheap, for each new $\mu$):**
  new parameter $\mu$ $\longrightarrow$ assemble $\sum_q \theta_q(\mu) B_{rb}^T A_q B_{rb}$ $\longrightarrow$ solve a $N_{rb} \times N_{rb}$ system $\longrightarrow$ $u_{rb}(\mu)$, outputs, $U_h \approx B_{rb} U_{rb}$

The offline cost (a few HR solutions and a few linear algebra operations of size $N_N$) is paid once; the online cost does not depend on $N_N$. The reduced model pays off as soon as the number of queries is large enough (Fig. I.4).

<!-- page 10 -->

[FIGURE page 10: contenu non extrait automatiquement]
**Figure I.4:** Cumulative CPU time versus the number of queries, for the problem of Fig. I.1 (laptop, Python; break-even $\approx 110$ queries; high-resolution model only vs. reduced model: offline + online). Beyond about one hundred queries, the reduced model is cheaper, offline phase included.

**The methods of this course.** *(from physics-based (projection) to data-driven (learning))*

| POD-Galerkin | POD–NN | Auto-encoders |
| --- | --- | --- |
| linear space $V_{rb}$ | linear space $V_{rb}$ | non-linear manifold |
| Galerkin projection | coefficients learned by a NN | encoder / decoder NN |
| intrusive | non-intrusive | non-intrusive |
| HR model: FE (Galerkin) | HR model: any scheme (FE, FV, FD) | HR model: any scheme (FE, FV, FD) |
| Chapters 1–2, practical | Chapter 3, practical | Chapter 3 |

**Further reading.** Reduced basis methods: [13, 8, 4]; POD–neural network reduction applied to flood forecasting (2D shallow-water model): [1].

<!-- page 11 -->

# 1 Reduced basis methods: principles

### Objectives
- Identify the contexts requiring fast solutions of a parametrized FE model (many-query, real time).
- Write the reduced basis problem associated with a FE model, and its small linear system.
- Understand the offline/online strategy, and how an affine parametrization makes it efficient.

### Key points
- The HR finite element model is a large linear system $A^\mu U_h = F^\mu$ ($N_N$ unknowns). The RB model looks for $U_h \approx B_{rb} U_{rb}$, the $N_{rb} \ll N_N$ columns of $B_{rb}$ spanning the reduced space $V_{rb}$, and solves the small system $(B_{rb}^T A^\mu B_{rb}) U_{rb} = B_{rb}^T F^\mu$.
- Galerkin quasi-optimality: the RB error is controlled by the best approximation of $u_h(\mu)$ in $V_{rb}$; the whole question is the choice of $V_{rb}$.
- With an affine decomposition $A^\mu = \sum_q \theta_q(\mu) A_q$ ($A_q$ independent of $\mu$), the online cost does not depend on $N_N$.

## 1.1 The parametrized finite element model

### 1.1.1 The continuous problem

Let $V$ be a Hilbert space (typically $H_0^1(\Omega)$) and $\mathcal{P} \subset \mathbb{R}^d$ a set of parameters, $d$ small. For $\mu \in \mathcal{P}$, we consider

$$\text{find } u(\mu) \in V \text{ such that} \qquad a(\mu; u(\mu), v) = l(\mu; v) \qquad \forall v \in V, \tag{1.1.1}$$

with $a(\mu; \cdot, \cdot)$ bilinear, continuous and coercive on $V$ (constants $\gamma(\mu)$ and $\alpha(\mu) > 0$), and $l(\mu; \cdot)$ linear continuous. By the Lax–Milgram theorem, (1.1.1) is well posed for every $\mu$.

**Linear, or non-linear?** Two different maps are involved.
- For a fixed $\mu$, the map $u \mapsto a(\mu; u, \cdot)$, from $V$ to its dual $V'$, is linear: the PDE is linear in $u$.
- The parameter-to-solution map $\mu \mapsto u(\mu) \in V$ is non-linear, even when $a$ and $l$ depend linearly on $\mu$. For instance, at the discrete level (see below), if $A^\mu = \mu_1 A_1 + \mu_2 A_2$ and $F$ does not depend on $\mu$, then $U_h(\mu) = (\mu_1 A_1 + \mu_2 A_2)^{-1} F$ is a rational function of $\mu$; with one parameter, $A^\mu = \mu A_1$ gives $U_h(\mu) = \mu^{-1} A_1^{-1} F$.

Model reduction approximates this non-linear map $\mu \mapsto u(\mu)$, or more precisely its image, the set of all the solutions.

<!-- page 12 -->

### 1.1.2 The high-resolution (HR) model

Let $V_h = \mathrm{span}\,\Phi \subset V$ be a FE space, $\Phi = (\varphi_i)_{1 \le i \le N_N}$. The HR solution reads

$$u_h(\mu; x) = \sum_{i=1}^{N_N} u_i(\mu)\,\varphi_i(x), \qquad x \in \Omega,$$

the basis functions $\varphi_i$ depending on $x$ only and the degrees of freedom $u_i$ on $\mu$ only. Its dof vector $U_h(\mu) = (u_1(\mu), \dots, u_{N_N}(\mu))$ satisfies

$$a(\mu; u_h, v_h) = l(\mu; v_h) \quad \forall v_h \in V_h \iff A^\mu U_h = F^\mu, \qquad A_{ij}^\mu = a(\mu; \varphi_j, \varphi_i), \quad F_i^\mu = l(\mu; \varphi_i). \tag{1.1.2}$$

By Céa's lemma, $\|u(\mu) - u_h(\mu)\|_V \le \frac{\gamma}{\alpha} \inf_{v_h \in V_h} \|u(\mu) - v_h\|_V \le C h^k$ for a regular solution and $\mathbb{P}_k$ elements (FEM course, estimate (2.4.5)).

**Orders of magnitude.** To be accurate, $V_h$ must be large. With $10^p$ mesh points per space direction and $\Omega \subset \mathbb{R}^n$, $N_N \approx 10^{pn}$:

| | $n = 1$ | $n = 2$ | $n = 3$ |
| --- | --- | --- | --- |
| $10^2$ points per direction | $10^2$ | $10^4$ | $10^6$ |
| $10^3$ points per direction | $10^3$ | $10^6$ | $10^9$ |

(times the number of unknown fields, e.g. velocity components and pressure, and times the number $N_t$ of time steps for unsteady problems). Hence $N_N = 10^4$ to $10^8$ in practice for 2D and 3D models, and each solution of (1.1.2) is expensive.

### 1.1.3 The running example: opinion dynamics

The opinion of a user of a social network on two topics is a point of the opinion space $\Omega = (0, 1)^2 = \Omega_1 \cup \Omega_2$, $\Omega_1 = \{x_1 < \frac{1}{2}\}$ and $\Omega_2 = \{x_1 > \frac{1}{2}\}$ being two communities. The unknown is the mean polarization time

$$u(\mu; x) = \mathbb{E}[\tau_x],$$

where $\tau_x$ is the first time at which a user of initial opinion $x$ reaches $\partial\Omega$ (an extreme opinion). It solves the steady advection–diffusion problem

$$-\operatorname{div}(\kappa(\mu)\nabla u) + b \cdot \nabla u = 1 \text{ in } \Omega, \qquad u = 0 \text{ on } \partial\Omega, \tag{1.1.3}$$

with $\kappa = \mu_1$ in $\Omega_1$, $\kappa = \mu_2$ in $\Omega_2$, $\mu \in \mathcal{P} = [0.05, 1]^2$, and $b = (1, 1)$. Hence

$$a(\mu; u, v) = \mu_1 \int_{\Omega_1} \nabla u \cdot \nabla v + \mu_2 \int_{\Omega_2} \nabla u \cdot \nabla v + \int_\Omega (b \cdot \nabla u)\,v, \qquad l(v) = \int_\Omega v.$$

This model is used throughout the book and in the practicals (Fig. I.2). Its Péclet number $\mathrm{Pe} = |b|L/\kappa$ (with $L = 1$) ranges from $\sqrt{2} \approx 1.4$ to $\sqrt{2}/0.05 \approx 28$: from balanced to moderately advection-dominated regimes.

<!-- page 13 -->

**Modelling assumptions.**
- The opinion $X_t$ of a user evolves as a random walk (a Brownian motion) whose diffusivity, the volatility of the opinions, is constant in each community: $\mu_1$ in $\Omega_1$, $\mu_2$ in $\Omega_2$.
- The bias of the recommendation algorithm is modelled, for simplicity, by a constant drift velocity $-b$, the same for all users and all opinions; with $b = (1, 1)$, opinions drift towards the corner $(0, 0)$. This is an assumption of the example, not a general fact: a realistic bias depends on the opinion (e.g. it pushes each user towards the closest extreme), i.e. $b = b(x)$, and the equation remains an advection–diffusion equation.

**Why does $u$ solve (1.1.3)?** During a short time $\delta t$, the opinion of a user changes by

$$\delta X = -b\,\delta t + \sqrt{2\kappa\,\delta t}\,\xi, \qquad \xi \text{ a standard Gaussian vector}.$$

Its remaining mean time is then $u(x + \delta X)$, hence $u(x) = \delta t + \mathbb{E}[u(x + \delta X)]$. A second-order Taylor expansion, with $\mathbb{E}[\xi] = 0$ and $\mathbb{E}[\xi \xi^T] = I$, gives

$$u(x) = \delta t + u(x) - \delta t\, b \cdot \nabla u + \delta t\, \kappa \Delta u + o(\delta t), \qquad \text{i.e.} \qquad -\kappa \Delta u + b \cdot \nabla u = 1$$

in each community (Kolmogorov backward equation; note the sign: a drift $-b$ gives the term $+b \cdot \nabla u$). Finally $u = 0$ on $\partial\Omega$, since a user on the boundary already holds an extreme opinion.

**Other readings.** The same equation describes the temperature in a medium made of two materials: this is the "thermal block", the classical benchmark of reduced basis methods.

## 1.2 The reduced basis approximation

**Reduced space.** Let $\xi_1, \dots, \xi_{N_{rb}} \in V_h$ be $N_{rb} \ll N_N$ linearly independent functions, and

$$V_{rb} = \mathrm{span}\,\Xi \subset V_h, \qquad \Xi = (\xi_1, \dots, \xi_{N_{rb}}).$$

Their coordinates in the FE basis are stored column-wise in the matrix

$$B_{rb} = [\xi_1 \mid \cdots \mid \xi_{N_{rb}}] \in \mathcal{M}_{N_N \times N_{rb}}, \qquad \text{i.e.} \qquad \Xi = B_{rb}^T \Phi.$$

How to choose $V_{rb}$ is the subject of Chapter 2; here it is given.

**Galerkin projection.** The RB solution is defined by the same variational problem, posed in $V_{rb}$:

$$\text{find } u_{rb}(\mu) \in V_{rb} : \qquad a(\mu; u_{rb}, v_{rb}) = l(\mu; v_{rb}) \qquad \forall v_{rb} \in V_{rb}. \tag{1.2.1}$$

Writing $u_{rb} = \Xi^T U_{rb} = \Phi^T B_{rb} U_{rb}$ and testing with the $\xi_n$ gives the reduced system, of dimension $N_{rb}$:

$$R^\mu U_{rb} = f^\mu, \qquad R^\mu = B_{rb}^T A^\mu B_{rb} \in \mathcal{M}_{N_{rb}}, \qquad f^\mu = B_{rb}^T F^\mu \in \mathbb{R}^{N_{rb}}, \qquad U_h \approx B_{rb} U_{rb}. \tag{1.2.2}$$

$R^\mu$ is a small but full matrix; it inherits the coercivity of $a$, hence it is invertible. The vector $B_{rb} U_{rb} \in \mathbb{R}^{N_N}$ gives the RB solution on the FE mesh, e.g. for visualization.

**Remark 1.1.** If $B_{rb}$ has orthonormal columns, $B_{rb}^T U_h$ contains the coordinates of the orthogonal projection $\Pi_{rb} u_h$ of $u_h$ onto $V_{rb}$. In general $U_{rb} \neq B_{rb}^T U_h$: the Galerkin solution is not the projection of $u_h$, but it is almost as good, as shown below (Fig. 1.1).

<!-- page 14 -->

[FIGURE page 14: contenu non extrait automatiquement]
**Figure 1.1:** Geometric view of the RB solution ($V_{rb} = \mathrm{span}\,\Xi \subset V_h$, $0$, $u_h(\mu)$, $\Pi_{rb} u_h$, $u_{rb}(\mu)$; best approximation: $\|u_h - \Pi_{rb} u_h\|_V = \min_{v \in V_{rb}} \|u_h - v\|_V$; Galerkin error: $\|u_h - u_{rb}\|_V \le \frac{\gamma}{\alpha} \|u_h - \Pi_{rb} u_h\|_V$). $\Pi_{rb} u_h$ is the $V$-orthogonal projection of the HR solution onto $V_{rb}$ (best approximation); the Galerkin solution $u_{rb}$ is the projection for the bilinear form $a(\mu; \cdot, \cdot)$, which differs in general, but its error is at most $\gamma/\alpha$ times the best one (Proposition 1.2). For a symmetric form and the energy norm $\|v\|_\mu = a(\mu; v, v)^{1/2}$, both coincide (Exercise 1.1).

## 1.3 Error of the reduced solution

The error with respect to the exact solution splits into the FE error and the reduction error:

$$\|u(\mu) - u_{rb}(\mu)\|_V \le \underbrace{\|u(\mu) - u_h(\mu)\|_V}_{\text{FE error } = O(h^k)} + \underbrace{\|u_h(\mu) - u_{rb}(\mu)\|_V}_{\text{reduction error}}. \tag{1.3.1}$$

**Proposition 1.2 (Quasi-optimality of the RB solution).** *For all $\mu \in \mathcal{P}$,*

$$\|u_h(\mu) - u_{rb}(\mu)\|_V \le \frac{\gamma(\mu)}{\alpha(\mu)} \inf_{v_{rb} \in V_{rb}} \|u_h(\mu) - v_{rb}\|_V. \tag{1.3.2}$$

*Proof.* Since $V_{rb} \subset V_h$, subtracting (1.2.1) from (1.1.2) gives the Galerkin orthogonality $a(\mu; u_h - u_{rb}, w) = 0$ for all $w \in V_{rb}$. Then, for $v_{rb} \in V_{rb}$, $\alpha \|u_h - u_{rb}\|_V^2 \le a(\mu; u_h - u_{rb}, u_h - u_{rb}) = a(\mu; u_h - u_{rb}, u_h - v_{rb}) \le \gamma \|u_h - u_{rb}\|_V \|u_h - v_{rb}\|_V$. $\square$

This is Céa's lemma with $V_h$ replaced by $V_{rb}$. The reduced model is as good as the best approximation of $u_h(\mu)$ in $V_{rb}$: the whole question is to build a small space approximating well all the HR solutions. It is useless to have a reduction error much smaller than the FE error; in practice both are balanced.

## 1.4 Offline–online decomposition

The reduced system is small, but if $A^\mu$ has to be assembled for each $\mu$ before computing $B_{rb}^T A^\mu B_{rb}$, the online cost of (1.2.2) still grows with $N_N$ and little is gained. An affine parametrization is not required by the RB method, but it greatly facilitates its implementation: it makes the online cost independent of $N_N$.

**Definition 1.3 (Affine parametrization).** *The problem is affinely parametrized if*

$$a(\mu; u, v) = \sum_{q=1}^{Q_a} \theta_q^a(\mu)\, a_q(u, v), \qquad l(\mu; v) = \sum_{q=1}^{Q_l} \theta_q^l(\mu)\, l_q(v), \tag{1.4.1}$$

*with scalar functions $\theta_q$ and $\mu$-independent forms $a_q, l_q$. Equivalently, in discrete form,*

$$A^\mu = \sum_{q=1}^{Q_a} \theta_q^a(\mu)\, A_q, \qquad F^\mu = \sum_{q=1}^{Q_l} \theta_q^l(\mu)\, F_q, \qquad (A_q)_{ij} = a_q(\varphi_j, \varphi_i), \quad (F_q)_i = l_q(\varphi_i), \tag{1.4.2}$$

<!-- page 15 -->

*the matrices $A_q \in \mathcal{M}_{N_N}$ and vectors $F_q \in \mathbb{R}^{N_N}$ being independent of $\mu$.*

**Example 1.4 (An affine parametrization).** For the opinion-dynamics model (Section 1.1.3),

$$a(\mu; u, v) = \mu_1 \underbrace{\int_{\Omega_1} \nabla u \cdot \nabla v}_{a_1(u,v)} + \mu_2 \underbrace{\int_{\Omega_2} \nabla u \cdot \nabla v}_{a_2(u,v)} + 1 \cdot \underbrace{\int_\Omega (b \cdot \nabla u)\,v}_{a_3(u,v)}, \qquad l(v) = \int_\Omega v :$$

$Q_a = 3$, $\theta^a(\mu) = (\mu_1, \mu_2, 1)$, $Q_l = 1$. More generally, any coefficient which is piecewise constant on fixed sub-domains, with values given by the parameters, is affine.

**Remark 1.5 (Non-affine and non-linear problems).** For $\kappa(\mu; x) = e^{\mu x_1}$, i.e. $a(\mu; u, v) = \int_\Omega e^{\mu x_1} \nabla u \cdot \nabla v$, no decomposition (1.4.1) exists with $Q$ independent of the mesh: the functions $\mu \mapsto e^{\mu s}$, $s \in (0, 1)$, are linearly independent. An approximate affine decomposition is then built first: the Empirical Interpolation Method (EIM) and its discrete version (DEIM) give $\kappa(\mu; x) \approx \sum_{m=1}^{M_e} c_m(\mu) q_m(x)$ from interpolation at a few "magic points". These hyper-reduction techniques are also needed for non-linear PDEs [13]. Chapter 3 presents a non-intrusive alternative.

### Offline–online splitting

With $A^\mu = \sum_q \theta_q^a(\mu) A_q$ and $F^\mu = \sum_q \theta_q^l(\mu) F_q$:

$$B_{rb}^T A^\mu B_{rb} = \sum_{q=1}^{Q_a} \theta_q^a(\mu) \underbrace{B_{rb}^T A_q B_{rb}}_{\text{offline}}, \qquad B_{rb}^T F^\mu = \sum_{q=1}^{Q_l} \theta_q^l(\mu) \underbrace{B_{rb}^T F_q}_{\text{offline}}. \tag{1.4.3}$$

| Phase | Task | Cost |
| --- | --- | --- |
| **offline** | $M$ HR solutions (snapshots) | $M \times$ one HR solve |
| | reduced basis (POD, Chapter 2) | $O(N_N M^2 + M^3)$ |
| | $B_{rb}^T A_q B_{rb}$, $B_{rb}^T F_q$ | $O(Q N_N N_{rb}^2)$ |
| **online** | assembly of (1.4.3) | $O(Q N_{rb}^2)$ |
| | solution of the reduced system | $O(N_{rb}^3)$ |
| | (optional) $U_h \approx B_{rb} U_{rb}$ | $O(N_N N_{rb})$ |

The online cost is independent of $N_N$.

## 1.5 How small can a reduced space be?

**Definition 1.6 (Solution manifold, snapshots).** *The solution manifold is $\mathcal{M}_h = \{u_h(\mu), \mu \in \mathcal{P}\} \subset V_h$. Given a finite sample $\mathcal{P}^\delta = \{\mu_1, \dots, \mu_M\} \subset \mathcal{P}$, the HR solutions $u_h(\mu_m)$ are the snapshots; their dof vectors form the snapshot matrix $S = (u_{\mu,1} \mid \cdots \mid u_{\mu,M}) \in \mathcal{M}_{N_N \times M}$.*

The best accuracy that any $N$-dimensional linear space can reach on $\mathcal{M}_h$ is measured by the **Kolmogorov $N$-width**

$$d_N(\mathcal{M}_h) = \inf_{\dim W_N = N} \sup_{u \in \mathcal{M}_h} \inf_{w \in W_N} \|u - w\|_V. \tag{1.5.1}$$

**Intuition.** Read (1.5.1) from the inside out: $\inf_{w \in W_N}$ is the distance from $u$ to the subspace $W_N$; $\sup_u$ is the worst case over the manifold; $\inf_{W_N}$ selects the best subspace. Thus $d_N$ is the half-width of the thinnest "slab" around an $N$-dimensional subspace (through $0$) which contains the whole manifold (Fig. 1.2). A nearly flat manifold is well captured by a few directions; a

<!-- page 16 -->

manifold which keeps turning towards new directions is not. Translated narrow pulses are the extreme case: they are almost orthogonal to each other, like the unit vectors $e_1, \dots, e_M$, for which any $N$-dimensional space $W_N$ satisfies $\max_m \operatorname{dist}(e_m, W_N) \ge \sqrt{1 - N/M}$.

[FIGURE page 16: contenu non extrait automatiquement]
**Figure 1.2:** The Kolmogorov width, a geometric sketch for $N = 1$: the space $V_h$ is pictured as a plane and the manifold $\mathcal{M}_h = \{u_h(\mu)\}$ as a curve parametrized by $\mu \in [0, 1]$; the coloured dots are the solutions $u_h(\mu)$ for equally spaced values of $\mu$, from dark blue ($\mu = 0$) to yellow ($\mu = 1$). $d_1$ is the half-width of the thinnest band around a line $W_1$ through $0$ containing $\mathcal{M}_h$. Left: nearly flat manifold (diffusion-like), $d_1$ small, one mode is enough. Right: curved manifold (transport-like), the manifold turns, any line leaves some solutions far away: $d_1$ is large and more modes are needed.

Linear reduction (POD-Galerkin) is efficient if and only if $d_N$ decays fast:
- for elliptic and diffusion-dominated problems with a smooth (e.g. affine) dependence on $\mu$, $d_N$ decays exponentially: a few modes are enough;
- for transport-dominated problems (fronts, travelling structures), $d_N$ decays slowly: for the translated steps $u(\mu; x) = \mathbf{1}_{x < \mu}$ in $L^2(0, 1)$, $d_N \sim c N^{-1/2}$. This is the *Kolmogorov barrier* (Fig. 1.3).

### In a nutshell
- A RB model is the Galerkin projection of the HR model onto a small space $V_{rb} = \mathrm{span}\,\Xi$: $(B_{rb}^T A^\mu B_{rb}) U_{rb} = B_{rb}^T F^\mu$.
- Its error is quasi-optimal (1.3.2): everything relies on the choice of $V_{rb}$.
- An affine parametrization is not required but makes things easy: offline/online splitting, online cost independent of $N_N$ (otherwise: EIM/DEIM).
- Linear reduction works when the Kolmogorov width decays fast (diffusion), much less for transport.

## 1.6 Exercises

*Hints and solutions: see the exercise sheets.*

**Exercise 1.1 (Galerkin optimality of the RB solution).** Let $a(\mu; \cdot, \cdot)$ be bilinear, symmetric, continuous and coercive on $V$, and $\|v\|_\mu = a(\mu; v, v)^{1/2}$ the associated energy norm. Let $u_h(\mu) \in V_h$ be the HR solution and $u_{rb}(\mu) \in V_{rb}$ the RB solution, with $V_{rb} \subset V_h$.
1. Show that $a(\mu; u_h - u_{rb}, v_{rb}) = 0$ for all $v_{rb} \in V_{rb}$.
2. Deduce that $\|u_h - u_{rb}\|_\mu = \min_{v_{rb} \in V_{rb}} \|u_h - v_{rb}\|_\mu$.

<!-- page 17 -->

[FIGURE page 17: contenu non extrait automatiquement]
**Figure 1.3:** Top: singular values $\sigma_k/\sigma_1$ of 200 snapshots of a translated pulse (transport: $u(\mu; x) = g(x - \mu)$) and of a widening pulse (diffusion-like: $u(\mu; x) = g(x/\mu)$): the first decay very slowly. Bottom: POD eigenvalues $\lambda_k/\lambda_1$ for an advection-diffusion problem ($-0.05 \Delta u + b(\theta) \cdot \nabla u = 1$, parameter: direction $\theta$; $|b| = 0.5$ (global Péclet 10), $|b| = 2$ (global Péclet 40), $|b| = 5$ (global Péclet 100), $|b| = 10$ (global Péclet 200)) whose parameter is the direction of the advection; the stronger the advection, the slower the decay and the more modes are needed.

<!-- page 18 -->

3. Why is this property important in view of the construction of $V_{rb}$?

**Exercise 1.2 (A 1D thermal block).** On $\Omega = (0, 1)$ consider $-(\mu(x) u')' = 1$, $u(0) = u(1) = 0$, with $\mu(x) = 1$ on $(0, \frac{1}{2})$ and $\mu(x) = \mu_1$ on $(\frac{1}{2}, 1)$, $\mu_1 \in \mathcal{P} = [0.1, 10]$.
1. Write the weak form and show that it is affinely parametrized: give $Q_a$, $Q_l$, the functions $\theta_q$ and the forms $a_q, l_q$.
2. The problem is discretized by $\mathbb{P}_1$-Lagrange FE on a uniform mesh containing the node $x = \frac{1}{2}$, with $N_N$ interior nodes. Write $A^\mu$ in terms of two $\mu$-independent matrices $A_1, A_2$. Which entries of $A_1, A_2$ are non-zero?
3. A RB of dimension $N_{rb} = 2$ is built from the two snapshots $\mu_1 = 1$ and $\mu_1 = 10$ (orthonormalized). Detail what is computed offline and online, and count the online operations.
4. Compare with the cost of a direct HR solution (the matrix is tridiagonal). In which situations is the reduction worth it?
5. *(To go further)* Compute the exact solution and show that, for all $\mu_1$, $u(\cdot; \mu_1)$ belongs to a fixed space of dimension 3. Consequence for the singular values of a snapshot matrix?

<!-- page 19 -->

# 2 The Proper Orthogonal Decomposition (POD)

### Objectives
- Recall the SVD and the best low-rank approximation of a matrix (Schmidt–Eckart–Young).
- Build a POD basis from a set of snapshots, in the Euclidean, $L^2$ or energy inner product.
- Choose the dimension $N_{rb}$ and implement the complete POD-Galerkin algorithm.

### Key points
- Method of snapshots: eigenpairs of the small $M \times M$ matrix $C = S^T N_h S$, then $\xi_m = \lambda_m^{-1/2} S r_m$.
- The POD space is optimal for the snapshots, in the least-squares sense; moreover, the projection error of the snapshots equals the sum of the discarded eigenvalues, $\sum_{m > N_{rb}} \lambda_m$.
- The decay of the eigenvalues tells how many modes are needed; the energy criterion $1 - \varepsilon_{\text{lost}}$ gives a relative error $\approx \sqrt{\varepsilon_{\text{lost}}}$.

### A brief history
The POD has been rediscovered in several fields, under several names.
- Statistics and linear algebra: Principal Component Analysis [H1, H3]; best low-rank approximation of a matrix [H2, H4].
- Stochastic processes: Karhunen–Loève expansion [H5, H6].
- Fluid mechanics: J. L. Lumley introduces the POD to extract the coherent structures of turbulent flows [H7]; L. Sirovich proposes the method of snapshots [H9]; POD-Galerkin models of turbulence [H12].
- Parametrized PDEs: reduced basis methods in structural mechanics [H8]; certified reduced basis methods with a-posteriori error bounds in the 2000s [H13], together with the Empirical Interpolation Method [H14] and its discrete version DEIM [H16].

## 2.1 Recalls: SVD and best low-rank approximation

**Theorem 2.1 (Singular Value Decomposition).** *Any $A \in \mathcal{M}_{N \times M}$ (real) reads $A = L \Sigma R^T$ with $L = (l_1 \mid \cdots \mid l_N)$ and $R = (r_1 \mid \cdots \mid r_M)$ orthogonal, $\Sigma = \operatorname{diag}(\sigma_1, \dots, \sigma_D) \in \mathcal{M}_{N \times M}$, $D = \min(N, M)$, $\sigma_1 \ge \cdots \ge \sigma_D \ge 0$. Equivalently $A = \sum_{i=1}^r \sigma_i\, l_i r_i^T$, $r = \operatorname{rank}(A)$, with*

$$A r_i = \sigma_i l_i, \qquad A^T l_i = \sigma_i r_i, \qquad A^T A r_i = \sigma_i^2 r_i, \qquad A A^T l_i = \sigma_i^2 l_i. \tag{2.1.1}$$

<!-- page 20 -->

The $\sigma_i$ are the singular values, the $l_i$ (resp. $r_i$) the left (resp. right) singular vectors: the eigenvectors of $A A^T$ (resp. $A^T A$).

**Theorem 2.2 (Schmidt–Eckart–Young).** *For $k \le r$, the truncated SVD $A_k = \sum_{i=1}^k \sigma_i l_i r_i^T$ is a best rank-$k$ approximation of $A$ in the Frobenius norm:*

$$\|A - A_k\|_F^2 = \min_{\operatorname{rank}(B) \le k} \|A - B\|_F^2 = \sum_{i=k+1}^r \sigma_i^2. \tag{2.1.2}$$

In other words, the $k$ first left singular vectors span the $k$-dimensional space that best represents the columns of $A$ in the least-squares sense. This is exactly what the POD does with the snapshots; in statistics, the same tool is called the Principal Component Analysis (PCA).

## 2.2 POD of a snapshot set

**The problem.** Given the snapshots $u_{\mu,1}, \dots, u_{\mu,M}$ and an inner product $(u, v)_{N_h} = u^T N_h v$ on $\mathbb{R}^{N_N}$ ($N_h$ SPD, see below), we look for the $N_{rb}$-dimensional space minimizing the projection error of the snapshots:

$$\min_{B \in \mathcal{M}_{N_N \times N_{rb}},\; B^T N_h B = I} \sum_{m=1}^M \left\| u_{\mu,m} - B B^T N_h u_{\mu,m} \right\|_{N_h}^2, \tag{2.2.1}$$

$B B^T N_h$ being the $N_h$-orthogonal projector onto the range of $B$.

**Choice of the inner product.** $N_h = I$: Euclidean product of the dof vectors (simplest); $N_h = M_h$ the mass matrix: $L^2(\Omega)$ product; $N_h$ the stiffness matrix of $-\Delta + I$ (or of $-\Delta$ with Dirichlet conditions): $H^1$ (energy) product, consistent with the error estimate (1.3.2).

**Theorem 2.3 (POD).** *Let $C = S^T N_h S \in \mathcal{M}_M$ be the correlation matrix, $(\lambda_m, r_m)$ its eigenpairs, $\lambda_1 \ge \cdots \ge \lambda_M \ge 0$, $\|r_m\|_2 = 1$, and, for $\lambda_m > 0$,*

$$\xi_m = \frac{1}{\sqrt{\lambda_m}} S r_m \in \mathbb{R}^{N_N}, \qquad B_{rb} = (\xi_1 \mid \cdots \mid \xi_{N_{rb}}). \tag{2.2.2}$$

*The $\xi_m$ are $N_h$-orthonormal, $B_{rb}$ solves (2.2.1), and*

$$\sum_{m=1}^M \left\| u_{\mu,m} - B_{rb} B_{rb}^T N_h u_{\mu,m} \right\|_{N_h}^2 = \sum_{m=N_{rb}+1}^M \lambda_m. \tag{2.2.3}$$

*Sketch.* $\xi_k^T N_h \xi_l = (\lambda_k \lambda_l)^{-1/2} r_k^T C r_l = \delta_{kl}$. With the Cholesky factorization $N_h = L L^T$, (2.2.1) is the Euclidean problem for $\tilde{S} = L^T S$, whose SVD has right singular vectors $r_m$ and singular values $\sqrt{\lambda_m}$; apply Theorem 2.2 to $\tilde{S}$ (Exercise 2.4). $\square$

**Remark 2.4 (Method of snapshots).** Only the small $M \times M$ eigenvalue problem for $C$ is solved, not the $N_N \times N_N$ one for $S S^T N_h$: this is the *method of snapshots*. If the snapshots are nearly linearly dependent, the small eigenvalues are inaccurate; they are discarded anyway.

**Remark 2.5.** The POD space is optimal for the snapshots. For a new parameter, its quality depends on how well the sample $\mathcal{P}^\delta$ explores $\mathcal{P}$ (see Fig. 2.2, in the 2D parameter plane): grids are affordable for $d \le 2$ or $3$; random or Latin hypercube samples, or the greedy algorithm (Section 2.6), are used beyond.

<!-- page 21 -->

## 2.3 Choosing the dimension $N_{rb}$

**Why "energy"?** The eigenvalues measure the "energy" of each mode: $\lambda_m = \sum_{j=1}^M (\xi_m, u_{\mu,j})_{N_h}^2$ is the part of the snapshots captured by the mode $\xi_m$, and $\sum_{m=1}^M \lambda_m = \sum_{j=1}^M \|u_{\mu,j}\|_{N_h}^2$ is the total "energy" of the snapshot set. The word comes from turbulence [H7]: when the snapshots are velocity fields and $\|\cdot\| = \|\cdot\|_{L^2}$, $\frac{1}{2}\|u_{\mu,j}\|^2$ is the kinetic energy of the flow. It is kept for any field and any inner product.

**Energy criterion.** Given a tolerance $\varepsilon_{\text{lost}}$, $N_{rb}$ is the smallest integer such that

$$R(N_{rb}) = \left. \sum_{i=1}^{N_{rb}} \lambda_i \middle/ \sum_{i=1}^M \lambda_i \right. \ge 1 - \varepsilon_{\text{lost}}. \tag{2.3.1}$$

By (2.2.3), the relative projection error of the snapshots is then $\le \sqrt{\varepsilon_{\text{lost}}}$: an energy loss of $10^{-4}$ means a relative error of $1\%$. Typical values are $\varepsilon_{\text{lost}} = 10^{-4}$ to $10^{-8}$.

[FIGURE page 21: contenu non extrait automatiquement]
**Figure 2.1:** Opinion-dynamics model (Section 1.1.3), $M = 100$ snapshots, energy inner product. Top: exponential decay of the normalized eigenvalues $\lambda_k/\lambda_1$ and lost energy $1 - \sum_{k \le N_{rb}} \lambda_k / \sum_k \lambda_k$ and choice of $N_{rb}$ ($\varepsilon_{\text{lost}} = 10^{-4}: N_{rb} = 10$; $\varepsilon_{\text{lost}} = 10^{-6}: N_{rb} = 18$). Bottom: the four first POD modes $\xi_1, \xi_2, \xi_3, \xi_4$.

## 2.4 The POD-Galerkin algorithm

<!-- page 22 -->

**Algorithm 2.1 — POD-Galerkin reduced basis method**

*Offline phase (once; HR cost)*
1. Choose a sample $\mathcal{P}^\delta = \{\mu_1, \dots, \mu_M\} \subset \mathcal{P}$ (grid, random, Latin hypercube).
2. Compute the snapshots $u_{\mu,m}$ (HR solver) and $S = (u_{\mu,1} \mid \cdots \mid u_{\mu,M})$.
3. Build $C = S^T N_h S$; compute its eigenpairs $(\lambda_m, r_m)$, $\|r_m\|_2 = 1$.
4. Choose $N_{rb}$ by (2.3.1); set $\xi_m = \lambda_m^{-1/2} S r_m$, $B_{rb} = (\xi_1 \mid \cdots \mid \xi_{N_{rb}})$.
5. Compute and store the reduced operators $B_{rb}^T A_q B_{rb}$ and $B_{rb}^T F_q$.

*Online phase (for each new $\mu$; cost independent of $N_N$)*
6. Assemble $R^\mu = \sum_q \theta_q^a(\mu) B_{rb}^T A_q B_{rb}$ and $f^\mu = \sum_q \theta_q^l(\mu) B_{rb}^T F_q$.
7. Solve $R^\mu U_{rb} = f^\mu$ ($N_{rb} \times N_{rb}$, full).
8. If needed, reconstruct $U_h \approx B_{rb} U_{rb}$, or compute outputs directly from $U_{rb}$.

## 2.5 Application: opinion dynamics on a social network

We apply Algorithm 2.1 to the running example (Section 1.1.3).
- A 2D problem ($\Omega = (0, 1)^2$, $n = 2$): $\mathbb{P}_1$ FE on a uniform mesh with $\approx 10^2$ points per direction, hence $N_N = 99^2 = 9801 \approx 10^4$ unknowns.
- Only $d = 2$ parameters $\mu = (\mu_1, \mu_2) \in \mathcal{P} = [0.05, 1]^2$, the two volatilities: the parameter space can be sampled by a grid and visualized (Fig. 2.2).
- With $|b| = \sqrt{2}$ and $L = 1$, the local Péclet number $\mathrm{Pe} = |b|L/\mu_i$ ranges from $\approx 1.4$ ($\mu_i = 1$, diffusion-dominated) to $\approx 28$ ($\mu_i = 0.05$, advection matters): a moderately advective regime, still well handled by a linear RB (compare with Fig. 1.3).
- $M = 100$ snapshots on a log-uniform $10 \times 10$ grid, energy inner product, and $50$ random test parameters (this is the first practical).

<!-- page 23 -->

[FIGURE page 23: contenu non extrait automatiquement]
**Figure 2.2:** The parameter space $\mathcal{P} = [0.05, 1]^2$ (log scales), snapshot parameters (white dots) and relative RB error ($N_{rb} = 10$, colors, $\log_{10}$ scale) at $30 \times 30$ test parameters. Left: snapshots on a $10 \times 10$ grid covering $\mathcal{P}$: the error is small everywhere (max. $4\%$). Right: snapshots in the sub-region $[0.25, 1]^2$ only: the error is small there, but large outside (max. $27\%$). The POD space is optimal for the snapshots, not outside the sampled region.

[FIGURE page 23: contenu non extrait automatiquement]
**Figure 2.3:** Left: relative errors (energy norm) on the test set versus $N_{rb}$, for the RB solution (max, mean) and for the best approximation in $V_{rb}$ (projection, max, mean). Right: HR ($N_N = 9801$) and RB ($N_{rb} = 10$) solutions for a test parameter, and their difference $|u_h - u_{rb}|$.

- The errors decay exponentially with $N_{rb}$, like the eigenvalues: mean relative error $1.4\%$ (max. $4\%$) with 10 modes, $0.13\%$ (max. $0.4\%$) with 18 modes.
- The RB error is at most $1.7$ times the projection error: the constant $\gamma/\alpha$ of (1.3.2) is pessimistic.
- One online solution takes $\approx 2 \cdot 10^{-5}\text{ s}$ versus $\approx 3 \cdot 10^{-2}\text{ s}$ for the HR model; the offline phase ($\approx 4\text{ s}$) pays off after about 100 queries (Fig. I.4).

## 2.6 Discussion

**A Galerkin method, i.e. a FE-type framework.** The offline POD only uses the snapshots: they can be computed by any solver (FE, Finite Volumes, finite differences, a commercial code). The online phase, on the contrary, is a Galerkin projection: the RB solution is defined by the variational problem (1.2.1) posed in $V_{rb} \subset V_h$, exactly as the FE solution is defined in $V_h \subset V$.

<!-- page 24 -->

Everything relies on the weak form: the bilinear form $a(\mu; \cdot, \cdot)$, its affine decomposition, its coercivity (stability of the reduced system, quasi-optimality (1.3.2)).

*To go further.* The Galerkin principle (approximation in a finite-dimensional space, residual orthogonal to this space, or to another one for Petrov–Galerkin methods) is much more general than the FE method: spectral methods (global Fourier, Chebyshev or Legendre bases), discontinuous Galerkin (DG) methods (polynomials discontinuous across the cells, at the crossroads of FE and FV: the lowest-order DG scheme is a FV scheme), boundary element methods (Galerkin formulations of boundary integral equations, widely used in electromagnetism and acoustics), isogeometric analysis... Even the conjugate gradient method is a Galerkin projection onto Krylov spaces. The RB method is one more member of this family, with a global basis learnt from the snapshots.

**What about Finite Volume schemes?** A FV scheme is generally not formulated as a Galerkin method: there is no bilinear form, only a discrete (often non-linear) system $R^\mu(U_h) = 0$ expressing the balance of fluxes on each cell. Its reduction is less natural:
- one can still project the algebraic equations, $B_{rb}^T R^\mu(B_{rb} U_{rb}) = 0$ ("algebraic" Galerkin projection), but this requires the assembled operators of the code (intrusive), and the non-linear numerical fluxes must be evaluated on all the cells (hyper-reduction is needed);
- the properties which make the quality of a FV scheme are lost: the POD modes are global, so the local conservation of each cell is not preserved, and the projection of an upwind scheme may be unstable for advection-dominated problems (Petrov–Galerkin or least-squares projections are then preferred);
- the error analysis of Proposition 1.2 (coercivity, Céa) does not apply.

This is one of the motivations of the non-intrusive methods of Chapter 3, which only need the snapshots and apply to FV codes as well, e.g. to the shallow-water equations used in flood forecasting [1].

**Strengths.** Optimal space for the snapshots, with an error estimate in terms of the discarded eigenvalues; the offline phase only needs snapshots (any HR solver); very cheap and accurate online phase for affinely parametrized linear problems.

**Limitations.**
- The parameter dimension $d$ must be small: a grid with 10 values per parameter already requires $M = 10^d$ snapshots.
- The quality of $V_{rb}$ for new parameters depends on the sample $\mathcal{P}^\delta$.
- The online phase is intrusive: it needs the operators $A_q$ of the HR code, an affine decomposition (otherwise EIM/DEIM), and a linear problem (otherwise hyper-reduction); it is natural for FE (Galerkin) discretizations only.
- Transport-dominated problems require many modes (Kolmogorov barrier, Section 1.5).

**To go further: a certified error bound.** For linear coercive problems, the RB error can be bounded online, at a cost independent of $N_N$ [8]. Let $e(\mu) = u_h(\mu) - u_{rb}(\mu)$ and let $r(\mu)(v) = l(\mu; v) - a(\mu; u_{rb}(\mu), v) = a(\mu; e(\mu), v)$, $v \in V_h$, be the residual. Taking $v = e$, $\alpha(\mu)\|e\|_V^2 \le a(\mu; e, e) = r(\mu)(e) \le \|r(\mu)\|_{V'} \|e\|_V$, hence

<!-- page 25 -->

$$\|u_h(\mu) - u_{rb}(\mu)\|_V \le \Delta(\mu) = \frac{\|r(\mu)\|_{V'}}{\alpha_{LB}(\mu)}, \qquad 0 < \alpha_{LB}(\mu) \le \alpha(\mu), \tag{2.6.1}$$

and, since $\|r(\mu)\|_{V'} \le \gamma(\mu)\|e\|_V$, the effectivity satisfies $1 \le \Delta(\mu)/\|e(\mu)\|_V \le \gamma(\mu)/\alpha_{LB}(\mu)$: the bound is guaranteed, and not too pessimistic.
- *Computable online.* In matrix form, $\|r(\mu)\|_{V'}^2 = R^T N_h^{-1} R$ with $R = F^\mu - A^\mu B_{rb} U_{rb}$. By the affine decomposition, $R^T N_h^{-1} R$ is a sum of terms $\theta_q(\mu) \theta_{q'}(\mu)\, U_{rb}^T \left(B_{rb}^T A_q^T N_h^{-1} A_{q'} B_{rb}\right) U_{rb}$ (and similar terms with $F$), whose small matrices are computed offline: the online cost is $O(Q^2 N_{rb}^2)$.
- A lower bound of the coercivity constant is needed; in general it is computed offline (e.g. by the successive constraint method). For the running example it is free: $b$ being constant and $u = 0$ on $\partial\Omega$, $\int_\Omega (b \cdot \nabla u)\, u = \frac{1}{2} \int_\Omega b \cdot \nabla(u^2) = 0$, hence, with $\|u\|_V^2 = \int_\Omega |\nabla u|^2$ (the energy inner product of Section 2.5),

$$a(\mu; u, u) = \mu_1 \int_{\Omega_1} |\nabla u|^2 + \mu_2 \int_{\Omega_2} |\nabla u|^2 \ge \min(\mu_1, \mu_2)\, \|u\|_V^2, \qquad \alpha_{LB}(\mu) = \min(\mu_1, \mu_2).$$

- *Uses:* stopping criterion for $N_{rb}$, selection of the snapshots in the greedy algorithm below, and online decision: trust the RB solution, or call the HR model. This is what *certified* reduced basis methods mean. Non-intrusive methods (Chapter 3) offer no such guarantee.

[FIGURE page 25: contenu non extrait automatiquement]
**Figure 2.4:** Running example, bound (2.6.1) with $\alpha_{LB}(\mu) = \min(\mu_1, \mu_2)$. Left: bound $\Delta(\mu)$ and true error versus $N_{rb}$ (both divided by $\|u_h(\mu)\|_V$ for the plot; 50 test parameters, max and mean): the bound is always above the error and decays at the same rate. Right: effectivity $\Delta(\mu)/\|e(\mu)\|_V$ versus contrast $\max(\mu_1, \mu_2)/\min(\mu_1, \mu_2)$ for $N_{rb} = 10$, between $1$ and $3.7$ (mean $1.7$); it grows with the contrast of the coefficients, i.e. with $\gamma(\mu)/\alpha_{LB}(\mu)$.

**To go further: the greedy algorithm.** Instead of computing many snapshots and compressing them, the greedy algorithm builds $V_{rb}$ iteratively, one HR solution per iteration: given $V_{rb}^{(n)}$, find the parameter of a large training set where an a-posteriori error estimator $\eta_n(\mu)$ of the RB solution is maximal, compute the HR solution there and add it to the basis. For linear coercive problems, $\eta_n(\mu) = \Delta(\mu)$, the certified bound (2.6.1), cheap to evaluate online [8]; see also the a-posteriori estimators of the FEM course (Section 3.5).

<!-- page 26 -->

### In a nutshell
- POD: eigenpairs of the small correlation matrix $C = S^T N_h S$, modes $\xi_m = \lambda_m^{-1/2} S r_m$.
- Optimal for the snapshots: projection error $= \sum_{m > N_{rb}} \lambda_m$.
- $N_{rb}$ from the energy criterion; relative error $\approx \sqrt{\varepsilon_{\text{lost}}}$.
- POD-Galerkin = POD offline + Galerkin projection online; intrusive, efficient for affine linear problems with a few parameters.

## 2.7 Exercises

*Hints and solutions: see the exercise sheets.*

**Exercise 2.1 (POD by hand).** Consider the $M = 2$ snapshots $s_1 = (1, 1, 0)^T$, $s_2 = (1, 0, 1)^T$ in $\mathbb{R}^3$ (Euclidean inner product, $N_h = I$) and $S = (s_1 \mid s_2) \in \mathcal{M}_{3 \times 2}$.
1. Compute the correlation matrix $C = S^T S$, its eigenvalues $\lambda_k = \sigma_k^2$ and eigenvectors $r_k$.
2. Deduce the POD modes $\xi_k = \sigma_k^{-1} S r_k$ and check that they are orthonormal.
3. With $N_{rb} = 1$, compute the projection error $\sum_j \|s_j - \xi_1 \xi_1^T s_j\|^2$ and compare it with $\lambda_2$. Which fraction of the "energy" of the snapshots is captured?

**Exercise 2.2 (Projection error).** Let $S = L \Sigma R^T$ be a SVD of $S \in \mathcal{M}_{N_N \times M}$ with left singular vectors $(\xi_k)_k$, and $\Pi_N = \sum_{k=1}^N \xi_k \xi_k^T$. Show that

$$\sum_{j=1}^M \|s_j - \Pi_N s_j\|^2 = \|S - \Pi_N S\|_F^2 = \sum_{k > N} \sigma_k^2.$$

Compare with the Schmidt–Eckart–Young theorem.

**Exercise 2.3 (Choice of $N_{rb}$).** The eigenvalues of the correlation matrix are $\lambda_k = 10^{1-k}$, $k = 1, \dots, 6$.
1. Find the smallest $N_{rb}$ satisfying the energy criterion $\left.\sum_{k \le N_{rb}} \lambda_k \middle/ \sum_k \lambda_k \right. \ge 1 - \varepsilon_{\text{lost}}$, for $\varepsilon_{\text{lost}} = 10^{-3}$.
2. What is then the relative projection error $\|S - \Pi_{N_{rb}} S\|_F / \|S\|_F$? Comment.

**Exercise 2.4 (POD in the energy norm).** Let $N_h \in \mathcal{M}_{N_N}$ be symmetric positive definite and $(u, v)_{N_h} = u^T N_h v$. Let $(\lambda_k, r_k)$ be the eigenpairs of $C = S^T N_h S$, $\lambda_1 \ge \lambda_2 \ge \cdots > 0$, $\|r_k\|_2 = 1$, and $\xi_k = \lambda_k^{-1/2} S r_k$.
1. Show that the $\xi_k$ are $N_h$-orthonormal.
2. Using the Cholesky factorization $N_h = L L^T$, relate them to the SVD of $L^T S$.

<!-- page 27 -->

# 3 Non-intrusive and non-linear reductions

### Objectives
- Identify the limits of POD-Galerkin: intrusivity, non-linearity, transport phenomena.
- Build a non-intrusive POD–NN reduced model and analyse its error.
- Understand the link between Auto-Encoders and the POD, and when non-linear reductions are relevant.

### Key points
- POD–NN keeps the POD basis and learns the map $\mu$ (or $(\mu, t)$) $\mapsto B_{rb}^T N_h U_h$ with a neural network: no access to the FE operators is needed.
- Error of POD–NN $\le$ projection error (POD) $+$ regression error (NN).
- A regularized linear AE recovers the POD space; non-linear AEs approximate non-linear solution manifolds.

### A brief history
Combining reduced models and machine learning is recent, but builds on old ideas.
- Neural networks and PCA: a linear auto-encoder learns the principal subspace [H10]; non-linear auto-encoders as a "non-linear PCA" [H11]; deep auto-encoders for dimension reduction [H15].
- Non-intrusive reduced models: the POD coefficients are learned by regression, by a neural network (the POD–NN method [9]) or by Gaussian processes [H17].
- Non-linear manifolds: reduced models built on deep convolutional auto-encoders [H19, 7].
- Hybrid physics–AI: physical constraints enter the training (physics-informed neural networks [H18]), and error-aware POD–NN models are applied to real-world problems such as flood forecasting [1].

## 3.1 Limits of the POD-Galerkin method

**Intrusivity.** The online phase needs the operators $A_q, F_q$ of the HR code and its affine decomposition. Industrial or legacy codes rarely give access to them; Finite Volume codes provide no natural bilinear form to project.

**Non-linearity.** For a non-linear model $A^\mu(U_h) U_h = F^\mu$, the Galerkin reduced model reads

$$B_{rb}^T A^\mu(B_{rb} U_{rb}) B_{rb} U_{rb} = B_{rb}^T F^\mu. \tag{3.1.1}$$

At each Newton iteration, $A^\mu(B_{rb} U_{rb})$ must be evaluated on the $N_N$ degrees of freedom: the online cost depends on $N_N$ again, unless hyper-reduction (DEIM, ...) is used. The reduced

<!-- page 28 -->

non-linear problem may even be ill-posed.

**Transport.** The POD seeks a linear space. When the Kolmogorov width decays slowly (Section 1.5, Fig. 1.3), many modes are needed, whatever the way the coefficients are computed.

**Linear versus non-linear reduced representations.** POD-Galerkin (and POD–NN below) use a linear representation:

$$u_h(\mu) \approx \sum_{n=1}^{N_{rb}} \alpha_n(\mu)\,\xi_n,$$

where the $\xi_n$ are the POD modes (the RB basis, independent of $\mu$). The reduced coordinates $\alpha_n(\mu)$ may depend non-linearly on $\mu$, but $u_h(\mu)$ is a linear combination of fixed modes: the approximation set is the linear space $V_{rb}$ (a line, a plane, $\dots$). A non-linear representation reads

$$u_h(\mu) \approx F_D\big(z(\mu)\big), \qquad z \in \mathbb{R}^{N_{rb}},$$

with $F_D$ a non-linear map (e.g. the decoder of an auto-encoder, Section 3.4): the approximation set $\{F_D(z), z \in \mathbb{R}^{N_{rb}}\}$ is a curved manifold of dimension $N_{rb}$. Fig. 3.1 illustrates the difference on a toy example and on the translated pulse: a one-parameter family lies on a curve, which a linear space approximates poorly as soon as the curve "turns" in many directions.

[FIGURE page 28: contenu non extrait automatiquement]
**Figure 3.1:** Left and middle: 15 snapshots $u_h(\mu_m)$ on an arc of circle in $\mathbb{R}^2$ (one parameter, the angle). The best line (first POD mode, $V_{rb} = \mathrm{span}\{\xi_1\}$, linear: $u \approx \alpha_1(\mu)\,\xi_1$) leaves a $59\%$ error, whereas a curve (non-linear manifold $\{F_D(z); z \in \mathbb{R}\}$, $u \approx F_D(z(\mu))$, $z \in \mathbb{R}$, exact with 1 coordinate) contains all of them. Right: the same phenomenon in high dimension. The translated pulses of Fig. 1.3 (one parameter, the position) in their 3 first POD coordinates $(\alpha_1, \alpha_2, \alpha_3)$ form a curve which spreads in many directions of $\mathbb{R}^{N_N}$: its singular values decay slowly, while one non-linear coordinate would suffice (Fig. 3.6).

**Two answers.** The POD–NN method keeps the POD space but learns the reduced coefficients from the snapshots: it is non-intrusive and handles non-linear models and FV codes alike. Auto-encoders replace the linear space by a non-linear manifold learned from the snapshots, and may overcome the Kolmogorov barrier.

## 3.2 The POD–NN method

**Principle.** The method was introduced by Hesthaven and Ubbiali [9]. Let $B_{rb}$ be a POD basis built from the snapshots exactly as in Chapter 2 (this step only needs the HR solutions). Assume here $N_h = I$ (otherwise replace $B_{rb}^T$ by $B_{rb}^T N_h$). The coordinates of the projection of $U_h(\mu)$ onto $V_{rb}$ define a map

<!-- page 29 -->

$$\pi : \mu \in \mathcal{P} \longmapsto B_{rb}^T U_h(\mu) \in \mathbb{R}^{N_{rb}}, \tag{3.2.1}$$

known at the training parameters. A neural network $\mathcal{N}$ (e.g. a multi-layer perceptron) is trained to approximate it; online, the RB solution is simply $U_{rb}(\mu) = \mathcal{N}(\mu)$, and $U_h(\mu) \approx B_{rb} \mathcal{N}(\mu)$. No reduced system is solved.

[FIGURE page 29: contenu non extrait automatiquement]
**Figure 3.2:** The POD–NN method: the network maps the parameters (and time) to the coordinates in the POD basis; it is trained on the projections of the snapshots.
- *OFFLINE (training):* snapshots $U_h(\mu_m, t_n)$ $\xrightarrow{\text{POD} \to B_{rb}}$ targets $B_{rb}^T U_h(\mu_m, t_n)$ $\xrightarrow{\text{MSE loss (training)}}$ MLP $\mathcal{N}$.
- *ONLINE (evaluation):* $(\mu, t) \in \mathbb{R}^{d(+1)}$ $\xrightarrow{\text{MLP } \mathcal{N}}$ $\alpha = \mathcal{N}(\mu, t) \in \mathbb{R}^{N_{rb}}$ $\xrightarrow{\text{reconstruction}}$ $U_h \approx B_{rb} \alpha \in \mathbb{R}^{N_N}$.

**Algorithm 3.1 — POD–NN**

*Offline phase*
1. Sample $\mathcal{P}$ (training, validation and test sets); compute the HR solutions (any code, used as a black box); for unsteady problems keep all the time steps.
2. POD of the training snapshots: $B_{rb}$ (Algorithm 2.1, steps 3–4).
3. Training data: inputs $\mu_m$ (and $t_n$), outputs $\alpha_m = B_{rb}^T U_h(\mu_m, t_n)$; normalize both.
4. Train $\mathcal{N}$ (MSE loss, Adam); monitor the validation loss.

*Online phase*
$U_{rb} = \mathcal{N}(\mu, t)$, then $U_h \approx B_{rb} U_{rb}$: no HR solve, no equation.

**Proposition 3.1 (Error splitting).** *If $B_{rb}^T B_{rb} = I$,*

$$\|U_h(\mu) - B_{rb} \mathcal{N}(\mu)\|_2^2 = \underbrace{\|U_h(\mu) - B_{rb} B_{rb}^T U_h(\mu)\|_2^2}_{\text{projection error (POD)}} + \underbrace{\|B_{rb}^T U_h(\mu) - \mathcal{N}(\mu)\|_2^2}_{\text{regression error (NN)}}. \tag{3.2.2}$$

The first term is controlled by $N_{rb}$, the second by the training (Exercise 3.1). Increasing $N_{rb}$ is useless if the regression error dominates.

**Remark 3.2.** POD–NN is non-intrusive, identical for linear and non-linear PDEs, FE or FV codes, affine or not. The price: many snapshots are needed to train the network, there is no a-posteriori error estimate, and the reduced model satisfies no physical law (conservation, positivity) by construction.

*Enriched versions.* See e.g. the error-aware POD–NN of [1], or the addition of residual terms of the equation in the learning loss (a PINN-like idea, Section 3.5): on-going work of T.-V. Nguyen (PhD thesis, INSA–IMT Toulouse, supervisors J. Monnier and R. Bouclier; article in preparation).

<!-- page 30 -->

## 3.3 Applications

### 3.3.1 The running example: POD–NN versus POD-Galerkin

We come back to the opinion dynamics model (Section 1.1.3) with the data of Section 2.5: $M = 100$ snapshots on a $10 \times 10$ grid of $\mathcal{P} = [0.05, 1]^2$, POD in the energy norm, $50$ test parameters. The network (3 hidden layers of 64 neurons) maps the normalized $(\log \mu_1, \log \mu_2)$ to the $N_{rb}$ POD coefficients $B_{rb}^T N_h U_h(\mu)$; it is trained on the 100 snapshots only, without any access to the FE matrices.

[FIGURE page 30: contenu non extrait automatiquement]
**Figure 3.3:** Running example: mean relative test error (energy norm, $M = 100$ snapshots) versus $N_{rb}$ for POD-Galerkin (intrusive), POD–NN (non-intrusive) and the projection onto $V_{rb}$ (best approximation). POD–NN follows the projection error up to $N_{rb} \approx 12$, then saturates at the regression error of the network.

- Up to $N_{rb} \approx 12$ (error $\approx 0.7\%$), POD–NN is as accurate as POD-Galerkin, both being close to the projection error: the error is dominated by the truncation of the POD basis.
- Beyond, POD–NN saturates at $\approx 0.4$–$0.5\%$: the regression error of a network trained with 100 samples dominates (Proposition 3.1), while POD-Galerkin keeps converging ($0.08\%$ for $N_{rb} = 20$), because it solves the equation for each new $\mu$.
- For this linear, affine elliptic problem, POD-Galerkin is the method of choice.
- For a non-linear and/or non-affine problem, POD-Galerkin loses its main assets. Its online efficiency: the reduced operators must be re-assembled at a cost $O(N_N)$ for each $\mu$, unless hyper-reduction (EIM/DEIM) is used. Part of its accuracy guarantees: the hyper-reduction is itself learned from the snapshots, the error estimates are only local, and the reduced problem may be unstable. For both methods, the accuracy relies on how well the snapshots sample $\mathcal{P}$, which is a strong limitation when $d \gtrsim 10$. POD–NN, non-intrusive and with an online cost of one network evaluation whatever the PDE, then becomes the method to adopt, provided enough snapshots are available (see the unsteady example below and [1]).

### 3.3.2 Crowd dynamics: a crowd leaving a region

We keep the same advection–diffusion operator, now unsteady, and the unknown is a density. A group of individuals, initially gathered around $x_0 = (0.25, 0.25)$ (e.g. the audience of an event), spreads by random individual motion (mobility $\mu_1$) and moves collectively towards the north-east at speed $\mu_2$; individuals reaching the boundary leave the region. Their density

<!-- page 31 -->

$u(\mu; x, t)$ solves, on $\Omega = (0, 1)^2$, $t \in (0, 0.5)$,

$$\partial_t u - \mu_1 \Delta u + \mu_2\, b \cdot \nabla u = 0, \qquad u = 0 \text{ on } \partial\Omega, \qquad b = (1, 1)/\sqrt{2},$$

with a Gaussian initial density and $\mu \in [0.01, 0.05] \times [0.2, 1]$; $\mathbb{P}_1$ FE ($N_N = 6241$), implicit Euler, $50$ time steps. Training: $40$ parameters $\times$ $50$ time steps; POD in $L^2$, $N_{rb} = 10$ ($\varepsilon_{\text{lost}} = 10^{-4}$); MLP with 3 hidden layers of 64 neurons, inputs $(\mu_1, \mu_2, t)$ (this is the second practical).

[FIGURE page 31: contenu non extrait automatiquement]
**Figure 3.4:** Left: HR and POD–NN ($N_{rb} = 10$) solutions for a test parameter at two times ($t = 0.05$ and $t = 0.50$), and their difference $|\text{error}|$. Right: relative $L^2$ errors on the test set versus time $t \in [0, 0.5]$: POD–NN (mean over test set, band: min–max), POD-Galerkin (mean), and projection onto $V_{rb}$ (mean).

The mean relative error of POD–NN ($1.2\%$) is close to the projection error ($1.0\%$) and to the POD-Galerkin error ($1.2\%$): the network has learned the reduced coefficients accurately, without any access to the FE operators. One online evaluation (the whole trajectory) takes $\approx 2\text{ ms}$. The same approach, enriched with an error estimator, has been applied to the 2D shallow-water equations for real-time flood forecasting, for example [1].

## 3.4 Model reduction with auto-encoders

### 3.4.1 Auto-encoders

An auto-encoder (AE) is a neural network trained to reproduce its input through a low-dimensional latent space: an encoder $F_E : \mathbb{R}^{N_N} \to \mathbb{R}^{N_{rb}}$ followed by a decoder $F_D : \mathbb{R}^{N_{rb}} \to \mathbb{R}^{N_N}$, with parameters $(W_E, W_D)$ trained on the snapshots:

$$\min_{W_E, W_D} \sum_{m=1}^M \left\| U_h^m - F_D\big(W_D; F_E(W_E; U_h^m)\big) \right\|_2^2. \tag{3.4.1}$$

The decoder image $\{F_D(z), z \in \mathbb{R}^{N_{rb}}\}$ is a non-linear manifold of dimension $N_{rb}$ in $\mathbb{R}^{N_N}$. For fields on a mesh, the encoder is often convolutional (down-sampling) and the decoder transposed-convolutional (up-sampling).

<!-- page 32 -->

[FIGURE page 32: contenu non extrait automatiquement]
**Figure 3.5:** An auto-encoder ($U_h \in \mathbb{R}^{N_N} \xrightarrow{\text{encoder } F_E} z \text{ (latent } \mathbb{R}^{N_{rb}}\text{)} \xrightarrow{\text{decoder } F_D} \widehat{U}_h \in \mathbb{R}^{N_N}$, with regression $G : \mu \mapsto z$). For model reduction, a regression network $G$ predicts the latent coordinates from the parameters; online, $U_h(\mu) \approx F_D(G(\mu))$.

### 3.4.2 Linear auto-encoders and the POD

A linear AE has one linear layer in each part, without activation: $F_E(U) = W_1 U$, $F_D(z) = W_2 z$, $W_1 \in \mathcal{M}_{N_{rb} \times N_N}$, $W_2 \in \mathcal{M}_{N_N \times N_{rb}}$, and the loss is $\|S - W_2 W_1 S\|_F^2$. By Theorem 2.2, its minimum is reached when $W_2 W_1$ is the projector onto the $N_{rb}$ first POD modes: a linear AE learns the POD space. With an $L^2$ regularization, more is true.

**Theorem 3.3 ([10]).** *Consider $\mathcal{L}_\lambda(W_1, W_2) = \|S - W_2 W_1 S\|_F^2 + \lambda(\|W_1\|_F^2 + \|W_2\|_F^2)$. At any critical point, $W_1 = W_2^T$. At the global minima, the left singular vectors of the decoder $W_2$ are the first left singular vectors of $S$ (the POD modes, for the singular values larger than $\sqrt{\lambda}$).*

In practice, gradient-based training recovers the leading modes quickly and the low-energy ones very slowly [2] (practical, bonus question).

**Comment.** This result is elegant: the POD, i.e. the SVD, is exactly what the simplest auto-encoder learns, which places the AE in the continuity of the previous chapters and suggests that a non-linear AE, rich enough to contain the linear one, should do at least as well as the POD, provided the training succeeds. In practice, however, a linear AE is of no use for model reduction: it recovers the POD space at a much higher cost (and only slowly for the low-energy modes), whereas the SVD gives it directly and exactly. Auto-encoders are used precisely for their non-linear approximation capacities: deep architectures with non-linear activations (ReLU, ELU, ...), convolutional layers, etc., which can represent curved manifolds and overcome the Kolmogorov barrier (Fig. 3.1).

### 3.4.3 Reduction with auto-encoders

**Algorithm 3.2 — Auto-encoder reduced model**

Following e.g. [7].

*Offline phase*
1. Compute the snapshots $U_h^m = U_h(\mu_m)$ (many: training a deep AE is data-hungry).
2. Train the AE (3.4.1); the latent coordinates of the snapshots are $z_m = F_E(U_h^m)$.
3. Train a regression network $G : \mathbb{R}^d \to \mathbb{R}^{N_{rb}}$ on the pairs $(\mu_m, z_m)$.

*Online phase*
$z = G(\mu)$, then $U_h(\mu) \approx F_D(z)$. The encoder is used offline only.

<!-- page 33 -->

[FIGURE page 33: contenu non extrait automatiquement]
**Figure 3.6:** Translated pulse of Fig. 1.3 (200 snapshots). Left: relative reconstruction error of the POD (linear space) and of a small dense auto-encoder (non-linear) versus the reduced dimension $N_{rb} \in \{1, \dots, 8\}$. Right: with 2 latent coordinates, the AE reproduces a snapshot, the POD ($N_{rb} = 2$) cannot.

Since the family is described by a single parameter (the position), a non-linear manifold of dimension 1 or 2 suffices, whereas the POD error is still close to $50\%$ with 8 modes (Fig. 3.6): auto-encoders may overcome the Kolmogorov barrier. The price is a costly and delicate training, the absence of error estimates and of physical guarantees; adding physical constraints in the training (physics-informed ML) is an active research topic.

## 3.5 To go further: physics-aware hybrids

POD–NN and auto-encoders are purely data-driven: the PDE is only used to compute the snapshots. Online, nothing ensures that the prediction satisfies the equation, and the error can only be assessed empirically, on test sets. Several approaches re-inject the physics.

**Projecting the PDE onto the learned manifold.** Keep the decoder, $U_h \approx F_D(z)$, but compute $z(\mu)$ by solving the equations, by Galerkin projection or by minimizing the residual, $\min_z \|A^\mu F_D(z) - F^\mu\|$ (manifold Galerkin / LSPG [11]). This is intrusive and requires hyper-reduction to be fast online, but the HR residual gives an error indicator.

**Physics in the loss function.** Train the network with a data term plus a residual term [6],

$$\mathcal{L} = \sum_m \left\| U_h^m - \widehat{U}(\mu_m) \right\|^2 + \lambda \sum_{\mu \in \mathcal{P}_{\text{res}}} \left\| A^\mu \widehat{U}(\mu) - F^\mu \right\|_*^2, \qquad \widehat{U}(\mu) = B_{rb} \mathcal{N}(\mu) \text{ or } F_D(G(\mu)),$$

This is in the spirit of physics-informed neural networks (PINNs). The residual can be evaluated at parameters $\mathcal{P}_{\text{res}}$ without snapshots (fewer HR solutions), and is cheap for affine problems (see also Remark 3.2). The choice of the weight $\lambda$ and of the norm $\|\cdot\|_*$ (a dual norm) is delicate, as for PINNs.

**Structured reduced models.** Quadratic manifolds, $U_h \approx V q + W (q \otimes q)$, a minimal and interpretable non-linear representation [3]; operator inference, which learns reduced operators with the polynomial structure dictated by the PDE [12]; sparse latent dynamics (SINDy auto-encoders [5]); auto-encoders preserving conservation or symplecticity.

**Physics in the geometry.** For transport, shift or register the snapshots along the characteristics before the POD (shifted POD [14], registration methods): the translated pulses then collapse onto a few modes.

<!-- page 34 -->

In all cases, the equation acts both as a regularization (fewer data, better extrapolation) and as a control (the residual measures the quality of a prediction).

## 3.6 Synthesis

| | POD-Galerkin | POD–NN | Auto-encoder |
| --- | --- | --- | --- |
| **approximation set** | linear space | linear space | non-linear manifold |
| **reduced coefficients** | reduced system (Galerkin) | regression (NN) | latent regression + decoder |
| **HR scheme** | FE (Galerkin) | any: FE, FV, FD | any: FE, FV, FD |
| **access to the HR code** | intrusive | snapshots only | snapshots only |
| **non-linear PDE** | delicate: hyper-reduction (EIM/DEIM), stability not guaranteed | yes | yes |
| **transport-dominated** | many modes | many modes | few latent coordinates in principle; training delicate |
| **offline cost** | snapshots + SVD | snapshots + SVD + NN training | snapshots + AE and regression training (larger, more snapshots) |
| **online cost** | $O(Q N_{rb}^2 + N_{rb}^3)$ | one NN evaluation | one NN evaluation |
| **error control** | a-priori, certified a-posteriori: linear (coercive, affine) problems; limited otherwise | empirical (test sets) | empirical (test sets) |
| **PDE used online** | yes: reduced equations solved for each $\mu$ | no: physics through the snapshots only (unless residual loss) | no: idem (unless residual loss or manifold Galerkin/LSPG) |

**Software.** Open-source Python libraries implement these methods, e.g. RBniCS[^1] (on top of FEniCS), pyMOR[^2] and EZyRB[^3] (non-intrusive POD-based methods). The practicals of this course use only numpy, scipy and PyTorch, to see every step.

[^1]: https://www.rbnicsproject.org
[^2]: https://pymor.org
[^3]: https://github.com/mathLab/EZyRB

<!-- page 35 -->

### In a nutshell
- POD-Galerkin is intrusive and limited to (affine) linear problems unless hyper-reduction is used.
- POD-Galerkin is a Galerkin projection: it is natural for FE (variational) discretizations, but not for Finite Volume schemes (no bilinear form, loss of local conservation and of upwind stability).
- POD–NN learns $\mu$ (or $(\mu, t)$) $\mapsto B_{rb}^T U_h$: non-intrusive; error $=$ projection $+$ regression. It only needs snapshots, hence applies equally to FE, FV or finite-difference codes, used as black boxes.
- A (regularized) linear AE recovers the POD space; non-linear AEs learn non-linear manifolds and can beat the POD on transport problems.
- Physics-aware hybrids (projection onto the learned manifold, residual losses, structured models) re-inject the equation: better extrapolation, fewer data, error control. These are more complex approaches, still evolving: active research topics.

## 3.7 Exercises

*Hints and solutions: see the exercise sheets.*

**Exercise 3.1 (Error of the POD–NN method).** Let $B_{rb} \in \mathcal{M}_{N_N \times N_{rb}}$ with $B_{rb}^T B_{rb} = I$ (Euclidean case), $U_h^\mu$ the HR solution and $\mathcal{N}(\mu) \in \mathbb{R}^{N_{rb}}$ the output of the trained network.
1. Show that $\|B_{rb} v\|_2 = \|v\|_2$ for all $v \in \mathbb{R}^{N_{rb}}$.
2. Show that $\|U_h^\mu - B_{rb} \mathcal{N}(\mu)\|_2^2 = \|U_h^\mu - B_{rb} B_{rb}^T U_h^\mu\|_2^2 + \|B_{rb}^T U_h^\mu - \mathcal{N}(\mu)\|_2^2$.
3. In the crowd dynamics example (Section 3.3.2), the projection error is $1.0\%$ and the POD–NN error $1.2\%$. Is it worth increasing $N_{rb}$? Improving the training?

<!-- page 36 -->

<!-- page 37 -->

## Bibliography

- **[1]** Mustapha Allabou, Robin Bouclier, Pierre-André Garambois, and Jérôme Monnier. Reduction of the shallow water system by an error aware POD-neural network method: Application to floodplain dynamics. *Computer Methods in Applied Mechanics and Engineering*, 428:117094, 2024.
- **[2]** Xuchan Bao, James Lucas, Sushant Sachdeva, and Roger Grosse. Regularized linear autoencoders recover the principal components, eventually. In *Advances in Neural Information Processing Systems (NeurIPS)*, volume 33, 2020.
- **[3]** J. Barnett and C. Farhat. Quadratic approximation manifold for mitigating the Kolmogorov barrier in nonlinear projection-based model order reduction. *Journal of Computational Physics*, 464:111348, 2022.
- **[4]** Peter Benner, Wil Schilders, Stefano Grivet-Talocia, Alfio Quarteroni, Gianluigi Rozza, and Luís Miguel Silveira. *Model Order Reduction: Volume 2: Snapshot-Based Methods and Algorithms*. De Gruyter, 2020.
- **[5]** K. Champion, B. Lusch, J. N. Kutz, and S. L. Brunton. Data-driven discovery of coordinates and governing equations. *Proceedings of the National Academy of Sciences*, 116(45):22445–22451, 2019.
- **[6]** W. Chen, Q. Wang, J. S. Hesthaven, and C. Zhang. Physics-informed machine learning for reduced-order modeling of nonlinear problems. *Journal of Computational Physics*, 446:110666, 2021.
- **[7]** Stefania Fresca, Luca Dede', and Andrea Manzoni. A comprehensive deep learning-based approach to reduced order modeling of nonlinear time-dependent parametrized PDEs. *Journal of Scientific Computing*, 87(2):61, 2021.
- **[8]** Jan S Hesthaven, Gianluigi Rozza, Benjamin Stamm, et al. *Certified reduced basis methods for parametrized partial differential equations*. Springer, 2016.
- **[9]** Jan S. Hesthaven and Stefano Ubbiali. Non-intrusive reduced order modeling of nonlinear problems using neural networks. *Journal of Computational Physics*, 363:55–78, 2018.
- **[10]** Daniel Kunin, Jonathan Bloom, Aleksandrina Goeva, and Cotton Seed. Loss landscapes of regularized linear autoencoders. In *Proceedings of the 36th International Conference on Machine Learning (ICML)*, volume 97 of PMLR, pages 3560–3569, 2019.
- **[11]** K. Lee and K. T. Carlberg. Model reduction of dynamical systems on nonlinear manifolds using deep convolutional autoencoders. *Journal of Computational Physics*, 404:108973, 2020.
- **[12]** B. Peherstorfer and K. Willcox. Data-driven operator inference for nonintrusive projection-based model reduction. *Computer Methods in Applied Mechanics and Engineering*, 306:196–215, 2016.
- **[13]** Alfio Quarteroni, Andrea Manzoni, and Federico Negri. *Reduced basis methods for partial differential equations: an introduction*, volume 92. Springer, 2015.

<!-- page 38 -->

- **[14]** J. Reiss, P. Schulze, J. Sesterhenn, and V. Mehrmann. The shifted proper orthogonal decomposition: a mode decomposition for multiple transport phenomena. *SIAM Journal on Scientific Computing*, 40(3):A1322–A1344, 2018.
- **[15]** Giuseppe Toscani. Kinetic models of opinion formation. *Communications in Mathematical Sciences*, 4(3):481–496, 2006.

<!-- page 39 -->

## Historical references

- **[H1]** K. Pearson. On lines and planes of closest fit to systems of points in space. *Philosophical Magazine*, 2(11):559–572, 1901.
- **[H2]** E. Schmidt. Zur Theorie der linearen und nichtlinearen Integralgleichungen. *Mathematische Annalen*, 63:433–476, 1907.
- **[H3]** H. Hotelling. Analysis of a complex of statistical variables into principal components. *Journal of Educational Psychology*, 24:417–441, 1933.
- **[H4]** C. Eckart and G. Young. The approximation of one matrix by another of lower rank. *Psychometrika*, 1(3):211–218, 1936.
- **[H5]** M. Loève. Fonctions aléatoires du second ordre. *Comptes Rendus de l'Académie des Sciences*, 220, 1945.
- **[H6]** K. Karhunen. Zur Spektraltheorie stochastischer Prozesse. *Annales Academiae Scientiarum Fennicae*, Ser. A1, 34, 1946.
- **[H7]** J. L. Lumley. The structure of inhomogeneous turbulent flows. In *Atmospheric Turbulence and Radio Wave Propagation*, A. M. Yaglom and V. I. Tatarski (eds.), Nauka, Moscow, 166–178, 1967.
- **[H8]** A. K. Noor and J. M. Peters. Reduced basis technique for nonlinear analysis of structures. *AIAA Journal*, 18(4):455–462, 1980.
- **[H9]** L. Sirovich. Turbulence and the dynamics of coherent structures, Parts I–III. *Quarterly of Applied Mathematics*, 45(3):561–590, 1987.
- **[H10]** P. Baldi and K. Hornik. Neural networks and principal component analysis: learning from examples without local minima. *Neural Networks*, 2(1):53–58, 1989.
- **[H11]** M. A. Kramer. Nonlinear principal component analysis using autoassociative neural networks. *AIChE Journal*, 37(2):233–243, 1991.
- **[H12]** P. Holmes, J. L. Lumley and G. Berkooz. *Turbulence, Coherent Structures, Dynamical Systems and Symmetry*. Cambridge University Press, 1996.
- **[H13]** C. Prud'homme, D. V. Rovas, K. Veroy, L. Machiels, Y. Maday, A. T. Patera and G. Turinici. Reliable real-time solution of parametrized partial differential equations: reduced-basis output bound methods. *Journal of Fluids Engineering*, 124(1):70–80, 2002.
- **[H14]** M. Barrault, Y. Maday, N. C. Nguyen and A. T. Patera. An "empirical interpolation" method: application to efficient reduced-basis discretization of partial differential equations. *Comptes Rendus Mathématique*, 339(9):667–672, 2004.
- **[H15]** G. E. Hinton and R. R. Salakhutdinov. Reducing the dimensionality of data with neural networks. *Science*, 313(5786):504–507, 2006.

<!-- page 40 -->

- **[H16]** S. Chaturantabut and D. C. Sorensen. Nonlinear model reduction via discrete empirical interpolation. *SIAM Journal on Scientific Computing*, 32(5):2737–2764, 2010.
- **[H17]** M. Guo and J. S. Hesthaven. Reduced order modeling for nonlinear structural analysis using Gaussian process regression. *Computer Methods in Applied Mechanics and Engineering*, 341:807–826, 2018.
- **[H18]** M. Raissi, P. Perdikaris and G. E. Karniadakis. Physics-informed neural networks: a deep learning framework for solving forward and inverse problems involving nonlinear partial differential equations. *Journal of Computational Physics*, 378:686–707, 2019.
- **[H19]** K. Lee and K. T. Carlberg. Model reduction of dynamical systems on nonlinear manifolds using deep convolutional autoencoders. *Journal of Computational Physics*, 404:108973, 2020.
