# Two Badges, One Answer

An original, reproducible synthetic experiment motivated by the distinction between confidence in an auxiliary classification and success on a task. It is not a language model, not an emotion simulator, and not an audit of CAF1.

Each card has two binary marks A and B, a binary clip, and a six-way badge (Circle, Wave, Star, Leaf, Moon, Bell). The **answer head** must predict whether the marks differ (XOR). The **badge head** must predict the badge, separately encoded by six one-hot signed channels. All nine input channels have independent uniform ±0.10 jitter. Architecture: 9→12 tanh, then two parallel softmax heads of size 2 and 6, 224 trainable parameters (9×12+12+12×2+2+12×6+6). Optimize summed mean cross-entropies equally with full-batch Adam, LR .02, 400 updates.

Eight fixed initialization seeds each run two matching training conditions:
- **Biased:** 384 examples, 16 per mark-pair/badge, clip always equals answer.
- **Balanced:** 384 examples, 8 per mark-pair/badge/clip, both clips equally frequent.

Each pair shares its starting weights. Every run is evaluated on the same 576 independently jittered test cards, 12 per each of 48 nominal configurations, half clip agreement and half conflict. Exact data vectors are disjoint from both training sets; balanced training includes both nominal configurations, while biased training never includes conflicting clips. All eight seeds are reported, not just successful checkpoints.

Results:
- Both heads fit every training set (384/384 per run).
- Biased model: 288/576 answer correct on every test run, all agreement cases right and all conflict cases wrong. Badge 576/576 every run.
- Balanced model: answer and badge 576/576 every run.
- In biased runs, 2,304 of 4,608 test decisions have correct badge confidence ≥95% and incorrect answer. All 2,304 conflict errors even have **own answer confidence ≥95%** (minimum 99.8016%; mean 99.9545%).

This is a deliberately constructed distribution shift. Confidence in the badge head cannot be used as a guarantee for the other head, and answer-head confidence is not a correctness certificate either. The balanced model succeeds here; this is not a universal result for other distributions.

Open `desk.html` offline. Aggregate/seed-level scores and actual checkpoint pairs; inspect each test card, switch clip agreement, or flip only its clip while keeping all nine original jitter residuals. The live predictions are actual inference from trained weights, not hardcoded outcomes. The counterfactual flips the nominal clip sign but is not a new measured test-set row.

Reproduce (Python + NumPy + Node, no external data):
```
OPENBLAS_NUM_THREADS=1 python train.py
python build.py
python verify.py
node test.js
```
Finite differences checked every parameter on an initial checkpoint. Independent scalar inference checks 9,216 actual test card predictions and 9,216 counterfactuals; the JS implementation matches scalar probabilities and recorded metrics. Actual-inline DOM mock checks seed controls, each flip/step and score cards. Exact Chrome/physical touch pending.
