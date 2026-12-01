<!-- page 1 -->
# Exercise of the session S3 – Non-intrusive and non-linear reductions

*Part A is Exercise 3.1 of the book; parts B and C illustrate §3.4 (Theorem 3.3 and Fig. 3.1).*

> **Notations and equations of the book (Chapters 2 and 3)**
>
> **POD basis** (Chapter 2, Euclidean case $N_h = I$): snapshot matrix $\mathbf{S} \in \mathcal{M}_{NN \times M}$, singular values $\sigma_1 \ge \sigma_2 \ge \dots$, POD modes $\xi_k$ (left singular vectors of $\mathbf{S}$), $B_{rb} = (\xi_1 \mid \cdots \mid \xi_{N_{rb}}) \in \mathcal{M}_{NN \times N_{rb}}$, $B_{rb}^T B_{rb} = I$; $B_{rb} B_{rb}^T$ is the orthogonal projector onto $V_{rb}$, and $B_{rb}^T U$ contains the coordinates of the projection of $U$.
>
> **Schmidt–Eckart–Young** (Theorem 2.2): for $A = \sum_i \sigma_i l_i r_i^T$ (SVD) and $A_k = \sum_{i \le k} \sigma_i l_i r_i^T$, $\|A - A_k\|_F^2 = \min_{\operatorname{rank}(B) \le k} \|A - B\|_F^2 = \sum_{i > k} \sigma_i^2$.
>
> **POD–NN** (3.2.1, Algorithm 3.1): a network $\mathcal{N}$ is trained to approximate the map
> $$\pi : \mu \in \mathbf{P} \longmapsto B_{rb}^T U_h(\mu) \in \mathbf{R}^{N_{rb}}; \qquad \text{online: } U_{rb} = \mathcal{N}(\mu), \quad U_h(\mu) \approx B_{rb} \mathcal{N}(\mu).$$
> Projection error (POD): $\|U_h(\mu) - B_{rb} B_{rb}^T U_h(\mu)\|_2$; regression error (NN): $\|B_{rb}^T U_h(\mu) - \mathcal{N}(\mu)\|_2$ (Proposition 3.1).
>
> **Auto-encoder** (3.4.1): encoder $F^E : \mathbf{R}^{NN} \to \mathbf{R}^{N_{rb}}$, latent variable $z$, decoder $F^D : \mathbf{R}^{N_{rb}} \to \mathbf{R}^{NN}$, trained on the snapshots:
> $$\min_{W_E, W_D} \sum_{m=1}^M \big\|U_h^m - F^D\big(W_D; F^E(W_E; U_h^m)\big)\big\|_2^2;$$
> the image of the decoder is a non-linear manifold of dimension $N_{rb}$ in $\mathbf{R}^{NN}$. Online: $U_h(\mu) \approx F^D(G(\mu))$, $G$ a regression network $\mu \mapsto z$.
>
> **Linear auto-encoder** (§3.4): $F^E(U) = W_1 U$, $F^D(z) = W_2 z$, $W_1 \in \mathcal{M}_{N_{rb} \times NN}$, $W_2 \in \mathcal{M}_{NN \times N_{rb}}$, loss $\|\mathbf{S} - W_2 W_1 \mathbf{S}\|_F^2$.

## Exercise S3 (POD–NN error, linear and non-linear auto-encoders)

*Part A – Error of the POD–NN method.* Let $B_{rb} \in \mathcal{M}_{NN \times N_{rb}}$ with $B_{rb}^T B_{rb} = I$ (Euclidean case), $U_h^\mu$ the HR solution and $\mathcal{N}(\mu) \in \mathbf{R}^{N_{rb}}$ the output of the trained network.

1. Show that $\|B_{rb} v\|_2 = \|v\|_2$ for all $v \in \mathbf{R}^{N_{rb}}$.
2. Show that $\|U_h^\mu - B_{rb} \mathcal{N}(\mu)\|_2^2 = \|U_h^\mu - B_{rb} B_{rb}^T U_h^\mu\|_2^2 + \|B_{rb}^T U_h^\mu - \mathcal{N}(\mu)\|_2^2$.
3. In the crowd dynamics example (§3.3.2), the projection error is 1.0% and the POD–NN error 1.2%. Is it worth increasing $N_{rb}$? Improving the training?

*Part B – A linear auto-encoder learns the POD space.* Let $\mathbf{S} \in \mathcal{M}_{NN \times M}$ be the snapshot matrix, with singular values $\sigma_1 \ge \sigma_2 \ge \dots$ A linear AE with latent dimension $N$ is given by $W_1 \in \mathcal{M}_{N \times NN}$ (encoder) and $W_2 \in \mathcal{M}_{NN \times N}$ (decoder); its loss is $\mathcal{L}(W_1, W_2) = \|\mathbf{S} - W_2 W_1 \mathbf{S}\|_F^2$.

4. Show that $\operatorname{rank}(W_2 W_1 \mathbf{S}) \le N$, and deduce that $\mathcal{L}(W_1, W_2) \ge \sum_{k > N} \sigma_k^2$.
5. Let $B = (\xi_1 \mid \cdots \mid \xi_N)$ contain the $N$ first POD modes. Show that $W_1 = B^T$, $W_2 = B$ reaches this lower bound. Is the minimizer unique? Conclude.

*Part C – A curved manifold.* Consider the $M = 3$ snapshots on the unit circle of $\mathbf{R}^2$
$$s_j = (\cos \theta_j, \sin \theta_j)^T, \qquad \theta_j \in \big\{0, \tfrac{\pi}{4}, \tfrac{\pi}{2}\big\}.$$

6. Compute the first POD mode and the relative projection error of the snapshots with $N = 1$ mode.
7. Find an encoder $F^E : \mathbf{R}^2 \to \mathbf{R}$ and a decoder $F^D : \mathbf{R} \to \mathbf{R}^2$ (non-linear) which reproduce the three snapshots exactly with a latent space of dimension 1. What is the image of $F^D$?

<!-- page 2 -->
8. Relate this toy example to the translated pulses of Fig. 3.1.

> **Hints.**
> 1. $\|B_{rb} v\|_2^2 = v^T B_{rb}^T B_{rb} v$.
> 2. Write $U_h - B_{rb} \mathcal{N} = (U_h - B_{rb} B_{rb}^T U_h) + B_{rb}(B_{rb}^T U_h - \mathcal{N})$ and show that the two terms are orthogonal (apply $B_{rb}^T$ to the first one). Then Pythagoras.
> 3. Squared errors add: compute the regression error.
> 4. $W_2$ has $N$ columns. Then apply the Schmidt–Eckart–Young theorem.
> 5. $B B^T$ is the orthogonal projector onto the $N$ first POD modes: use the projection error of Session S2 (Exercise S2, question 4). For uniqueness, replace $W_1$ by $G W_1$ and $W_2$ by $W_2 G^{-1}$, $G$ invertible.
> 6. Here $NN = 2 < M = 3$: diagonalize directly the $2 \times 2$ matrix $\mathbf{S} \mathbf{S}^T = \sum_j s_j s_j^T$ (same non-zero eigenvalues as $\mathbf{S}^T \mathbf{S}$). The total energy is $\sum_j \|s_j\|^2$.
> 7. Use the angle $\theta$ as latent coordinate.
> 8. One parameter, a curve which turns in many directions of $\mathbf{R}^{NN}$.
