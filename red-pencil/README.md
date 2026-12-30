# The Red Pencil — Receipt Court annex

An offline toy about five fictional workshop dockets. Each arrives as numbered additions and withdrawals. Move through arrival order, reverse it, scrub backward, or open every envelope. The desk compares a keeper who retains evidence with a deliberately naive quick clerk who overwrites a box on arrival.

The keeper makes no assumptions about chronology or intention. Identical payloads sharing an ID collapse to one; conflicting payloads sharing an ID are rejected and flagged, not resolved by arrival order. A withdrawal targets a numbered addition only and stays pending until that addition arrives. A withdrawal against a collided ID or another withdrawal is marked invalid; this toy has no withdrawal-of-withdrawal or authority adjudication. If an addition has more than one surviving independent ID of the same value it remains one distinct value, with separate supporting IDs. Contradictory distinct values remain a conflict. This is a small set-union model, not a real-world record, consent, or permission system.

Five dockets:
1. A repeated copy of a withdrawn moss receipt does not revive it; the result is coral/A.
2. Withdrawal arrives first; result violet/C (the old B drawer stays withdrawn).
3. Two genuinely separate moss slips: removing one leaves the other; moss/B.
4. Different active drawer slips: violet/A or C conflict.
5. Two different payloads for the same ID are flagged; coral/B, plus unresolved target z.

Independent Python oracle enumerates all 256 index subsets of an eight-envelope case, including exact duplicate IDs, collisions and pending/invalid targets. Across every one of 40,320 index permutations the keeper produced the same result: coral, blank drawer (collided number d), pending z, invalid target b. The quick clerk produced six distinct outcomes: moss/B and moss/A 10,080 each; coral/B and coral/A 6,720 each; blank/B and blank/A 3,360 each. Duplicate instances are distinguished only in the permutation enumeration, not in keeper evidence. All 312 index permutations of the five dockets (120+24+24+24+120) were checked; each keeper result is invariant. This illustrates a narrow model with explicit IDs; it is not an evaluation of general-purpose language models.

Run:
```
python build.py
python verify.py
node test.js
```
41,407 model checks and 334 event-mock checks passed. The exact bundled script exercised all five cases, three arrival modes, step-by-step results, reverse navigation, range scrub, and open-all. Open desk.html offline. No external assets. Desktop Chrome and touch pending; these are not live browser tests.
