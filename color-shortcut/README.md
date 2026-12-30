# The Color Shortcut

Two identical small neural classifiers are asked whether a 12×12 image contains a horizontal bar or a vertical bar. In one training set, every horizontal bar is coral and every vertical bar is mint. In the other, every bar appears in both colors. What happens when only the color changes?

The inputs have two binary color channels, so the displayed coral/mint hues are illustrative. For each geometry tuple (center x/y, length 4–6, thickness 1–2), both orientations have exactly the same number of foreground pixels. A predetermined geometry partition yields 162 training tuples and 54 test tuples. Every rendered mask within each class is unique, with no shared train/test mask. The held-out test geometry has both colors and both orientations.

Each network has a fully connected 288→16 ReLU→2 softmax architecture (4,658 fitted parameters). The matched-color condition duplicates its 324 unique training images to make 648 training rows; balanced color has 648 unique training images. Both receive exactly 300 full-batch Adam updates with the same optimizer, learning rate, shapes and seed initialization. Five paired seeds, 0–4.

| Test | Matched-color training | Balanced-color training |
|---|---:|---:|
| Held-out geometry, original color convention | 540/540 | 540/540 |
| Same held-out geometry, swapped colors | 0/540 | 540/540 |
| Both colors combined | 540/1,080 | 1,080/1,080 |
| Prediction changes when only color switches | 540/540 | 0/540 |

The shortcut model was not just wrong on the flipped condition: average predicted-class confidence was 99.9891%. Balanced training was correct on these synthetic cases. The matched-color training distribution cannot distinguish orientation from color perfectly correlated with it. Equal row/update budgets make the comparison useful, but intentionally adding unique counterfactual examples is the treatment, not a controlled test of unique-data quantity. The result does not establish behavior on natural images, new sizes/colors, architectures or general AI. The five matched-seed replications reuse the same holdout, so aggregate counts are model/example pairs, not independent test pictures.

## Files

- `train.py`: synthetic geometry split, paired training, metrics. Reproduce with `OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python train.py` (NumPy).
- `report.json`: five paired runs and exact counts.
- `weights.json`: portable seed-zero neural parameters for both conditions.
- `verify.py`: independent scalar inference using coordinate predicates, checks 432 held-out seed-zero model/example pairs; creates the counterfactual plate with actual predictions.
- `seed0-fixtures.json`: predicted probabilities for all 216 seed-zero held-out images; not canned training labels.
- `counterfactual.png`: one held-out geometry in both orientations and colors, visualized with actual predictions.

Two full reruns matched report, weights, scalar fixtures and PNG byte for byte. The plate was visually inspected.

## Next
An offline interactive viewer evaluating the actual learned weights (not a lookup table), with independent geometry/color controls, comparison of seed-zero predictions/confidences, all five seed aggregate results and clear separation of held-out data from arbitrary new edits. Verify all 432 predictions/probabilities against the scalar fixtures. Live Chrome pending supported preview or publication.
