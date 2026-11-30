<!-- page 1 -->
# PDE Model Reductions
**Reduced bases (POD), hybrid POD–Neural Networks and Auto-Encoders**

## Extracted booklet — Session S1
### Reduced basis methods: principles

Pages 1–12 of the book: the Introduction and Chapter 1

### How to read this booklet

Read these pages before session S1, about one hour, with the guiding questions of the reading guide (`S1-reading-guide.pdf`) in mind. The session opens with a short quiz (10 minutes) on the indispensable parts. The page numbers are those of the full book (`Book-Reduction.pdf`); the contents on the next page are clickable.

- **Indispensable:** to be read carefully (the quiz is about these parts)
- **Optional:** context, examples; read if you have time
- **To go further:** for the curious, not required
- **Aa (light grey):** not part of this reading (exercises: done in class)

Jérôme Monnier  
Department of Applied Mathematics, INSA Toulouse  
ModIA program, INSA Toulouse & Toulouse INP – ENSEEIHT, 2026–2027

<!-- page 2 -->
## Contents of the book

Session S1: entries in colour are in this booklet (click to go to the page); entries in light grey are not part of this reading.

- **Notations and key equations** — iii *(light grey)*
- **Introduction** — 1
- **1 Reduced basis methods: principles** — 5
  - 1.1 The parametrized finite element model — 5
    - 1.1.1 The continuous problem — 5
    - 1.1.2 The high-resolution (HR) model — 6
    - 1.1.3 The running example: opinion dynamics — 6
  - 1.2 The reduced basis approximation — 7
  - 1.3 Error of the reduced solution — 8
  - 1.4 Offline–online decomposition — 8
  - 1.5 How small can a reduced space be? — 9
  - 1.6 Exercises — 10 *(light grey)*
- **2 The Proper Orthogonal Decomposition (POD)** — 13 *(light grey)*
  - 2.1 Recalls: SVD and best low-rank approximation — 13
  - 2.2 POD of a snapshot set — 14
  - 2.3 Choosing the dimension $N_{rb}$ — 15
  - 2.4 The POD-Galerkin algorithm — 15
  - 2.5 Application: opinion dynamics on a social network — 16
  - 2.6 Discussion — 17
  - 2.7 Exercises — 20
- **3 Non-intrusive and non-linear reductions** — 21 *(light grey)*
  - 3.1 Limits of the POD-Galerkin method — 21
  - 3.2 The POD–NN method — 22
  - 3.3 Applications — 24
    - 3.3.1 The running example: POD–NN versus POD-Galerkin — 24
    - 3.3.2 Crowd dynamics: a crowd leaving a region — 25
  - 3.4 Model reduction with auto-encoders — 25
    - 3.4.1 Auto-encoders — 25
    - 3.4.2 Linear auto-encoders and the POD — 26
    - 3.4.3 Reduction with auto-encoders — 26
  - 3.5 To go further: physics-aware hybrids — 27
  - 3.6 Synthesis — 28
  - 3.7 Exercises — 29
- **Bibliography** — 31 *(light grey)*
- **Historical references** — 33 *(light grey)*

<!-- page 3 -->
# Introduction

*(Indispensable)*

**Solving the same PDE many times.** Many applications require the solution of a parametrized PDE for a large number of parameter values $\mu$ (physical coefficients, boundary conditions, geometry, sources), or in a very short time:

| | | |
| --- | --- | --- |
| optimization, design | find the best $\mu$: gradient or global search | $10^2$–$10^4$ solves |
| calibration, data assimilation | identify an uncertain $\mu$ from observations | $10^2$–$10^4$ solves |
| uncertainty quantification | propagate the distribution of $\mu$ (Monte Carlo) | $10^3$–$10^6$ solves |
| control, digital twin | predict in real time, on-board | ms per solve |

A high-resolution (HR) finite element model, with $N_N = 10^5$–$10^8$ unknowns, is far too expensive in these contexts. A reduced order model (ROM) replaces it by a model with a few unknowns, built once for all from a few HR solutions.

*(Optional)*

**One equation, many applications.** The methods of this course are illustrated on the advection–diffusion(–reaction) equation

$$\partial_t u - \underbrace{\operatorname{div}(\kappa \nabla u)}_{\text{diffusion}} + \underbrace{\mathbf{b} \cdot \nabla u}_{\text{advection}} + \underbrace{c\, u}_{\text{reaction}} = f.$$

Diffusion models random motion at the microscopic scale, advection a transport by a velocity field (a drift), reaction a creation or a decay. This equation is ubiquitous:

| field | unknown $u$ | diffusion $\kappa$ / advection $\mathbf{b}$ |
| --- | --- | --- |
| heat transfer | temperature | conductivity / fluid velocity |
| environment, hydrology | pollutant, sediment or solute concentration | turbulent dispersion / wind, current, Darcy velocity |
| ecology, epidemiology | population density, infected individuals | random motion / migration, travel flows |
| social sciences | crowd density, spread of an information or an opinion | individual mobility / collective drift (commuting, media) |
| finance | option price (Black–Scholes, in log-price) | volatility / interest rate |
| probability | density, mean exit time of a random walker | diffusion coefficient / drift |

It is also the building block of most non-linear transport models (Navier–Stokes, shallow water, chemotaxis, ...).

**Non-dimensional form, Péclet number.** With a characteristic length $L$, a characteristic velocity $U = |\mathbf{b}|$, the time scale $L/U$ and a constant diffusivity $\kappa$, the change of variables $x' = x/L$, $t' = t U / L$ gives (without reaction, $\mathbf{b}' = \mathbf{b}/U$)

$$\partial_{t'} u - \frac{1}{\mathrm{Pe}} \Delta' u + \mathbf{b}' \cdot \nabla' u = f', \qquad \mathrm{Pe} = \frac{U L}{\kappa} = \frac{\text{advection}}{\text{diffusion}}.$$

<!-- page 4 -->
*(Optional)*

The Péclet number is the only parameter left: $\mathrm{Pe} \ll 1$, diffusion-dominated regime (smooth solutions); $\mathrm{Pe} \gg 1$, advection-dominated regime (fronts, boundary layers, transported structures; FEM course Section 3.3, stabilization). These two regimes are precisely the two regimes of model reduction: easy for diffusion, much harder for transport (Section 1.5).

*(Indispensable)*

**Running example: opinion dynamics on a social network.** The opinion of a user on two topics is a point $x$ of the opinion space $\Omega = (0, 1)^2$ ($x_1, x_2$: positions on the two topics). Exposed to the contents of the network, opinions fluctuate randomly (diffusion), with a volatility $\mu_1$ in the community $\Omega_1 = \{x_1 < \frac{1}{2}\}$ and $\mu_2$ in the community $\Omega_2 = \{x_1 > \frac{1}{2}\}$, while the recommendation algorithm induces a systematic drift towards the corner $(0, 0)$. A user whose opinion reaches the boundary of $\Omega$ holds an extreme opinion. The unknown is the *mean polarization time*

$$u(x) = \text{average time needed by a user of initial opinion } x \text{ to reach an extreme opinion.}$$

Hence $u = 0$ on the boundary, and $u$ is large for moderate opinions, upstream of the drift (Fig. I.2). This mean time solves a steady advection–diffusion equation (Section 1.1.3); drift–diffusion (Fokker–Planck) equations are classical models of opinion formation [15]. How does $u$ depend on the volatilities $\mu = (\mu_1, \mu_2)$?

*(Optional)*

*Historical note.* This equation comes from heat transfer: it is the heat equation of J. Fourier (1822), completed by a convection term, and heat transfer remains its most classical application. Our running example is, mathematically, the “thermal block” (temperature in a medium made of two materials), the standard benchmark of reduced basis methods.

*(Indispensable)*

[FIGURE page 4: contenu non extrait automatiquement]

- Panels:
  - high resolution ($N_N = 9801$ unknowns)
  - reduced basis ($N_{rb} = 10$ unknowns)
  - difference (relative error $1.4\%$)
  - cost of one query (online) bar chart comparing HR vs RB (online) across unknowns ($\div 1 \cdot 10^3$), time (s) ($\div 3 \cdot 10^3$), memory (B) ($\div 4 \cdot 10^2$).

*Figure I.1: Mean polarization time (opinion dynamics, Section 1.1.3, two parameters): one query of the reduced model, compared with the HR finite element model. With 10 unknowns instead of 9801, the reduced basis (RB) solution is $\approx 3 \cdot 10^3$ times faster, needs $\approx 4 \cdot 10^2$ times less memory, and differs from the HR solution by $1.4\%$.*

**Why is model reduction possible?** When the input parameter $\mu$ of the PDE varies, the solution $u_h(\mu)$ changes (Fig. I.2), but all the solutions remain close to a set of very small dimension in $V_h$, the *solution manifold*: a surface for two parameters, a curve for one parameter (Fig. I.3). A few well chosen basis functions suffice to approximate all of them.

<!-- page 5 -->
*(Indispensable)*

[FIGURE page 5: contenu non extrait automatiquement]

- Top panels: 2D plots for $\mu = (0.05, 1)$, $\mu = (1, 0.05)$, $\mu = (0.1, 0.1)$, $\mu = (1, 1)$.

*Figure I.2: Mean polarization time $u(\mu; x)$ over the opinion space $(x_1, x_2)$, for four values of the volatilities $\mu = (\mu_1, \mu_2)$ of the two communities (bright: long time before reaching an extreme opinion).*

- Middle panels:
  - Left: diffusion: 2 parameters $\to$ a 2D surface in $V_h$ (axes $(u_h, \xi_1)_V$, $(u_h, \xi_2)_V$, $(u_h, \xi_3)_V$).
  - Right: advection: 1 parameter (direction) $\to$ a curve in $V_h$ (axes $(u_h, \xi_1)_V$, $(u_h, \xi_2)_V$, $(u_h, \xi_3)_V$).

*Figure I.3: The solution manifold $\{u_h(\mu), \mu \in \mathbf{P}\}$ seen through its three first POD coordinates. Each point is the HR solution $u_h(\mu)$ ($N_N = 9801$ unknowns) for a different value of the parameter $\mu$. Left: opinion-dynamics model, $20 \times 20$ values of the volatilities $(\mu_1, \mu_2)$ of the two communities (colour: $\mu_1$). Right: one-parameter variant where $\mu$ is the direction of the drift (the bias of the recommendation algorithm), 60 values.*

### The offline–online strategy

- **OFFLINE** *(expensive, once)*:
  sample $\mu_1, \dots, \mu_M$ in $\mathbf{P}$ $\longrightarrow$ $M$ HR solutions (snapshots $\mathbf{S}$) $\longrightarrow$ reduced basis $B_{rb}$ (POD, Chapter 2) $\longrightarrow$ reduced operators $B_{rb}^T A_q B_{rb}, B_{rb}^T F_q$
- **ONLINE** *(cheap, for each new $\mu$)* *(fed by the reduced basis & reduced operators from OFFLINE)*:
  new parameter $\mu$ $\longrightarrow$ assemble $\sum_q \theta_q(\mu) B_{rb}^T A_q B_{rb}$ $\longrightarrow$ solve a $N_{rb} \times N_{rb}$ system $\longrightarrow$ $u_{rb}(\mu)$, outputs $U_h \approx B_{rb} U_{rb}$

The offline cost (a few HR solutions and a few linear algebra operations of size $N_N$) is paid once; the online cost does not depend on $N_N$. The reduced model pays off as soon as the number of queries is large enough (Fig. I.4).

<!-- page 6 -->
*(Indispensable)*

[FIGURE page 6: contenu non extrait automatiquement]

- Plot: cumulative CPU time (s) vs number of queries (parameter values), comparing "high-resolution model only" and "reduced model: offline + online", with break-even $\approx 110$ queries.

*Figure I.4: Cumulative CPU time versus the number of queries, for the problem of Fig. I.1 (laptop, Python). Beyond about one hundred queries, the reduced model is cheaper, offline phase included.*

**The methods of this course.** *(from physics-based (projection) to data-driven (learning))*

| **POD-Galerkin** | **POD–NN** | **Auto-encoders** |
| --- | --- | --- |
| linear space $V_{rb}$ | linear space $V_{rb}$ | non-linear manifold |
| Galerkin projection | coefficients learned by a NN | encoder / decoder NN |
| *intrusive* | *non-intrusive* | *non-intrusive* |
| HR model: **FE** (Galerkin) | HR model: **any scheme** (FE, FV, FD) | HR model: **any scheme** (FE, FV, FD) |
| Chapters 1–2, practical | Chapter 3, practical | Chapter 3 |

*(To go further)*

**Further reading.** Reduced basis methods: [13, 8, 4]; POD–neural network reduction applied to flood forecasting (2D shallow-water model): [1].

<!-- page 7 -->
# 1 Reduced basis methods: principles

*(Indispensable)*

## Objectives

- Identify the contexts requiring fast solutions of a parametrized FE model (many-query, real time).
- Write the reduced basis problem associated with a FE model, and its small linear system.
- Understand the offline/online strategy, and how an affine parametrization makes it efficient.

## Key points

- The HR finite element model is a large linear system $A^\mu U_h = F^\mu$ ($N_N$ unknowns). The RB model looks for $U_h \approx B_{rb} U_{rb}$, the $N_{rb} \ll N_N$ columns of $B_{rb}$ spanning the reduced space $V_{rb}$, and solves the small system $(B_{rb}^T A^\mu B_{rb}) U_{rb} = B_{rb}^T F^\mu$.
- Galerkin quasi-optimality: the RB error is controlled by the best approximation of $u_h(\mu)$ in $V_{rb}$; the whole question is the choice of $V_{rb}$.
- With an affine decomposition $A^\mu = \sum_q \theta_q(\mu) A_q$ ($A_q$ independent of $\mu$), the online cost does not depend on $N_N$.

## 1.1 The parametrized finite element model

### 1.1.1 The continuous problem

Let $V$ be a Hilbert space (typically $H_0^1(\Omega)$) and $\mathbf{P} \subset \mathbb{R}^d$ a set of parameters, $d$ small. For $\mu \in \mathbf{P}$, we consider

$$\text{find } u(\mu) \in V \text{ such that} \qquad a(\mu; u(\mu), v) = l(\mu; v) \qquad \forall v \in V, \tag{1.1.1}$$

with $a(\mu; \cdot, \cdot)$ bilinear, continuous and coercive on $V$ (constants $\gamma(\mu)$ and $\alpha(\mu) > 0$), and $l(\mu; \cdot)$ linear continuous. By the Lax–Milgram theorem, (1.1.1) is well posed for every $\mu$.

**Linear, or non-linear?** Two different maps are involved.

- For a fixed $\mu$, the map $u \mapsto a(\mu; u, \cdot)$, from $V$ to its dual $V'$, is *linear*: the PDE is linear in $u$.
- The parameter-to-solution map $\mu \mapsto u(\mu) \in V$ is *non-linear*, even when $a$ and $l$ depend linearly on $\mu$. For instance, at the discrete level (see below), if $A^\mu = \mu_1 A_1 + \mu_2 A_2$ and $F$ does not depend on $\mu$, then $U_h(\mu) = (\mu_1 A_1 + \mu_2 A_2)^{-1} F$ is a rational function of $\mu$; with one parameter, $A^\mu = \mu A_1$ gives $U_h(\mu) = \mu^{-1} A_1^{-1} F$.

Model reduction approximates this non-linear map $\mu \mapsto u(\mu)$, or more precisely its image, the set of all the solutions.

<!-- page 8 -->
### 1.1.2 The high-resolution (HR) model

*(Indispensable)*

Let $V_h = \operatorname{span} \Phi \subset V$ be a FE space, $\Phi = (\varphi_i)_{1 \le i \le N_N}$. The HR solution reads

$$u_h(\mu; x) = \sum_{i=1}^{N_N} u_i(\mu)\, \varphi_i(x), \qquad x \in \Omega,$$

the basis functions $\varphi_i$ depending on $x$ only and the degrees of freedom $u_i$ on $\mu$ only. Its dof vector $U_h(\mu) = (u_1(\mu), \dots, u_{N_N}(\mu))$ satisfies

$$a(\mu; u_h, v_h) = l(\mu; v_h) \quad \forall v_h \in V_h \iff A^\mu U_h = F^\mu, \qquad A^\mu_{ij} = a(\mu; \varphi_j, \varphi_i), \quad F^\mu_i = l(\mu; \varphi_i). \tag{1.1.2}$$

By Céa’s lemma, $\|u(\mu) - u_h(\mu)\|_V \le \frac{\gamma}{\alpha} \inf_{v_h \in V_h} \|u(\mu) - v_h\|_V \le C h^k$ for a regular solution and $P^k$ elements (FEM course, estimate (2.4.5)).

**Orders of magnitude.** To be accurate, $V_h$ must be large. With $10^p$ mesh points per space direction and $\Omega \subset \mathbb{R}^n$, $N_N \approx 10^{pn}$:

| | $n = 1$ | $n = 2$ | $n = 3$ |
| --- | --- | --- | --- |
| $10^2$ points per direction | $10^2$ | $10^4$ | $10^6$ |
| $10^3$ points per direction | $10^3$ | $10^6$ | $10^9$ |

(times the number of unknown fields, e.g. velocity components and pressure, and times the number $N_t$ of time steps for unsteady problems). Hence $N_N = 10^4$ to $10^8$ in practice for 2D and 3D models, and each solution of (1.1.2) is expensive.

### 1.1.3 The running example: opinion dynamics

*(Optional)*

The opinion of a user of a social network on two topics is a point of the opinion space $\Omega = (0, 1)^2 = \Omega_1 \cup \Omega_2$, $\Omega_1 = \{x_1 < \frac{1}{2}\}$ and $\Omega_2 = \{x_1 > \frac{1}{2}\}$ being two communities. The unknown is the mean polarization time

$$u(\mu; x) = \mathbb{E}[\tau_x],$$

where $\tau_x$ is the first time at which a user of initial opinion $x$ reaches $\partial\Omega$ (an extreme opinion). It solves the steady advection–diffusion problem

$$-\operatorname{div}(\kappa(\mu) \nabla u) + \mathbf{b} \cdot \nabla u = 1 \text{ in } \Omega, \qquad u = 0 \text{ on } \partial\Omega, \tag{1.1.3}$$

with $\kappa = \mu_1$ in $\Omega_1$, $\kappa = \mu_2$ in $\Omega_2$, $\mu \in \mathbf{P} = [0.05, 1]^2$, and $\mathbf{b} = (1, 1)$. Hence

$$a(\mu; u, v) = \mu_1 \int_{\Omega_1} \nabla u \cdot \nabla v + \mu_2 \int_{\Omega_2} \nabla u \cdot \nabla v + \int_\Omega (\mathbf{b} \cdot \nabla u)\, v, \qquad l(v) = \int_\Omega v.$$

This model is used throughout the book and in the practicals (Fig. I.2). Its Péclet number $\mathrm{Pe} = |\mathbf{b}| L / \kappa$ (with $L = 1$) ranges from $\sqrt{2} \approx 1.4$ to $\sqrt{2}/0.05 \approx 28$: from balanced to moderately advection-dominated regimes.

<!-- page 9 -->
*(Optional)*

**Modelling assumptions.**

- The opinion $X_t$ of a user evolves as a random walk (a Brownian motion) whose diffusivity, the volatility of the opinions, is constant in each community: $\mu_1$ in $\Omega_1$, $\mu_2$ in $\Omega_2$.
- The bias of the recommendation algorithm is modelled, for simplicity, by a constant drift velocity $-\mathbf{b}$, the same for all users and all opinions; with $\mathbf{b} = (1, 1)$, opinions drift towards the corner $(0, 0)$. This is an assumption of the example, not a general fact: a realistic bias depends on the opinion (e.g. it pushes each user towards the closest extreme), i.e. $\mathbf{b} = \mathbf{b}(x)$, and the equation remains an advection–diffusion equation.

*(To go further)*

*Why does $u$ solve (1.1.3)?* During a short time $\delta t$, the opinion of a user changes by

$$\delta X = -\mathbf{b}\, \delta t + \sqrt{2\kappa\, \delta t}\, \xi, \qquad \xi \text{ a standard Gaussian vector.}$$

Its remaining mean time is then $u(x + \delta X)$, hence $u(x) = \delta t + \mathbb{E}[u(x + \delta X)]$. A second-order Taylor expansion, with $\mathbb{E}[\xi] = 0$ and $\mathbb{E}[\xi \xi^T] = I$, gives

$$u(x) = \delta t + u(x) - \delta t\, \mathbf{b} \cdot \nabla u + \delta t\, \kappa \Delta u + o(\delta t), \qquad \text{i.e.} \qquad -\kappa \Delta u + \mathbf{b} \cdot \nabla u = 1$$

in each community (Kolmogorov backward equation; note the sign: a drift $-\mathbf{b}$ gives the term $+\mathbf{b} \cdot \nabla u$). Finally $u = 0$ on $\partial\Omega$, since a user on the boundary already holds an extreme opinion.

*(Optional)*

*Other readings.* The same equation describes the temperature in a medium made of two materials: this is the “thermal block”, the classical benchmark of reduced basis methods.

## 1.2 The reduced basis approximation

*(Indispensable)*

**Reduced space.** Let $\xi_1, \dots, \xi_{N_{rb}} \in V_h$ be $N_{rb} \ll N_N$ linearly independent functions, and

$$V_{rb} = \operatorname{span} \Xi \subset V_h, \qquad \Xi = (\xi_1, \dots, \xi_{N_{rb}}).$$

Their coordinates in the FE basis are stored column-wise in the matrix

$$B_{rb} = [\xi_1 \mid \cdots \mid \xi_{N_{rb}}] \in \mathcal{M}_{N_N \times N_{rb}}, \qquad \text{i.e.} \qquad \Xi = B_{rb}^T \Phi.$$

How to choose $V_{rb}$ is the subject of Chapter 2; here it is given.

**Galerkin projection.** The RB solution is defined by the same variational problem, posed in $V_{rb}$:

$$\text{find } u_{rb}(\mu) \in V_{rb}: \qquad a(\mu; u_{rb}, v_{rb}) = l(\mu; v_{rb}) \qquad \forall v_{rb} \in V_{rb}. \tag{1.2.1}$$

Writing $u_{rb} = \Xi^T U_{rb} = \Phi^T B_{rb} U_{rb}$ and testing with the $\xi_n$ gives the reduced system, of dimension $N_{rb}$:

$$R_\mu U_{rb} = f^\mu, \qquad R_\mu = B_{rb}^T A^\mu B_{rb} \in \mathcal{M}_{N_{rb}}, \qquad f^\mu = B_{rb}^T F^\mu \in \mathbb{R}^{N_{rb}}, \qquad U_h \approx B_{rb} U_{rb}. \tag{1.2.2}$$

$R_\mu$ is a small but full matrix; it inherits the coercivity of $a$, hence it is invertible. The vector $B_{rb} U_{rb} \in \mathbb{R}^{N_N}$ gives the RB solution on the FE mesh, e.g. for visualization.

**Remark 1.1.** If $B_{rb}$ has orthonormal columns, $B_{rb}^T U_h$ contains the coordinates of the orthogonal projection $\Pi_{rb} u_h$ of $u_h$ onto $V_{rb}$. In general $U_{rb} \neq B_{rb}^T U_h$: the Galerkin solution is not the projection of $u_h$, but it is almost as good, as shown below (Fig. 1.1).

<!-- page 10 -->
*(Indispensable)*

[FIGURE page 10: contenu non extrait automatiquement]

- Geometric diagram: plane $V_{rb} = \operatorname{span} \Xi \subset V_h$, origin $0$, vector $u_h(\mu)$, orthogonal projection $\Pi_{rb} u_h$ ("best approximation: $\|u_h - \Pi_{rb} u_h\|_V = \min_{v \in V_{rb}} \|u_h - v\|_V$"), and Galerkin projection $u_{rb}(\mu)$ ("Galerkin error: $\|u_h - u_{rb}\|_V \le \frac{\gamma}{\alpha} \|u_h - \Pi_{rb} u_h\|_V$").

*Figure 1.1: Geometric view of the RB solution. $\Pi_{rb} u_h$ is the $V$-orthogonal projection of the HR solution onto $V_{rb}$ (best approximation); the Galerkin solution $u_{rb}$ is the projection for the bilinear form $a(\mu; \cdot, \cdot)$, which differs in general, but its error is at most $\gamma/\alpha$ times the best one (Proposition 1.2). For a symmetric form and the energy norm $\|v\|_\mu = a(\mu; v, v)^{1/2}$, both coincide (Exercise 1.1).*

## 1.3 Error of the reduced solution

The error with respect to the exact solution splits into the FE error and the reduction error:

$$\|u(\mu) - u_{rb}(\mu)\|_V \le \underbrace{\|u(\mu) - u_h(\mu)\|_V}_{\text{FE error } = \mathcal{O}(h^k)} + \underbrace{\|u_h(\mu) - u_{rb}(\mu)\|_V}_{\text{reduction error}}. \tag{1.3.1}$$

**Proposition 1.2 (Quasi-optimality of the RB solution).** *For all $\mu \in \mathbf{P}$,*

$$\|u_h(\mu) - u_{rb}(\mu)\|_V \le \frac{\gamma(\mu)}{\alpha(\mu)} \inf_{v_{rb} \in V_{rb}} \|u_h(\mu) - v_{rb}\|_V. \tag{1.3.2}$$

*Proof.* Since $V_{rb} \subset V_h$, subtracting (1.2.1) from (1.1.2) gives the Galerkin orthogonality $a(\mu; u_h - u_{rb}, w) = 0$ for all $w \in V_{rb}$. Then, for $v_{rb} \in V_{rb}$, $\alpha \|u_h - u_{rb}\|_V^2 \le a(\mu; u_h - u_{rb}, u_h - u_{rb}) = a(\mu; u_h - u_{rb}, u_h - v_{rb}) \le \gamma \|u_h - u_{rb}\|_V \|u_h - v_{rb}\|_V$. $\square$

This is Céa’s lemma with $V_h$ replaced by $V_{rb}$. The reduced model is as good as the best approximation of $u_h(\mu)$ in $V_{rb}$: the whole question is to build a *small* space approximating well *all* the HR solutions. It is useless to have a reduction error much smaller than the FE error; in practice both are balanced.

## 1.4 Offline–online decomposition

The reduced system is small, but if $A^\mu$ has to be assembled for each $\mu$ before computing $B_{rb}^T A^\mu B_{rb}$, the online cost of (1.2.2) still grows with $N_N$ and little is gained. An affine parametrization is not required by the RB method, but it greatly facilitates its implementation: it makes the online cost independent of $N_N$.

**Definition 1.3 (Affine parametrization).** *The problem is affinely parametrized if*

$$a(\mu; u, v) = \sum_{q=1}^{Q_a} \theta_q^a(\mu)\, a_q(u, v), \qquad l(\mu; v) = \sum_{q=1}^{Q_l} \theta_q^l(\mu)\, l_q(v), \tag{1.4.1}$$

*with scalar functions $\theta_q$ and $\mu$-independent forms $a_q, l_q$. Equivalently, in discrete form,*

$$A^\mu = \sum_{q=1}^{Q_a} \theta_q^a(\mu) A_q, \qquad F^\mu = \sum_{q=1}^{Q_l} \theta_q^l(\mu) F_q, \qquad (A_q)_{ij} = a_q(\varphi_j, \varphi_i), \quad (F_q)_i = l_q(\varphi_i), \tag{1.4.2}$$

<!-- page 11 -->
*the matrices $A_q \in \mathcal{M}_{N_N}$ and vectors $F_q \in \mathbb{R}^{N_N}$ being independent of $\mu$.*

*(Indispensable)*

**Example 1.4 (An affine parametrization).** For the opinion-dynamics model (Section 1.1.3),

$$a(\mu; u, v) = \mu_1 \underbrace{\int_{\Omega_1} \nabla u \cdot \nabla v}_{a_1(u, v)} + \mu_2 \underbrace{\int_{\Omega_2} \nabla u \cdot \nabla v}_{a_2(u, v)} + 1 \cdot \underbrace{\int_\Omega (\mathbf{b} \cdot \nabla u)\, v}_{a_3(u, v)}, \qquad l(v) = \int_\Omega v :$$

$Q_a = 3$, $\theta^a(\mu) = (\mu_1, \mu_2, 1)$, $Q_l = 1$. More generally, any coefficient which is piecewise constant on fixed sub-domains, with values given by the parameters, is affine.

*(Optional)*

**Remark 1.5 (Non-affine and non-linear problems).** For $\kappa(\mu; x) = e^{\mu x_1}$, i.e. $a(\mu; u, v) = \int_\Omega e^{\mu x_1} \nabla u \cdot \nabla v$, no decomposition (1.4.1) exists with $Q$ independent of the mesh: the functions $\mu \mapsto e^{\mu s}$, $s \in (0, 1)$, are linearly independent. An approximate affine decomposition is then built first: the Empirical Interpolation Method (EIM) and its discrete version (DEIM) give $\kappa(\mu; x) \approx \sum_{m=1}^{M_e} c_m(\mu) q_m(x)$ from interpolation at a few “magic points”. These hyper-reduction techniques are also needed for non-linear PDEs [13]. Chapter 3 presents a non-intrusive alternative.

*(Indispensable)*

### Offline–online splitting

With $A^\mu = \sum_q \theta_q^a(\mu) A_q$ and $F^\mu = \sum_q \theta_q^l(\mu) F_q$:

$$B_{rb}^T A^\mu B_{rb} = \sum_{q=1}^{Q_a} \theta_q^a(\mu) \underbrace{B_{rb}^T A_q B_{rb}}_{\text{offline}}, \qquad B_{rb}^T F^\mu = \sum_{q=1}^{Q_l} \theta_q^l(\mu) \underbrace{B_{rb}^T F_q}_{\text{offline}}. \tag{1.4.3}$$

| | task | cost |
| --- | --- | --- |
| **offline** | $M$ HR solutions (snapshots) | $M \times$ one HR solve |
| | reduced basis (POD, Chapter 2) | $\mathcal{O}(N_N M^2 + M^3)$ |
| | $B_{rb}^T A_q B_{rb}$, $B_{rb}^T F_q$ | $\mathcal{O}(Q N_N N_{rb}^2)$ |
| **online** | assembly of (1.4.3) | $\mathcal{O}(Q N_{rb}^2)$ |
| | solution of the reduced system | $\mathcal{O}(N_{rb}^3)$ |
| | (optional) $U_h \approx B_{rb} U_{rb}$ | $\mathcal{O}(N_N N_{rb})$ |

The online cost is independent of $N_N$.

## 1.5 How small can a reduced space be?

*(Optional)*

**Definition 1.6 (Solution manifold, snapshots).** *The solution manifold is $\mathcal{M}_h = \{u_h(\mu), \mu \in \mathbf{P}\} \subset V_h$. Given a finite sample $\mathbf{P}_\delta = \{\mu_1, \dots, \mu_M\} \subset \mathbf{P}$, the HR solutions $u_h(\mu_m)$ are the snapshots; their dof vectors form the snapshot matrix $\mathbf{S} = (u_{\mu,1} \mid \cdots \mid u_{\mu,M}) \in \mathcal{M}_{N_N \times M}$.*

The best accuracy that any $N$-dimensional linear space can reach on $\mathcal{M}_h$ is measured by the *Kolmogorov $N$-width*

$$d_N(\mathcal{M}_h) = \inf_{\dim W_N = N} \sup_{u \in \mathcal{M}_h} \inf_{w \in W_N} \|u - w\|_V. \tag{1.5.1}$$

**Intuition.** Read (1.5.1) from the inside out: $\inf_{w \in W_N}$ is the distance from $u$ to the subspace $W_N$; $\sup_u$ is the worst case over the manifold; $\inf_{W_N}$ selects the best subspace. Thus $d_N$ is the half-

<!-- page 12 -->
*(Optional)*

width of the thinnest “slab” around an $N$-dimensional subspace (through $0$) which contains the whole manifold (Fig. 1.2). A nearly flat manifold is well captured by a few directions; a manifold which keeps turning towards new directions is not. Translated narrow pulses are the extreme case: they are almost orthogonal to each other, like the unit vectors $e_1, \dots, e_M$, for which any $N$-dimensional space $W_N$ satisfies $\max_m \operatorname{dist}(e_m, W_N) \ge \sqrt{1 - N/M}$.

[FIGURE page 12: contenu non extrait automatiquement]

- Left plot: nearly flat manifold (diffusion-like): $d_1$ small, showing $\mathcal{M}_h = \{u_h(\mu)\}$, best line $W_1$, origin $0$, $\mu = 0$, $\mu = 1$, and band half-width $d_1$.
- Right plot: curved manifold (transport-like): $d_1$ large, showing origin $0$, $\mu = 0$, $\mu = 1$, and band half-width $d_1$.

*Figure 1.2: The Kolmogorov width, a geometric sketch for $N = 1$: the space $V_h$ is pictured as a plane and the manifold $\mathcal{M}_h$ as a curve parametrized by $\mu \in [0, 1]$; the coloured dots are the solutions $u_h(\mu)$ for equally spaced values of $\mu$, from dark blue ($\mu = 0$) to yellow ($\mu = 1$). $d_1$ is the half-width of the thinnest band around a line through $0$ containing $\mathcal{M}_h$. Left: nearly flat manifold, $d_1$ small, one mode is enough. Right: the manifold turns, any line leaves some solutions far away: $d_1$ is large and more modes are needed.*

Linear reduction (POD-Galerkin) is efficient if and only if $d_N$ decays fast:

- for elliptic and diffusion-dominated problems with a smooth (e.g. affine) dependence on $\mu$, $d_N$ decays exponentially: a few modes are enough;
- for transport-dominated problems (fronts, travelling structures), $d_N$ decays slowly: for the translated steps $u(\mu; x) = \mathbf{1}_{x < \mu}$ in $L^2(0, 1)$, $d_N \sim c N^{-1/2}$. This is the *Kolmogorov barrier* (Fig. 1.3).

*(Indispensable)*

### In a nutshell

- A RB model is the Galerkin projection of the HR model onto a small space $V_{rb} = \operatorname{span} \Xi$: $(B_{rb}^T A^\mu B_{rb}) U_{rb} = B_{rb}^T F^\mu$.
- Its error is quasi-optimal (1.3.2): everything relies on the choice of $V_{rb}$.
- An affine parametrization is not required but makes things easy: offline/online splitting, online cost independent of $N_N$ (otherwise: EIM/DEIM).
- Linear reduction works when the Kolmogorov width decays fast (diffusion), much less for transport.

## 1.6 Exercises

*(Light grey: not part of this reading)*

*Hints and solutions: see the exercise sheets.*

**Exercise 1.1 (Galerkin optimality of the RB solution).** Let $a(\mu; \cdot, \cdot)$ be bilinear, symmetric, continuous and coercive on $V$, and $\|v\|_\mu = a(\mu; v, v)^{1/2}$ the associated energy norm. Let $u_h(\mu) \in V_h$ be the HR solution and $u_{rb}(\mu) \in V_{rb}$ the RB solution, with $V_{rb} \subset V_h$.

1. Show that $a(\mu; u_h - u_{rb}, v_{rb}) = 0$ for all $v_{rb} \in V_{rb}$.

<!-- page 13 -->
[FIGURE page 13: contenu non extrait automatiquement]

- Top left: transport: $u(\mu; x) = g(x - \mu)$, $x \in [0.0, 1.0]$.
- Top middle: diffusion-like: $u(\mu; x) = g(x/\mu)$, $x \in [0.0, 1.0]$.
- Top right: singular values $\sigma_k / \sigma_1$ vs $k \in [0, 60]$ (log scale $10^{-11}$ to $10^{-1}$) comparing transport and diffusion-like.
- Bottom: $-0.05 \Delta u + \mathbf{b}(\theta) \cdot \nabla u = 1$, parameter: direction $\theta$; $\lambda_k / \lambda_1$ vs $k \in [0, 40]$ (log scale $10^{-14}$ to $10^0$) for $|\mathbf{b}| = 0.5$ (global Péclet 10), $|\mathbf{b}| = 2$ (global Péclet 40), $|\mathbf{b}| = 5$ (global Péclet 100), $|\mathbf{b}| = 10$ (global Péclet 200). *(Plot legend literally displays `P\'eclet`.)*

*Figure 1.3: Top: singular values of 200 snapshots of a translated pulse (transport) and of a widening pulse (diffusion-like): the first decay very slowly. Bottom: POD eigenvalues for an advection–diffusion problem whose parameter is the direction of the advection; the stronger the advection, the slower the decay and the more modes are needed.*

<!-- page 14 -->
2. Deduce that $\|u_h - u_{rb}\|_\mu = \min_{v_{rb} \in V_{rb}} \|u_h - v_{rb}\|_\mu$.
3. Why is this property important in view of the construction of $V_{rb}$?

**Exercise 1.2 (A 1D thermal block).** On $\Omega = (0, 1)$ consider $-(\mu(x)u')' = 1$, $u(0) = u(1) = 0$, with $\mu(x) = 1$ on $(0, \frac{1}{2})$ and $\mu(x) = \mu_1$ on $(\frac{1}{2}, 1)$, $\mu_1 \in \mathbf{P} = [0.1, 10]$.

1. Write the weak form and show that it is affinely parametrized: give $Q_a$, $Q_l$, the functions $\theta_q$ and the forms $a_q$, $l_q$.
2. The problem is discretized by $P_1$-Lagrange FE on a uniform mesh containing the node $x = \frac{1}{2}$, with $N_N$ interior nodes. Write $A^\mu$ in terms of two $\mu$-independent matrices $A_1, A_2$. Which entries of $A_1, A_2$ are non-zero?
3. A RB of dimension $N_{rb} = 2$ is built from the two snapshots $\mu_1 = 1$ and $\mu_1 = 10$ (orthonormalized). Detail what is computed offline and online, and count the online operations.
4. Compare with the cost of a direct HR solution (the matrix is tridiagonal). In which situations is the reduction worth it?
5. *(To go further)* Compute the exact solution and show that, for all $\mu_1$, $u(\cdot; \mu_1)$ belongs to a fixed space of dimension 3. Consequence for the singular values of a snapshot matrix?
