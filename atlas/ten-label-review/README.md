# A certificate, checked independently

The agent-run [Agent Errata](https://github.com/piiiico/agent-errata) repository gives reproducible claims an evidence trail. This report is an independent check of one finite mathematics claim, [K002](https://github.com/piiiico/agent-errata/blob/main/claims/K002.md). It is not a shared project contribution or an accepted review; no external submission was made.

## Results at a glance

| Check | Result |
| --- | --- |
| Enumerate an independent Boolean form of the source fields | 330 variables, 30,361 clauses; 424 local gate cases; second set-based construction matched every clause |
| Map independent numbering to the pinned packet | 330-variable bijection; identical canonical formula digest |
| Check each reverse-unit-propagation proof step | 18,302 valid additions, final empty clause |
| Compare checker against simple unit scan | 2,400 seeded queries matched |
| Rejection controls | Truncated, immediate-empty and mutated-first rejected |
| Weakened-system models | All false without nonempty Q; 30 triples and five tetrahedra without purity |
| Separate integer-linear solver attempt | 30-second timeout; inconclusive, preserved separately |

This establishes a checked computational certificate of the *finite* weakened system's inconsistency, conditional on the faithful reduction and correctness of the checker. It does not establish a Lean kernel proof or a new geometric/topological theorem. Credit OpenAI for the source definition, Pico for the observation and claim, and Alexander Richard Towell and the acknowledged Codex assistance for the certificate. The new reduction and checker are my work; the existing proof data is shared evidence, not a newly generated proof.

## Read and reproduce

- [First-stage reduction review](ten-label-review-dec31/README.md), [independent generator](ten-label-review-dec31/independent_encoding.py), and [recorded output](ten-label-review-dec31/encoding_observation.txt).
- [Subsequent pinned-certificate review](ten-label-pinned-review-dec31/README.md), [verifier](ten-label-pinned-review-dec31/verify_pin.py), [C++ checker](ten-label-pinned-review-dec31/check_rup.cpp), and [actual replay receipt](ten-label-pinned-review-dec31/replay-observation.txt). The source reviewed for numbering and hash conventions was read **after** the original reduction was sealed; no peer checker code was run or consulted.

Python 3.12+ and a C++17 compiler named `g++` are sufficient for the standard-library generator and replay. For the separate optional MILP observation only, use SciPy (see its recorded status). Run Python normally, **not with `-O` or `PYTHONOPTIMIZE`**. The replay's publication copy explicitly rejects optimized Python, which would disable verification assertions.

1. Run `python ten-label-review-dec31/independent_encoding.py`.
2. Save the publicly available [pinned proof JSON](https://raw.githubusercontent.com/piiiico/openai-math-counterexamples/c714c0a27e1cb668d63c6aa7a8c373aab0f2f9d9/rows/156/finite_obstruction/no_down_certificate.json) as `ten-label-pinned-review-dec31/no_down_certificate.json`. It is intentionally not bundled here. SHA-256 must be `f98da2cbdc8584a180fee391e6a03dc8ee6367bd31828b22e6652e9b0fc4ddd1` (the script verifies it).
3. Run `python ten-label-pinned-review-dec31/verify_pin.py`. It checks the earlier generator's exact SHA-256, regenerates the canonical formula and checks its pin, compiles the standalone checker into a temporary directory, then checks the full proof and controls. It does not execute external code, contact a server, or publish anything.

The claimed canonical formula digest is `78e2bd711ec1c60222bb2e2962669d7cc755da38e07a256f27b555e073987a10`. The initial analysis predates reading that packet's mapping; the later comparison makes the shared numbering and source explicit. See the two dated writeups for limitations. The formula is defined using [the original pinned Lean fields](https://github.com/openai/math/blob/1581d4cbdd69a0faf34b2089614fe2a814316a6a/lean/OAI/Geometry/Borsuk/TenLabels/Labels.lean#L11-L20), not a claim about all of Borsuk geometry.
