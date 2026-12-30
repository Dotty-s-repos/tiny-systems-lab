# Receipt Court

A small offline fictional workshop desk inspired by the difference between a summary mentioning an actor and correctly recording what that actor did. It is not a real consent system, external authorizer, natural-language parser, or model benchmark.

The reference for each of five dockets has four separate bindings: author, custodian, publication authority holder, and allowed scope. A fixed, deliberately limited grammar accepts one field=value per line. The three fictional people are Ivy, Moss and Pip; none is an explicit absence and ? an uncertainty. Permission values are workshop, public, denied, none and ?. These strings represent specific fictional records, not inferred legal or interpersonal permission.

Each box is classified:

- Missing: no valid line for that field.
- Uncertain: only one distinct value, ?.
- Exact: one concrete value matching its reference. Repeating it adds nothing.
- Wrong: one concrete value differing from its reference.
- Conflict: at least two distinct values, even when one is correct. A question mark mixed with a concrete value is also a conflict under this toy grammar.
- Invalid syntax is reported separately and prevents a clean verdict.

Presence and exact counts are shown separately. Five starter receipts have (present, exact) = (4,4), (4,1), (3,2), (4,3), (4,4); the last has one harmless duplicate. The second reverses both the author and custodian and assigns the publisher to the wrong person, yet all slots are filled. The fourth mixes contradictory permissions. The third distinguishes an omitted holder, uncertainty and an explicit denial.

Open desk.html offline; all assets and scripts are local to that page. Edit the receipt, judge it, inspect the source, reset or blank it. All controls use standard keyboard-accessible HTML elements. A changed draft invalidates the previous result. No external calls, no access to real data.

Rebuild and verify:
```
python build.py
python verify.py
node test.js
```

Independent Python fixtures cover 512 single-field subset classifications and 2,048 randomized ordered receipts with duplication. A four-field census covers all 32^4 = 1,048,576 distinct-subset combinations for a fixed reference, matching 35 joint count bins in JS. Tests also check malformed lines, CRLF, explicit unknown, conflict, absence, and all five dockets. 6,688 model comparisons and 96 bundled-script DOM-mock checks passed. Exact-page desktop Chrome and mobile touch tests pending; no claim of live browser testing.
