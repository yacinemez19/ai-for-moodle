<!-- page 1 -->

# Exercise of the session S2 – The Proper Orthogonal Decomposition (POD)

*This exercise gathers Exercises 2.1, 2.2 and 2.3 of the book. Part A by hand, part B in general, part C on numbers.*

## Notations and equations of the book (Chapter 2)

- **SVD (§2.1):** any $A \in \mathcal{M}_{N\times M}$ reads $A = L\Sigma R^T = \sum_{i=1}^r \sigma_i l_i r_i^T$, $r = \operatorname{rank}(A)$, $\sigma_1 \geq \sigma_2 \geq \cdots \geq 0$, $L = (l_1 \mid \cdots \mid l_N)$ and $R = (r_1 \mid \cdots \mid r_M)$ orthogonal, and (2.1.1)

$$A r_i = \sigma_i l_i, \qquad A^T l_i = \sigma_i r_i, \qquad A^T A r_i = \sigma_i^2 r_i, \qquad A A^T l_i = \sigma_i^2 l_i.$$

- **Schmidt–Eckart–Young (Theorem 2.2):** $A_k = \sum_{i=1}^k \sigma_i l_i r_i^T$ satisfies

$$\|A - A_k\|_F^2 = \min_{\operatorname{rank}(B) \leq k} \|A - B\|_F^2 = \sum_{i=k+1}^r \sigma_i^2.$$

- **POD problem (2.2.1):** snapshots $\mathbf{u}_{\mu,1}, \ldots, \mathbf{u}_{\mu,M}$, $\mathbf{S} = (\mathbf{u}_{\mu,1} \mid \cdots \mid \mathbf{u}_{\mu,M}) \in \mathcal{M}_{NN \times M}$, inner product $(u, v)_{N_h} = u^T N_h v$ ($N_h = I$: Euclidean):

$$\min_{B \in \mathcal{M}_{NN \times N_{rb}},\, B^T N_h B = I} \sum_{m=1}^M \left\| \mathbf{u}_{\mu,m} - B B^T N_h \mathbf{u}_{\mu,m} \right\|_{N_h}^2.$$

- **POD theorem (Theorem 2.3):** correlation matrix $\mathbf{C} = \mathbf{S}^T N_h \mathbf{S} \in \mathcal{M}_M$, eigenpairs $(\lambda_m, r_m)$, $\lambda_1 \geq \cdots \geq \lambda_M \geq 0$, $\|r_m\|_2 = 1$;

$$\xi_m = \frac{1}{\sqrt{\lambda_m}} \mathbf{S} r_m, \qquad B_{rb} = (\xi_1 \mid \cdots \mid \xi_{N_{rb}}), \qquad \sum_{m=1}^M \left\| \mathbf{u}_{\mu,m} - B_{rb} B_{rb}^T N_h \mathbf{u}_{\mu,m} \right\|_{N_h}^2 = \sum_{m=N_{rb}+1}^M \lambda_m.$$

- **Energy criterion (2.3.1):** $N_{rb}$ is the smallest integer such that $R(N_{rb}) = \sum_{i=1}^{N_{rb}} \lambda_i \big/ \sum_{i=1}^M \lambda_i \geq 1 - \varepsilon_{lost}$.

## Exercise S2 (POD by hand, projection error and choice of $N_{rb}$)

*Part A – POD by hand.* Consider the $M = 2$ snapshots $s_1 = (1, 1, 0)^T$, $s_2 = (1, 0, 1)^T$ in $\mathbf{R}^3$ (Euclidean inner product, $N_h = I$) and $\mathbf{S} = (s_1 \mid s_2) \in \mathcal{M}_{3\times 2}$.

1. Compute the correlation matrix $\mathbf{C} = \mathbf{S}^T \mathbf{S}$, its eigenvalues $\lambda_k = \sigma_k^2$ and eigenvectors $r_k$.
2. Deduce the POD modes $\xi_k = \sigma_k^{-1} \mathbf{S} r_k$ and check that they are orthonormal.
3. With $N_{rb} = 1$, compute the projection error $\sum_j \|s_j - \xi_1 \xi_1^T s_j\|^2$ and compare it with $\lambda_2$. Which fraction of the “energy” of the snapshots is captured?

*Part B – Projection error, in general.* Let $\mathbf{S} = L \Sigma R^T$ be a SVD of $\mathbf{S} \in \mathcal{M}_{NN \times M}$, with left singular vectors $(\xi_k)_k$, right singular vectors $(r_k)_k$, and $\Pi_N = \sum_{k=1}^N \xi_k \xi_k^T$.

4. Show that

$$\sum_{j=1}^M \|s_j - \Pi_N s_j\|^2 = \|\mathbf{S} - \Pi_N \mathbf{S}\|_F^2 = \sum_{k > N} \sigma_k^2.$$

5. Compare with the Schmidt–Eckart–Young theorem: can another space of dimension $N$ do better on the snapshots?

*Part C – Choice of $N_{rb}$.* The eigenvalues of a correlation matrix are $\lambda_k = 10^{1-k}$, $k = 1, \ldots, 6$.

6. Find the smallest $N_{rb}$ satisfying the energy criterion $\sum_{k \leq N_{rb}} \lambda_k \big/ \sum_k \lambda_k \geq 1 - \varepsilon_{lost}$, for $\varepsilon_{lost} = 10^{-3}$.
7. What is then the relative projection error $\|\mathbf{S} - \Pi_{N_{rb}} \mathbf{S}\|_F / \|\mathbf{S}\|_F$? Comment.

<!-- page 2 -->

## Hints

1. $\mathbf{C}$ is a $2 \times 2$ symmetric matrix of the form $\begin{pmatrix} a & b \\ b & a \end{pmatrix}$: its eigenvectors are $(1, \pm 1)/\sqrt{2}$.
2. $\sigma_k = \sqrt{\lambda_k}$. Compute $\xi_1 \cdot \xi_2$ and $\|\xi_k\|$.
3. Compute $\xi_1^T s_j$, then the vectors $s_j - (\xi_1^T s_j)\xi_1$. The captured energy is $\lambda_1 / (\lambda_1 + \lambda_2)$.
4. Write $\mathbf{S} = \sum_k \sigma_k \xi_k r_k^T$ (sum of rank-one matrices) and compute $\Pi_N \xi_k$. Recall that $\|A\|_F^2 = \operatorname{tr}(A^T A) = \sum_j \|\text{column } j\|^2$, and use the orthonormality of $(\xi_k)$ and of $(r_k)$.
5. $\Pi_N \mathbf{S}$ has rank $\leq N$.
6. Compute the cumulated sums $1, 1.1, 1.11, \ldots$
7. Use question 4 and $\|\mathbf{S}\|_F^2 = \sum_k \sigma_k^2 = \sum_k \lambda_k$.
