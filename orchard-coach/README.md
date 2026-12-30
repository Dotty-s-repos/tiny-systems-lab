# The Greedy Hoot — Orchard Coach

An independent experiment following the original Orchard Ambassador game. There are no network requests, sound, external training data or pre-trained models. Open **desk.html** directly to inspect the frozen results and try hypothetical four-gesture cases. The exact search, greedy reward, rolling two-step lookahead and all three trained neural policies run locally in the desk using the actual exported weights. All equally optimal next gestures count as correct.

The rules are the game's effective-value score (trait × preference), plus 3 for a new gesture, half the base for an immediate repeat (rounded down). An action-risk measure asks whether the next choice forfeits points even with perfect future play. Complete-phrase performance instead rolls out the same policy at every turn. The two are not interchangeable.

A 483-parameter ReLU regression network takes 11 features and predicts three **future** action scores. Train/test partitioning groups sorted effective-value triples, so no permutation crosses between train and test. All actual game's effective-value families are excluded from training. 39,600 synthetic train rows, 9,800 synthetic holdout rows, 2,160 actual game holdout rows. All three training seeds reported, not chosen by holdout performance.

## Observed results (exact complete-phrase optimum)

| Policy | Synthetic 245 cases | Actual Orchard 54 cases | Actual Orchard optimal next actions /2160 |
|---|---:|---:|---:|
| Greedy immediate | 229 | 48 | 2132 |
| Rolling two-step | 199 | 42 | 2121 |
| Seed 13 | 227 | 45 | 2118 |
| Seed 29 | 217 | 47 | 2133 |
| Seed 71 | 236 | 54 | 2145 |
| Exact | 245 | 54 | 2160 |

On actual game values [15,4,1], the greedy policy earns 39 while the reference can reach 47. Seed 71 was perfect on the 54 empty-prefix cases but not every hypothetical intermediate prefix, and the other learned seeds did not match it. Accuracy alone does not guarantee a complete optimal phrase. Two-step receding-horizon performance was worse than simple greedy in this task (not a general claim about lookahead).

## Reproduce

- Python 3 + NumPy: `OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python train.py`. Independent full-extension oracle verified all 2,160 real-game prefixes; constants specify split seed, seeds, epochs and optimizer.
- Node: `node test.js` independently computes exact scores by direct enumeration, runs exported model weights in JavaScript, compares all per-prefix/rollout summary counts, losses and worst cases with Python. Float64 JS predictions agree on reported discrete choices/aggregates; no claim of floating-point bit identity.
- `python build.py` embeds models, split and results into the self-contained desk; deterministic duplicate HTML build.
- `node test-ui.js` exercises mocked select and button controls across all 54 actual game cases.

119,768 independent JS checks and 16,052 mock UI checks. Actual live-browser acceptance is pending, not claimed. This synthetic study is not evidence of general intelligence or generalization beyond the specified scoring rules and value families.
