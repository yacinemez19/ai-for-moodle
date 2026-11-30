<!-- page 1 -->
PDE Model Reductions – ModIA – J. Monnier – 2026–2027

# Reading guide – session S3
**Non-intrusive and non-linear reductions**

Before the session, read the extracted booklet of the session (file `S3-extracted-booklet.pdf`) (pages of the course book), about one hour, with the guiding questions below in mind. The session opens with a short quiz (10 minutes) on the indispensable parts. The answers to the guiding questions follow, after a page break: read them after the booklet.

- **Indispensable:** to be read carefully (the quiz is about these parts)
- **Optional:** context, examples; read if you have time
- **To go further:** for the curious, not required
- **Aa (light grey):** not part of this reading (exercises: done in class)

## Before the session: read the book (about 1 hour)

| Read | pages | What you must retain |
| --- | --- | --- |
| §3.1 Limits of POD-Galerkin | p. 21 | intrusivity, non-linearity, transport; linear vs non-linear representations (Fig. 3.1). |
| §3.2 The POD–NN method | p. 22 | the learned map $\mu \mapsto B_{rb}^T U_h(\mu)$; Algorithm 3.1; the error splitting (Proposition 3.1). Remark 3.2 is optional. |
| §3.3 Applications | p. 24 | POD–NN vs POD-Galerkin on the running example: when does each win? Crowd dynamics: the figures. |
| §3.4 Auto-encoders | p. 25 | encoder, decoder, latent space; linear AE and POD (Theorem 3.3: statement and comment); Algorithm 3.2. |
| §3.6 Synthesis | p. 28 | the comparison table. §3.5 (physics-aware hybrids) is optional. |

*Prerequisites (ModIA):* multi-layer perceptron, training by gradient descent.

## Guiding questions: keep them in mind while reading

1. What are the limits of POD-Galerkin? What is the difference between a linear and a non-linear reduced representation?
2. In the POD–NN method, what does the network learn? What is done offline, what online, and why is the method called non-intrusive?
3. Into which two parts does the POD–NN error split? What does the comparison with POD-Galerkin on the running example show?
4. What are the encoder, the decoder and the latent space of an auto-encoder? Which parts are used online? What does a linear auto-encoder learn?
5. Using the synthesis table: which method would you choose for a non-linear Finite Volume code, for a linear affine FE model requiring a certified error, for a transport-dominated problem?

<!-- page 2 -->
# Answers to the guiding questions

## 1. Limits of POD-Galerkin; linear versus non-linear representations

- *Intrusivity:* the online phase needs the operators $A_q, F_q$ of the HR code and an affine decomposition; industrial or legacy codes rarely give access to them, and Finite Volume codes have no bilinear form to project.
- *Non-linearity:* for $A^\mu(U_h) U_h = F^\mu$, each Newton iteration of the reduced model evaluates $A^\mu(B_{rb} U_{rb})$ on the $NN$ degrees of freedom: the online cost depends on $NN$ again, unless hyper-reduction (DEIM) is used.
- *Transport:* the Kolmogorov width decays slowly, so many modes are needed, whatever the way the coefficients are computed.

A *linear* representation reads $u_h(\mu) \approx \sum_n \alpha_n(\mu)\,\xi_n$: fixed modes, the coefficients may depend non-linearly on $\mu$, but the approximation set is the linear space $V_{rb}$. A *non-linear* representation reads $u_h(\mu) \approx F^D(z(\mu))$, with $F^D$ a non-linear map (a decoder): the approximation set is a curved manifold of dimension $N_{rb}$. Example: 15 points on an arc of circle, the best line leaves a 59% error, while a curve contains all of them (Fig. 3.1).

## 2. The POD–NN method

The POD basis $B_{rb}$ is built from the snapshots as in Chapter 2. A neural network $\mathcal{N}$ (a multi-layer perceptron) learns the map

$$\mu\ (\text{or } (\mu, t)) \longmapsto B_{rb}^T U_h(\mu) \in \mathbf{R}^{N_{rb}},$$

the coordinates of the projection of the HR solution onto the POD space ($B_{rb}^T N_h U_h$ for a general inner product).

*Offline:* HR solutions on training, validation and test parameters (the HR code is used as a black box); POD; training pairs $(\mu_m, B_{rb}^T U_h(\mu_m))$, normalized; training (MSE loss, Adam). *Online:* $U_{rb} = \mathcal{N}(\mu)$, then $U_h \approx B_{rb} \mathcal{N}(\mu)$: one network evaluation, no equation solved.

*Non-intrusive:* only the snapshots are needed, never the operators of the code. Hence the method is the same for linear and non-linear PDEs, FE, FV or finite-difference codes, affine or not. The price: many snapshots, no a-posteriori error estimate, no physical law satisfied by construction.

## 3. Error splitting; POD–NN versus POD-Galerkin

If $B_{rb}^T B_{rb} = I$,

$$\|U_h - B_{rb} \mathcal{N}\|^2 = \underbrace{\|U_h - B_{rb} B_{rb}^T U_h\|^2}_{\text{projection (POD), decreases with } N_{rb}} + \underbrace{\|B_{rb}^T U_h - \mathcal{N}\|^2}_{\text{regression (NN), depends on the training}}.$$

<!-- page 3 -->
Increasing $N_{rb}$ is useless when the regression error dominates.

On the running example (Fig. 3.3): up to $N_{rb} \approx 12$ (error $\approx 0.7\%$), POD–NN, POD-Galerkin and the projection give the same error; beyond, POD–NN saturates at $\approx 0.4\text{--}0.5\%$ (regression error of a network trained on 100 samples), while POD-Galerkin keeps converging ($0.08\%$ for $N_{rb} = 20$), because it solves the equation for each $\mu$. For this linear, affine problem, POD-Galerkin is the method of choice. For non-linear or non-affine problems, POD-Galerkin loses its online efficiency (unless hyper-reduction) and part of its guarantees: POD–NN becomes the method to adopt, provided enough snapshots are available.

## 4. Auto-encoders

An auto-encoder is a network trained to reproduce its input through a low-dimensional latent space $\mathbf{R}^{N_{rb}}$: an encoder $F^E : \mathbf{R}^{NN} \to \mathbf{R}^{N_{rb}}$, then a decoder $F^D : \mathbf{R}^{N_{rb}} \to \mathbf{R}^{NN}$, trained on the snapshots by minimizing $\sum_m \|U_h^m - F^D(F^E(U_h^m))\|^2$.

For model reduction, a regression network $G : \mu \mapsto z$ is trained on the latent coordinates $z_m = F^E(U_h^m)$ of the snapshots. Online: $z = G(\mu)$, then $U_h(\mu) \approx F^D(z)$. The encoder is used offline only (it needs $U_h$, unknown online).

A linear AE (no activation) minimizes $\|\mathbf{S} - W_2 W_1 \mathbf{S}\|_F^2$: by Schmidt–Eckart–Young, its best solution projects onto the $N_{rb}$ first POD modes. It learns the POD space, at a much higher cost than the SVD: auto-encoders are useful only through their non-linearity, which can represent curved manifolds. For the translated pulse, 2 latent coordinates suffice, while the POD error is still $\approx 50\%$ with 8 modes (Fig. 3.6).

## 5. Which method for which problem?

- *Non-linear Finite Volume code:* POD–NN. It only needs snapshots (the code is a black box) and handles non-linear models; POD-Galerkin would need the assembled operators, hyper-reduction, and has no Céa-type error analysis for FV schemes.
- *Linear affine FE model, certified error required:* POD-Galerkin. The PDE is solved online, the online cost is $\mathcal{O}(Q N_{rb}^2 + N_{rb}^3)$, and a certified a-posteriori bound is available for linear coercive affine problems. POD–NN and AEs only offer empirical errors (test sets).
- *Transport-dominated problem:* linear spaces (POD-Galerkin and POD–NN) need many modes; an auto-encoder may need only a few latent coordinates, at the price of a delicate training and without error control (or a physics-aware variant, e.g. shifted POD, §3.5).
