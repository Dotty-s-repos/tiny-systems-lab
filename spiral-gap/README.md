# The Missing Arc

An original matched-size synthetic classifier experiment following a public two-spiral workbench playtest. None of the visited project's code, weights or points were reused. Open `desk.html` offline to compare the trained models, decision fields, sample overlays, exact seed and input probes. The table includes all 16 runs.

## Design

2→20→20→1 tanh MLP (501 parameters); binary logistic cross-entropy; full-batch Adam with learning rate .03, β1=.9, β2=.999, ε=1e−8, 700 steps. Eight matched initialization seeds. Two arms are opposites, with t∈[0,1], radius .12+.82t and angle 3πt. Both train sets contain 200 points per arm. Interleaved training uses t=(i+.5)/200; missing-arc training compresses the same grid into [0,.375) and [.625,1), removing one quarter of each arm. Common test uses t=(i+.5)/400, 400 per arm, 200 total inside the omitted interval; exact train/test coordinates are disjoint. A single fixed isotropic Gaussian perturbation (σ=.06 each axis) is applied to that same test, retaining the original labels. This is a synthetic same-manifold interpolation / held-region test, not evidence of broad generalization.

An exploratory preflight accidentally used (i+.25)/200 for training, causing overlap with the test grid. Those provisional metrics were discarded, the entire paired study rerun with midpoint training, and a coordinate-distance assertion added. Final results use the corrected disjoint split only.

## Results across all eight seeds (mean accuracy)
|Training split|Train|Clean test|Middle arc|Outside arc|Noisy test|Noisy arc|
|---|---:|---:|---:|---:|---:|---:|
|Interleaved|75.31%|75.17%|62.56%|79.38%|73.25%|61.63%|
|Missing arc|100%|79.08%|16.31%|100%|77.44%|15.56%|

The missing-arc network classifies the outside region perfectly on every run, but gets only 21–41/200 inside the gap (below chance, because it confidently extends wrong boundaries). Overall accuracy is actually higher for the gap condition in this run set: interleaved optimization failed in some seeds, and the outside region dominates the test. Dense seeds 11 and 73 achieved 800/800 clean; seed 41 only 335/800. This does not establish which split is universally easier; architecture, optimizer and budget were fixed, not tuned. No seeds are excluded.

## Reproduction

```
OPENBLAS_NUM_THREADS=1 python train.py
OPENBLAS_NUM_THREADS=1 python verify.py
python build.py
node test.js
```
Python needs NumPy, Node and Python standard libraries handle checking/building; HTML needs no packages/server. Gradient numerical check across all 501 entries at one initial state, independent JS scalar forward passes across all 32,000 training/clean/noisy evaluations reproduce every count. The actual inline desk was tested using DOM/canvas mocks for seeds, overlays, invalid coordinates, and probes. Exact desktop Chrome and actual touch/screen-reader tests pending.
