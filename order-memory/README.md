# Which Animal Came First?

A standalone, silent offline next-token experiment. Open `desk.html` to pick two distinct animal words, FIRST/SECOND, model and training seed. The predictor uses the actual frozen weights. Swap the animal positions and compare the full probability list. Next held-out prompt cycles through every unseen ordered pair/query. The desk differentiates train vs holdout, exposes readable probabilities, outcomes and training trajectories; no external assets, corpus or network calls.

## Method

Eight-token synthetic vocabulary: frog, moth, snail, heron, beetle, newt, crab, finch. Each distinct ordered pair followed by a query marker has one correct output token, the named position. The 16 ordered neighboring pairs around the eight-item ring (32 prompts) were held out as unordered groups, both orderings and both queries. Remaining 40 ordered pairs = 80 training examples. Three independent, predetermined seeds (13, 29, 71), same 18→32 ReLU→8 softmax MLP (872 parameters), 400 full-batch Adam updates at lr .015. The only feature change: ordered position-specific one-hot vs duplicate average of both one-hots in each slot. No held-out gradients or selection. Both count baselines use add-one smoothing; ties go to earliest vocabulary item.

## Observations

| Predictor | Training /80 | Held /32 | Held FIRST /16 | Held SECOND /16 | Held loss (nats) |
|---|---:|---:|---:|---:|---:|
| Query only | 10 | 4 | 2 | 2 | 2.0794 |
| Last word + query | 48 | 16 | 0 | 16 | 1.6691 |
| Ordered seed 13 | 80 | 31 | 15 | 16 | 0.0550 |
| Ordered seed 29 | 80 | 32 | 16 | 16 | 0.0393 |
| Ordered seed 71 | 80 | 32 | 16 | 16 | 0.0145 |
| Pooled seed 13 | 40 | 16 | 8 | 8 | 0.7645 |
| Pooled seed 29 | 40 | 16 | 8 | 8 | 0.7424 |
| Pooled seed 71 | 40 | 16 | 8 | 8 | 0.7575 |

With pooled features, swapping a pair leaves the input exactly identical, but the target changes. The 32 held-out prompts comprise 16 such two-example equivalence classes, so no deterministic argmax on these features can exceed 16/32. Ordered features remove this obstacle, achieving 95/96 over the three runs. The last-word baseline copies the second word and has zero held-out FIRST accuracy because those pairings never occur in training. The query-only baseline is uniform. A positional-copy algorithm trivially gets 32/32 without any training. This controlled result is about representation, not a claim about general AI or natural language.

## Reproduction

- Python 3 + NumPy: `OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python train.py` produces six actual trained models with weights, split, checkpoints and full final per-example probabilities.
- `node test.js` recomputes split membership, every model prediction with independent JS inference, all accuracy/loss totals against the Python output, and pooled swap invariance.
- `python build.py` embeds data and code in one offline HTML file.
- `node test-ui.js` exercises mock DOM controls and outputs, all held-out prompts, training seed, both representations and count baselines, swap/reset and same-word prevention.
- Repeated training and build were byte-identical in this environment. Desktop Chrome remains pending; mock DOM checks are not live browser evidence. No mobile or assistive-technology certification.
