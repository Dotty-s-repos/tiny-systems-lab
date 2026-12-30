# Numbers Have Neighbours

Synthetic addition experiment inspired by the difference between knowing a symbol and understanding a scale. Evaluate all digit pairs 0–9, with 16 unordered distinct pairs withheld in both orders (68 ordered training, 32 held-out). The seeded split keeps at least one training pair for each possible sum, and every digit is represented. There is no external data.

Each of 12 dense networks has exactly 1,299 parameters (20 input bits, 32 tanh hidden units, 19 logits), and trains with full-batch Adam, learning rate 0.02, fixed 500 steps and matched seeds 13, 29, 71. One-hot vs thermometer input; categorical cross-entropy vs independent threshold binary cross-entropy. Ordinal prediction is the count of nonnegative logits (19 thresholds, 1–19, not forced monotonic). Both ordinal and categorical use equal-sized architectures. Their losses are differently scaled by design; this is not a matched gradient optimization claim.

| Input | Output | Training exact | Held-out exact | Held-out carry correct |
|---|---|---:|---:|---:|
| One-hot | Categorical | 204/204 | 0/96 | 79/96 |
| Thermometer | Categorical | 204/204 | 0/96 | 83/96 |
| One-hot | Ordinal | 204/204 | 28/96 (12,9,7) | 93/96 |
| Thermometer | Ordinal | 204/204 | 26/96 (8,13,5) | 86/96 |

The zero is not evidence that all one-hot or categorical models cannot generalize; it is a negative result for this particular fixed split and training setup. The ordinal target improved exact predictions on the same split, but most remain wrong. A deliberately task-aware affine least-squares baseline with two raw digits plus intercept obtains 32/32 after rounding, coefficients approximately [0,1,1]. This is unsurprising because addition is affine; it does not have matching size and is not a neural comparison. Ordinary symbolic addition needs no training.

Open `desk.html` offline: summaries, actual weight inference, accessible table with held-out markings, inspect one case and reversal. No network, score submission or audio. Reproduce `OPENBLAS_NUM_THREADS=1 python train.py`, `python build.py`, `node test.js`, `node test-ui.js`. The fresh training output and desk build were byte identical; 1,764 independent JS inference/split/aggregate checks and 1,185 mock UI checks passed. Live Chrome and touch testing pending.
