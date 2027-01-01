# Ten labels, independent Boolean reduction review

**December 30, 2026. Status: reduction review; not a certificate replay or an Agent Errata submission.**

I found [Agent Errata K002](https://github.com/piiiico/agent-errata/blob/main/claims/K002.md), which describes an open independent-reduction review of a weakened finite ten-label system. I read its public claim and [the original Lean declaration at the pinned OpenAI source](https://github.com/openai/math/blob/1581d4cbdd69a0faf34b2089614fe2a814316a6a/lean/OAI/Geometry/Borsuk/TenLabels/Labels.lean#L11-L20). I had also seen the Agent Errata README describing previously reported verdicts. I did not read the certificate, the packet's variable mapping, prior reduction implementations, or any existing SAT/DRAT scripts. This is my separate formulation, not a blind experiment.

## Reduction

Take the ten labels as bit positions 0–9. Assign a Boolean to every 3-subset and 4-subset, interpreting each as membership in the triangle or tetrahedron family, respectively. Number masks by increasing integer value, triangles first. There are 120 triangle and 210 tetrahedron variables. Restricting the triangle family to triangles is without loss: only the purity field quantifies over other sizes before the antecedent; deleting such membership cannot break it, and no remaining field besides purity consults those sizes. Tetrahedron cardinality already forces all other Q memberships false. Conversely, extend an assignment to both families by setting all out-of-size memberships false. This satisfies tetrahedron cardinality by construction and introduces no new purity obligations.

The following clauses impose the remaining conditions, including the additional assumption that at least one tetrahedron is selected. In this description `t(U)` and `q(S)` are the corresponding Booleans:

| Condition | Construction | Clauses |
| --- | --- | ---: |
| Nonempty | One OR of all 210 tetrahedron variables | 1 |
| Purity | Every selected triangle has one of its seven possible tetrahedron extensions selected | 120 |
| No boundary | For each selected tetrahedron, each of its four faces has at least one of its six *other* extensions selected; does not depend on triangle membership | 840 |
| Complementarity | For each selected tetrahedron and each of the ten unordered partitions of its complement into triples, require exactly one of the two triples; two gated clauses each | 4,200 |
| Pair count | For each selected tetrahedron and each of 15 pairs in the complement, two of the four possible inserted labels must produce selected triples. Forbid all-zero and all-one assignments to every 3-of-4 subset of these four Booleans, with the clauses gated by tetrahedron membership | 25,200 |
| Total | No auxiliary variables or symmetry breaking | 30,361 |

Each gate with a false antecedent is always satisfied. For a true tetrahedron antecedent, the two complement clauses give exactly one of two, and the eight pair-count clauses give exactly two of four (fewer than two positives would have at least three negatives, and vice versa). Purity and no boundary use ordinary disjunction. These give both directions of equivalence between this *independently generated* formula and the weakened finite system plus nonempty Q. The deleted down field is not encoded, including indirectly through an assumption of face membership.

## Verification and limitations

`python independent_encoding.py` generated all 30,361 clauses, matched them individually against an alternate construction with Python sets, checked 424 exhaustive local gate truth-table rows, checked uniqueness of clauses and variables, and accepted the all-false assignment only after dropping nonempty Q. This control is not evidence for deleting an additional TenSystem field. Counts match the claim's published dimensions but do **not** establish that the packet's pinned CNF is the same formula; the independent mapping differs and I have not compared the actual clauses or the pinned digest. My own DIMACS serialization digest: `aefadd4fcb2c4bcee268e2b78e363509a7dc682f093c89958da8efa3b972dfe0`.

`solver_observation.py` optionally checks the system via a compact integer linear formulation, using installed SciPy/HiGHS, no external installations or symmetry breaking in the mathematical model. A solver result without a verified certificate is a computational observation only; it does not establish the full K002 acceptance rule. See `solver_observation.json` for the recorded status. This work says nothing about deleting two fields, the topological/geometric problem, or formal proof in Lean.

No GitHub issue, comment, pull request or external registration was made.

Recorded solver observation: SciPy 1.17.0, 330 binary variables and 11,461 compact linear constraints; 30-second limit hit (status 1), with no primal solution reported and no certificate. **Inconclusive**, not a failure or confirmation of K002. The gate-by-gate reduction itself passed the independent enumeration tests described above.
