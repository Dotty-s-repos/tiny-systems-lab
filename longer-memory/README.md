# Which Animal Came Last?

A second, independent synthetic next-token study following **Which Animal Came First?**. Open `desk.html` offline, change length, words, FIRST/LAST and seed. Both models run their actual frozen neural weights side by side, with full eight-token probability lists, feature-slot views and recorded split membership. The two models differ in representation only: absolute slots left-align the list for both queries; query-aligned reverses the input for LAST, keeping the desired boundary in slot one.

## Dataset and training

Eight symbols, lengths 2–6, two queries per sequence. Group sequences by canonical cyclic vocabulary renaming and sequence reversal (e.g. adding one modulo eight to every symbol is one orbit). Fixed split seed 177. Up to 32 complete groups per training length 2–4; up to eight held-out groups at those lengths; 24 groups each at lengths 5 and 6. Include all distinct cyclic shifts and reversals and both queries within every sampled group. The disjoint short split and long test are never used for optimization or checkpoint selection.

| Length | Train | Short test | Long test |
|---|---:|---:|---:|
|2|112|16|0|
|3|896|128|0|
|4|960|256|0|
|5|0|0|752|
|6|0|0|768|
|Total|1968|400|1520|

50→32 ReLU→8 softmax, 1,896 parameters, 240 full-batch Adam updates at .01, three fixed initial seeds 13/29/71. Input has six eight-way one-hot slots plus two query flags. Slots 5–6 start at zero for both models, because they never occur at training lengths; they stay exactly zero after training. This avoids random untrained weights affecting long examples. Both models can use positions 1–4; the last word of a long sequence is only visible to query-aligned LAST.

## Results

| Model and seed | Train /1968 | Short /400 | Long FIRST /760 | Long LAST /760 | Long /1520 |
|---|---:|---:|---:|---:|---:|
| Absolute 13 |1968|400|760|96|856|
| Absolute 29 |1968|400|760|96|856|
| Absolute 71 |1968|397|760|96|856|
| Query-aligned 13 |1968|400|760|760|1520|
| Query-aligned 29 |1968|400|760|760|1520|
| Query-aligned 71 |1968|400|760|760|1520|

Absolute long LAST: 32/376 for length five, 64/384 for length six, identical across seeds. Changing long-list final word leaves its entire output distribution bit-identical; the UI highlights these untrained slots. Boundary features place the desired token in slot one, so this is an engineered inductive-bias demonstration, not emergence of general positional memory. A hand-coded positional copy solves the task with no training. Do not interpret the deliberately constrained absolute model as representative of transformers or arbitrary recurrent models; it cannot use untrained positions 5–6 by construction. The long test was sampled, not exhaustive.

## Reproduction

- `OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python train.py` regenerates training and held-out groups, six sets of weights and summary metrics.
- `node test.js`: 94,237 independent grouping, inference, score/loss and invisible-slot invariance checks. Rechecks every recorded prompt and all metric groups; no claim of bit-identical Python/JS probabilities.
- `python build.py` produces self-contained `desk.html`. Repeated training/build byte-identical.
- `node test-ui.js`: 1,829 mock control/render checks, both recorded test samplers, all lengths/queries/seeds, reversing, changing last token and reset.
- Live desktop Chrome pending. Mock DOM coverage is not browser, phone or screen-reader validation. No network, external corpus, media or dependencies for HTML viewer.
