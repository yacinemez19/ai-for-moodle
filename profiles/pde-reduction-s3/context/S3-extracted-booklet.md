<!-- page 1 -->
# PDE Model Reductions
**Reduced bases (POD), hybrid POD–Neural Networks and Auto-Encoders**

**Extracted booklet — Session S3: Non-intrusive and non-linear reductions**  
*Pages 21–29 of the book: Chapter 3*

## How to read this booklet
Read these pages before session S3, about one hour, with the guiding questions of the reading guide (`S3-reading-guide.pdf`) in mind. The session opens with a short quiz (10 minutes) on the indispensable parts. The page numbers are those of the full book (`Book-Reduction.pdf`); the contents on the next page are clickable.

- **Indispensable:** to be read carefully (the quiz is about these parts)
- **Optional:** context, examples; read if you have time
- **To go further:** for the curious, not required
- **Aa (light grey):** not part of this reading (exercises: done in class)

Jérôme Monnier  
Department of Applied Mathematics, INSA Toulouse  
ModIA program, INSA Toulouse & Toulouse INP – ENSEEIHT, 2026–2027

<!-- page 2 -->
## Contents of the book
*Session S3: entries in colour are in this booklet (click to go to the page); entries in light grey are not part of this reading.*

- Notations and key equations — iii *(not part of this reading)*
- Introduction — 1 *(not part of this reading)*
- **1 Reduced basis methods: principles** — 5 *(not part of this reading)*
  - 1.1 The parametrized finite element model — 5
    - 1.1.1 The continuous problem — 5
    - 1.1.2 The high-resolution (HR) model — 6
    - 1.1.3 The running example: opinion dynamics — 6
  - 1.2 The reduced basis approximation — 7
  - 1.3 Error of the reduced solution — 8
  - 1.4 Offline–online decomposition — 8
  - 1.5 How small can a reduced space be? — 9
  - 1.6 Exercises — 10
- **2 The Proper Orthogonal Decomposition (POD)** — 13 *(not part of this reading)*
  - 2.1 Recalls: SVD and best low-rank approximation — 13
  - 2.2 POD of a snapshot set — 14
  - 2.3 Choosing the dimension $N_{rb}$ — 15
  - 2.4 The POD-Galerkin algorithm — 15
  - 2.5 Application: opinion dynamics on a social network — 16
  - 2.6 Discussion — 17
  - 2.7 Exercises — 20
- **3 Non-intrusive and non-linear reductions** — 21 *(in this booklet)*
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
  - 3.7 Exercises — 29 *(light grey: not part of this reading)*
- Bibliography — 31 *(not part of this reading)*
- Historical references — 33 *(not part of this reading)*

<!-- page 3 -->
*(Book p. 21)*

# 3 Non-intrusive and non-linear reductions

> **[Indispensable] Objectives**
> - Identify the limits of POD-Galerkin: intrusivity, non-linearity, transport phenomena.
> - Build a non-intrusive POD–NN reduced model and analyse its error.
> - Understand the link between Auto-Encoders and the POD, and when non-linear reductions are relevant.
>
> **Key points**
> - POD–NN keeps the POD basis and learns the map $\mu\ (\text{or } (\mu, t)) \mapsto B_{rb}^T N_h U_h$ with a neural network: no access to the FE operators is needed.
> - Error of POD–NN $\le$ projection error (POD) $+$ regression error (NN).
> - A regularized linear AE recovers the POD space; non-linear AEs approximate non-linear solution manifolds.

> **[Optional] A brief history**
> Combining reduced models and machine learning is recent, but builds on old ideas.
> - *Neural networks and PCA:* a linear auto-encoder learns the principal subspace [H10]; non-linear auto-encoders as a “non-linear PCA” [H11]; deep auto-encoders for dimension reduction [H15].
> - *Non-intrusive reduced models:* the POD coefficients are learned by regression, by a neural network (the POD–NN method [9]) or by Gaussian processes [H17].
> - *Non-linear manifolds:* reduced models built on deep convolutional auto-encoders [H19, 7].
> - *Hybrid physics–AI:* physical constraints enter the training (physics-informed neural networks [H18]), and error-aware POD–NN models are applied to real-world problems such as flood forecasting [1].

## 3.1 Limits of the POD-Galerkin method
*[Indispensable]*

**Intrusivity.** The online phase needs the operators $A_q, F_q$ of the HR code and its affine decomposition. Industrial or legacy codes rarely give access to them; Finite Volume codes provide no natural bilinear form to project.

**Non-linearity.** For a non-linear model $A^\mu(U_h)U_h = F^\mu$, the Galerkin reduced model reads
$$B_{rb}^T A^\mu(B_{rb} U_{rb}) B_{rb} U_{rb} = B_{rb}^T F^\mu. \tag{3.1.1}$$

<!-- page 4 -->
*(Book p. 22)*

At each Newton iteration, $A^\mu(B_{rb} U_{rb})$ must be evaluated on the $NN$ degrees of freedom: the online cost depends on $NN$ again, unless hyper-reduction (DEIM, $\dots$) is used. The reduced non-linear problem may even be ill-posed.

**Transport.** The POD seeks a *linear* space. When the Kolmogorov width decays slowly (Section 1.5, Fig. 1.3), many modes are needed, whatever the way the coefficients are computed.

**Linear versus non-linear reduced representations.** POD-Galerkin (and POD–NN below) use a *linear* representation:
$$u_h(\mu) \approx \sum_{n=1}^{N_{rb}} \alpha_n(\mu)\,\xi_n,$$
where the $\xi_n$ are the POD modes (the RB basis, independent of $\mu$). The reduced coordinates $\alpha_n(\mu)$ may depend non-linearly on $\mu$, but $u_h(\mu)$ is a *linear combination of fixed modes*: the approximation set is the linear space $V_{rb}$ (a line, a plane, $\dots$). A *non-linear* representation reads
$$u_h(\mu) \approx F^D\big(z(\mu)\big), \qquad z \in \mathbf{R}^{N_{rb}},$$
with $F^D$ a non-linear map (e.g. the decoder of an auto-encoder, Section 3.4): the approximation set $\{F^D(z),\, z \in \mathbf{R}^{N_{rb}}\}$ is a *curved manifold* of dimension $N_{rb}$. Fig. 3.1 illustrates the difference on a toy example and on the translated pulse: a one-parameter family lies on a curve, which a linear space approximates poorly as soon as the curve “turns” in many directions.

[FIGURE page 4: contenu non extrait automatiquement]
*Figure 3.1 labels:*
- Left panel: `linear: u ≈ α_1(μ) ξ_1`, `relative error 59%`, legend: `V_rb = span{ξ_1} (POD)`, `snapshots u_h(μ_m)`.
- Middle panel: `non-linear: u ≈ F^D(z(μ)), z ∈ R`, `exact with 1 coordinate`, legend: `manifold {F^D(z), z ∈ R}`.
- Right panel: `translated pulse (1 parameter) in its 3 first POD coordinates`, axes: `α_1`, `α_2`, `α_3`.

**Figure 3.1:** Left and middle: 15 snapshots on an arc of circle in $\mathbf{R}^2$ (one parameter, the angle). The best line (first POD mode) leaves a 59% error, whereas a curve (non-linear manifold of dimension 1) contains all of them. Right: the same phenomenon in high dimension. The translated pulses of Fig. 1.3 (one parameter, the position) form a curve which spreads in many directions of $\mathbf{R}^{NN}$: its singular values decay slowly, while one non-linear coordinate would suffice (Fig. 3.6).

**Two answers.** The *POD–NN* method keeps the POD space but *learns* the reduced coefficients from the snapshots: it is non-intrusive and handles non-linear models and FV codes alike. *Auto-encoders* replace the linear space by a non-linear manifold learned from the snapshots, and may overcome the Kolmogorov barrier.

## 3.2 The POD–NN method
*[Indispensable]*

**Principle.** The method was introduced by Hesthaven and Ubbiali [9]. Let $B_{rb}$ be a POD basis built from the snapshots exactly as in Chapter 2 (this step only needs the HR solutions).

<!-- page 5 -->
*(Book p. 23)*

Assume here $N_h = I$ (otherwise replace $B_{rb}^T$ by $B_{rb}^T N_h$). The coordinates of the projection of $U_h(\mu)$ onto $V_{rb}$ define a map
$$\pi : \mu \in \mathbf{P} \longmapsto B_{rb}^T U_h(\mu) \in \mathbf{R}^{N_{rb}}, \tag{3.2.1}$$
known at the training parameters. A neural network $\mathcal{N}$ (e.g. a multi-layer perceptron) is trained to approximate it; online, the RB solution is simply $U_{rb}(\mu) = \mathcal{N}(\mu)$, and $U_h(\mu) \approx B_{rb}\mathcal{N}(\mu)$. No reduced system is solved.

[FIGURE page 5: contenu non extrait automatiquement]
*Figure 3.2 diagram:*
- `OFFLINE: training`: `snapshots U_h(μ_m, t_n)` $\xrightarrow{\text{POD} \to B_{rb}}$ `targets B_{rb}^T U_h(μ_m, t_n)` $\dashrightarrow$ `MSE loss (training)` $\dashrightarrow$ `α = N(μ, t) ∈ R^{N_{rb}}`.
- `ONLINE: evaluation`: `(μ, t) ∈ R^{d(+1)}` $\to$ `MLP N` $\to$ `α = N(μ, t) ∈ R^{N_{rb}}` $\xrightarrow{\text{reconstruction}}$ `U_h ≈ B_{rb} α ∈ R^{NN}`.

**Figure 3.2:** The POD–NN method: the network maps the parameters (and time) to the coordinates in the POD basis; it is trained on the projections of the snapshots.

> **Algorithm 3.1 — POD–NN**
>
> **Offline phase**
> 1. Sample $\mathbf{P}$ (training, validation and test sets); compute the HR solutions (any code, used as a black box); for unsteady problems keep all the time steps.
> 2. POD of the training snapshots: $B_{rb}$ (Algorithm 2.1, steps 3–4).
> 3. Training data: inputs $\mu_m$ (and $t_n$), outputs $\alpha_m = B_{rb}^T U_h(\mu_m, t_n)$; normalize both.
> 4. Train $\mathcal{N}$ (MSE loss, Adam); monitor the validation loss.
>
> **Online phase**
> $U_{rb} = \mathcal{N}(\mu, t)$, then $U_h \approx B_{rb} U_{rb}$: no HR solve, no equation.

**Proposition 3.1 (Error splitting).** *If $B_{rb}^T B_{rb} = I$,*
$$\|U_h(\mu) - B_{rb}\mathcal{N}(\mu)\|_2^2 = \underbrace{\|U_h(\mu) - B_{rb} B_{rb}^T U_h(\mu)\|_2^2}_{\text{projection error (POD)}} + \underbrace{\|B_{rb}^T U_h(\mu) - \mathcal{N}(\mu)\|_2^2}_{\text{regression error (NN)}}. \tag{3.2.2}$$

The first term is controlled by $N_{rb}$, the second by the training (Exercise 3.1). Increasing $N_{rb}$ is useless if the regression error dominates.

**[Optional] Remark 3.2.** POD–NN is non-intrusive, identical for linear and non-linear PDEs, FE or FV codes, affine or not. The price: many snapshots are needed to train the network, there is no a-posteriori error estimate, and the reduced model satisfies no physical law (conservation, positivity) by construction.

**[To go further] Enriched versions.** See e.g. the *error-aware POD–NN* of [1], or the addition of residual terms of the equation in the learning loss (a PINN-like idea, Section 3.5): on-going work of T.-

<!-- page 6 -->
*(Book p. 24)*

V. Nguyen (PhD thesis, INSA–IMT Toulouse, supervisors J. Monnier and R. Bouclier; article in preparation).

## 3.3 Applications

### 3.3.1 The running example: POD–NN versus POD-Galerkin
*[Indispensable]*

We come back to the opinion dynamics model (Section 1.1.3) with the data of Section 2.5: $M = 100$ snapshots on a $10 \times 10$ grid of $\mathbf{P} = [0.05, 1]^2$, POD in the energy norm, 50 test parameters. The network (3 hidden layers of 64 neurons) maps the normalized $(\log \mu_1, \log \mu_2)$ to the $N_{rb}$ POD coefficients $B_{rb}^T N_h U_h(\mu)$; it is trained on the 100 snapshots only, without any access to the FE matrices.

[FIGURE page 6: contenu non extrait automatiquement]
*Figure 3.3 plot labels:*
- Title: `running example: mean test error (M = 100 snapshots)`
- x-axis: $N_{rb}$ (`2, 4, 6, 8, 10, 12, 14, 16, 18, 20`)
- y-axis: `relative error (energy norm)` ($10^{-3}$, $10^{-2}$, $10^{-1}$)
- Legend: `POD-Galerkin (intrusive)`, `POD-NN (non-intrusive)`, `projection onto V_rb`

**Figure 3.3:** Running example: mean relative test error versus $N_{rb}$ for POD-Galerkin, POD–NN and the projection onto $V_{rb}$ (best approximation). POD–NN follows the projection error up to $N_{rb} \approx 12$, then saturates at the regression error of the network.

- Up to $N_{rb} \approx 12$ (error $\approx 0.7\%$), POD–NN is as accurate as POD-Galerkin, both being close to the projection error: the error is dominated by the truncation of the POD basis.
- Beyond, POD–NN saturates at $\approx 0.4\text{--}0.5\%$: the *regression error* of a network trained with 100 samples dominates (Proposition 3.1), while POD-Galerkin keeps converging ($0.08\%$ for $N_{rb} = 20$), because it solves the equation for each new $\mu$.
- For this *linear, affine* elliptic problem, POD-Galerkin is the method of choice.
- For a *non-linear* and/or *non-affine* problem, POD-Galerkin loses its main assets. Its online efficiency: the reduced operators must be re-assembled at a cost $\mathcal{O}(NN)$ for each $\mu$, unless hyper-reduction (EIM/DEIM) is used. Part of its accuracy guarantees: the hyper-reduction is itself learned from the snapshots, the error estimates are only local, and the reduced problem may be unstable. For both methods, the accuracy relies on how well the snapshots sample $\mathbf{P}$, which is a strong limitation when $d \gtrsim 10$. POD–NN, non-intrusive and with an online cost of one network evaluation whatever the PDE, then becomes the method to adopt, provided enough snapshots are available (see the unsteady example below and [1]).

<!-- page 7 -->
*(Book p. 25)*

### 3.3.2 Crowd dynamics: a crowd leaving a region
*[Optional]*

We keep the same advection–diffusion operator, now *unsteady*, and the unknown is a density. A group of individuals, initially gathered around $x_0 = (0.25, 0.25)$ (e.g. the audience of an event), spreads by random individual motion (mobility $\mu_1$) and moves collectively towards the north-east at speed $\mu_2$; individuals reaching the boundary leave the region. Their density $u(\mu; x, t)$ solves, on $\Omega = (0, 1)^2$, $t \in (0, 0.5)$,
$$\partial_t u - \mu_1 \Delta u + \mu_2 \mathbf{b} \cdot \nabla u = 0, \qquad u = 0 \text{ on } \partial \Omega, \qquad \mathbf{b} = (1, 1)/\sqrt{2},$$
with a Gaussian initial density and $\mu \in [0.01, 0.05] \times [0.2, 1]$; $P^1$ FE ($NN = 6241$), implicit Euler, 50 time steps. Training: 40 parameters $\times$ 50 time steps; POD in $L^2$, $N_{rb} = 10$ ($\varepsilon_{lost} = 10^{-4}$); MLP with 3 hidden layers of 64 neurons, inputs $(\mu_1, \mu_2, t)$ (this is the second practical).

[FIGURE page 7: contenu non extrait automatiquement]
*Figure 3.4 labels:*
- Left top row: `HR, t = 0.05`, `POD-NN, N_rb = 10`, `|error|`
- Left bottom row: `HR, t = 0.50`, `POD-NN, N_rb = 10`, `|error|`
- Right plot: x-axis `t` (`0.0, 0.1, 0.2, 0.3, 0.4, 0.5`), y-axis `relative L^2 error` ($10^{-2}$, $10^{-1}$), legend: `POD-NN (mean over test set)`, `POD-Galerkin (mean)`, `projection onto V_rb (mean)`.

**Figure 3.4:** Left: HR and POD–NN solutions for a test parameter at two times, and their difference. Right: relative errors on the test set versus time: POD–NN (band: min–max), POD-Galerkin, and projection onto $V_{rb}$.

The mean relative error of POD–NN (1.2%) is close to the projection error (1.0%) and to the POD-Galerkin error (1.2%): the network has learned the reduced coefficients accurately, without any access to the FE operators. One online evaluation (the whole trajectory) takes $\approx 2\text{ ms}$. The same approach, enriched with an error estimator, has been applied to the 2D shallow-water equations for real-time flood forecasting, for example [1].

## 3.4 Model reduction with auto-encoders
*[Indispensable]*

### 3.4.1 Auto-encoders
An auto-encoder (AE) is a neural network trained to reproduce its input through a low-dimensional latent space: an encoder $F^E : \mathbf{R}^{NN} \to \mathbf{R}^{N_{rb}}$ followed by a decoder $F^D : \mathbf{R}^{N_{rb}} \to \mathbf{R}^{NN}$, with parameters $(W_E, W_D)$ trained on the snapshots:
$$\min_{W_E, W_D} \sum_{m=1}^M \big\|U_h^m - F^D\big(W_D; F^E(W_E; U_h^m)\big)\big\|_2^2. \tag{3.4.1}$$

The decoder image $\{F^D(z),\, z \in \mathbf{R}^{N_{rb}}\}$ is a non-linear manifold of dimension $N_{rb}$ in $\mathbf{R}^{NN}$. For fields on a mesh, the encoder is often convolutional (down-sampling) and the decoder transposed-convolutional (up-sampling).

<!-- page 8 -->
*(Book p. 26)*

[FIGURE page 8: contenu non extrait automatiquement]
*Figure 3.5 diagram:*
- `U_h ∈ R^{NN}` $\to$ `encoder F^E` $\to$ `z` (`latent R^{N_{rb}}`) $\to$ `decoder F^D` $\to$ `\widehat{U}_h ∈ R^{NN}`, with `regression G: μ ↦ z` pointing into `z`.

**Figure 3.5:** An auto-encoder. For model reduction, a regression network $G$ predicts the latent coordinates from the parameters; online, $U_h(\mu) \approx F^D(G(\mu))$.

### 3.4.2 Linear auto-encoders and the POD
*[Indispensable]*

A *linear* AE has one linear layer in each part, without activation: $F^E(U) = W_1 U$, $F^D(z) = W_2 z$, $W_1 \in \mathcal{M}_{N_{rb} \times NN}$, $W_2 \in \mathcal{M}_{NN \times N_{rb}}$, and the loss is $\|\mathbf{S} - W_2 W_1 \mathbf{S}\|_F^2$. By Theorem 2.2, its minimum is reached when $W_2 W_1$ is the projector onto the $N_{rb}$ first POD modes: *a linear AE learns the POD space*. With an $L^2$ regularization, more is true.

**Theorem 3.3 ([10]).** *Consider $\mathcal{L}_\lambda(W_1, W_2) = \|\mathbf{S} - W_2 W_1 \mathbf{S}\|_F^2 + \lambda(\|W_1\|_F^2 + \|W_2\|_F^2)$. At any critical point, $W_1 = W_2^T$. At the global minima, the left singular vectors of the decoder $W_2$ are the first left singular vectors of $\mathbf{S}$ (the POD modes, for the singular values larger than $\sqrt{\lambda}$).*

In practice, gradient-based training recovers the leading modes quickly and the low-energy ones very slowly [2] (practical, bonus question).

**Comment.** This result is elegant: the POD, i.e. the SVD, is exactly what the simplest auto-encoder learns, which places the AE in the continuity of the previous chapters and suggests that a non-linear AE, rich enough to contain the linear one, should do at least as well as the POD, provided the training succeeds. In practice, however, a linear AE is of no use for model reduction: it recovers the POD space at a much higher cost (and only slowly for the low-energy modes), whereas the SVD gives it directly and exactly. Auto-encoders are used precisely for their *non-linear* approximation capacities: deep architectures with non-linear activations (ReLU, ELU, $\dots$), convolutional layers, etc., which can represent curved manifolds and overcome the Kolmogorov barrier (Fig. 3.1).

### 3.4.3 Reduction with auto-encoders

> **Algorithm 3.2 — Auto-encoder reduced model**
>
> Following e.g. [7].
>
> **Offline phase**
> 1. Compute the snapshots $U_h^m = U_h(\mu_m)$ (many: training a deep AE is data-hungry).
> 2. Train the AE (3.4.1); the latent coordinates of the snapshots are $z_m = F^E(U_h^m)$.
> 3. Train a regression network $G : \mathbf{R}^d \to \mathbf{R}^{N_{rb}}$ on the pairs $(\mu_m, z_m)$.
>
> **Online phase**
> $z = G(\mu)$, then $U_h(\mu) \approx F^D(z)$. The encoder is used offline only.

<!-- page 9 -->
*(Book p. 27)*

[FIGURE page 9: contenu non extrait automatiquement]
*Figure 3.6 labels:*
- Left plot: x-axis `reduced dimension N_rb` (`1, 2, 3, 4, 5, 6, 7, 8`), y-axis `relative reconstruction error` ($10^{-2}$, $10^{-1}$, $10^0$), legend: `POD (linear space)`, `auto-encoder (non-linear)`.
- Right plot: x-axis `0.0, 0.2, 0.4, 0.6, 0.8, 1.0`, legend: `snapshot`, `POD, N_rb = 2`, `AE, latent dim. 2`.

**Figure 3.6:** Translated pulse of Fig. 1.3 (200 snapshots). Left: reconstruction error of the POD and of a small dense AE versus the reduced dimension. Right: with 2 latent coordinates, the AE reproduces a snapshot, the POD cannot.

*[Indispensable]*
Since the family is described by a single parameter (the position), a non-linear manifold of dimension 1 or 2 suffices, whereas the POD error is still close to 50% with 8 modes (Fig. 3.6): auto-encoders may overcome the Kolmogorov barrier. The price is a costly and delicate training, the absence of error estimates and of physical guarantees; adding physical constraints in the training (physics-informed ML) is an active research topic.

## 3.5 To go further: physics-aware hybrids
*[To go further]*

POD–NN and auto-encoders are purely *data-driven*: the PDE is only used to compute the snapshots. Online, nothing ensures that the prediction satisfies the equation, and the error can only be assessed empirically, on test sets. Several approaches re-inject the physics.

**Projecting the PDE onto the learned manifold.** Keep the decoder, $U_h \approx F^D(z)$, but compute $z(\mu)$ by solving the equations, by Galerkin projection or by minimizing the residual, $\min_z \|A^\mu F^D(z) - F^\mu\|$ (*manifold Galerkin / LSPG* [11]). This is intrusive and requires hyper-reduction to be fast online, but the HR residual gives an error indicator.

**Physics in the loss function.** Train the network with a data term plus a residual term [6],
$$\mathcal{L} = \sum_m \big\|U_h^m - \widehat{U}(\mu_m)\big\|^2 + \lambda \sum_{\mu \in \mathbf{P}_{res}} \big\|A^\mu \widehat{U}(\mu) - F^\mu\big\|_*^2, \qquad \widehat{U}(\mu) = B_{rb}\mathcal{N}(\mu)\ \text{or}\ F^D(G(\mu)),$$
This is in the spirit of physics-informed neural networks (PINNs). The residual can be evaluated at parameters $\mathbf{P}_{res}$ *without* snapshots (fewer HR solutions), and is cheap for affine problems (see also Remark 3.2). The choice of the weight $\lambda$ and of the norm $\|\cdot\|_*$ (a dual norm) is delicate, as for PINNs.

**Structured reduced models.** Quadratic manifolds, $U_h \approx Vq + W(q \otimes q)$, a minimal and interpretable non-linear representation [3]; *operator inference*, which learns reduced operators with the polynomial structure dictated by the PDE [12]; sparse latent dynamics (SINDy auto-encoders [5]); auto-encoders preserving conservation or symplecticity.

**Physics in the geometry.** For transport, shift or register the snapshots along the characteristics before the POD (*shifted POD* [14], registration methods): the translated pulses then collapse onto a few modes.

<!-- page 10 -->
*(Book p. 28)*

*[To go further]*
In all cases, the equation acts both as a regularization (fewer data, better extrapolation) and as a control (the residual measures the quality of a prediction).

## 3.6 Synthesis
*[Indispensable]*

| | POD-Galerkin | POD–NN | Auto-encoder |
| --- | --- | --- | --- |
| approximation set | linear space | linear space | non-linear manifold |
| reduced coefficients | reduced system (Galerkin) | regression (NN) | latent regression + decoder |
| HR scheme | FE (Galerkin) | any: FE, FV, FD | any: FE, FV, FD |
| access to the HR code | intrusive | snapshots only | snapshots only |
| non-linear PDE | delicate: hyper-reduction (EIM/DEIM), stability not guaranteed | yes | yes |
| transport-dominated | many modes | many modes | few latent coordinates in principle; training delicate |
| offline cost | snapshots + SVD | snapshots + SVD + NN training | snapshots + AE and regression training (larger, more snapshots) |
| online cost | $\mathcal{O}(QN_{rb}^2 + N_{rb}^3)$ | one NN evaluation | one NN evaluation |
| error control | a-priori, certified a-posteriori: linear (coercive, affine) problems; limited otherwise | empirical (test sets) | empirical (test sets) |
| PDE used online | yes: reduced equations solved for each $\mu$ | no: physics through the snapshots only (unless residual loss) | no: idem (unless residual loss or manifold Galerkin/LSPG) |

**[Optional] Software.** Open-source Python libraries implement these methods, e.g. RBniCS[^1] (on top of FEniCS), pyMOR[^2] and EZyRB[^3] (non-intrusive POD-based methods). The practicals of this course use only `numpy`, `scipy` and `PyTorch`, to see every step.

[^1]: https://www.rbnicsproject.org
[^2]: https://pymor.org
[^3]: https://github.com/mathLab/EZyRB

<!-- page 11 -->
*(Book p. 29)*

> **[Indispensable] In a nutshell**
> - POD-Galerkin is intrusive and limited to (affine) linear problems unless hyper-reduction is used.
> - POD-Galerkin is a Galerkin projection: it is natural for FE (variational) discretizations, but not for Finite Volume schemes (no bilinear form, loss of local conservation and of upwind stability).
> - POD–NN learns $\mu\ (\text{or } (\mu, t)) \mapsto B_{rb}^T U_h$: non-intrusive; error $=$ projection $+$ regression. It only needs snapshots, hence applies equally to FE, FV or finite-difference codes, used as black boxes.
> - A (regularized) linear AE recovers the POD space; non-linear AEs learn non-linear manifolds and can beat the POD on transport problems.
> - Physics-aware hybrids (projection onto the learned manifold, residual losses, structured models) re-inject the equation: better extrapolation, fewer data, error control. These are more complex approaches, still evolving: active research topics.

## 3.7 Exercises
*(Light grey: not part of this reading)*

*Hints and solutions: see the exercise sheets.*

**Exercise 3.1 (Error of the POD–NN method).** Let $B_{rb} \in \mathcal{M}_{NN \times N_{rb}}$ with $B_{rb}^T B_{rb} = I$ (Euclidean case), $U_h^\mu$ the HR solution and $\mathcal{N}(\mu) \in \mathbf{R}^{N_{rb}}$ the output of the trained network.

1. Show that $\|B_{rb} v\|_2 = \|v\|_2$ for all $v \in \mathbf{R}^{N_{rb}}$.
2. Show that $\|U_h^\mu - B_{rb}\mathcal{N}(\mu)\|_2^2 = \|U_h^\mu - B_{rb} B_{rb}^T U_h^\mu\|_2^2 + \|B_{rb}^T U_h^\mu - \mathcal{N}(\mu)\|_2^2$.
3. In the crowd dynamics example (Section 3.3.2), the projection error is 1.0% and the POD–NN error 1.2%. Is it worth increasing $N_{rb}$? Improving the training?
