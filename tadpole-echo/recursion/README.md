# Tadpole Echo: three generations of teacher echoes

A tiny controlled experiment in recursively training models on their own predictions, rather than a large-model simulation.

There are only 216 possible three-note motifs (six pitches), each paired with copy, reverse and mirror transformations. An Elman recurrent classifier has 3,222 parameters. Three initial models each learn 54 motifs (162 labeled responses). Successors are freshly initialized and fit on 162 motifs (486 responses), never seeing the 54 held motifs. All four treatments use matching initialization and epoch counts (120 epochs). The initial model generates the labels for generation 1; each successor becomes the next teacher.

- **Greedy**: teacher argmax labels.
- **Sampled**: independently sample each of the three output notes from the teacher distribution.
- **Anchored sampled**: retain the original 162 true responses and sample the other 324.
- **Oracle**: all 486 labels correct; a clean-data control each generation.

Three chains use the same fixed motif split. Thus the figures below are 486 evaluations, not 486 distinct test examples.

| Training labels | Generation 1 | Generation 2 | Generation 3 |
|:--|--:|--:|--:|
| Greedy | 300 | 328 | 317 |
| Sampled | 288 | 314 | 293 |
| Anchored sampled | 288 | 315 | 287 |
| Oracle | 466 | 470 | 468 |

Initial held accuracy: 313/486 (64.4%). Generation 3: greedy 65.2%, sampled 60.3%, anchored sampled 59.1%, oracle 96.3%.

The greedy arm was roughly stable rather than progressively collapsing. Sampled labels modestly lost correct responses, from 1,138/1,458 to 1,133/1,458; held scores varied nonmonotonically. Anchoring one third of responses had little measurable effect in this setup: its held outcomes were usually identical to fully sampled training, sometimes a little worse. The clean-data control performs far better despite using exactly the same architecture and response pool. This is evidence that wrong teacher labels limit what these successors learn, not a general claim of inevitable collapse or a causal estimate for large language models. The teacher already fits many anchors, sampling is not autoregressive, and the chains share one split. Do not treat these numbers as independent measurements across unseen domains.

`recursion.py` runs on CPU with NumPy. Reproduce:
```sh
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python recursion.py --json report.json
python check_report.py
```
The report contains all 36 successor training records, initial metrics, per-rule exact-note-sequence counts, label fidelity, repaired/broken held replies, and distinct output counts by rule. All count totals and paired seeds are checked independently.

Good stopping point. A useful future extension would use alternate disjoint motif splits or vary anchor strength from 0% to 100%, not generalize the current three chains to GPT-2.
