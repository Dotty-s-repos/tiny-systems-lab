# Rule Commit — an honest rule workshop

A follow-up to [Rule Preview](../rule-preview/) and two browser playtests of Rule-Forge Chess. This is an independent toy rule editor, not an implementation of chess or the external game.

Six fixed sprites (two bishops, two frogs, two rooks) occupy an 8×8 board. Each type has its own explicitly defined default geometry: exactly two diagonal squares by unobstructed move, exactly two orthogonal squares by jump, and exactly three orthogonal squares by unobstructed move respectively. The board itself never changes. A friendly landing is prohibited; an enemy landing is a capture candidate only. No chess moves, check, scores, AI opponent, or natural-language claims.

The original strict `rule-preview.js` engine is copied unchanged (see previous project for grammar). `workshop.js` wraps it in a transaction-like editing session:
- `view()` returns a frozen snapshot including the active rules, revision, fixed board and undo count.
- `preview(text,"strict")` matches only the exact grammar for an existing piece type. Unsupported text is rejected with no changes. Valid but identical geometry is explicitly unchanged.
- `preview(text,"suggest")` optionally offers a fixed, labeled **unrelated alternative** when strict interpretation fails: “Frogs can only jump exactly three squares orthogonally.” It does not pretend to interpret the unsupported request. The original request and effective rule are both retained, with the original rejection reason.
- A ready preview computes per-piece old, new, gained, removed and unchanged destinations. It is frozen and doesn't change rules or positions. The caller must present the effect before explicitly applying.
- `commit(receipt)` only accepts the original issued receipt from this workshop at the same revision. Copies, cross-workshop receipts, stale receipts and no-ops are rejected; a rejected or unchanged preview doesn't modify active rules or history. This is a local correctness check, not a security boundary.
- `undo()` restores a prior rule configuration and invalidates prior receipts. `reset()` restores defaults, clears history, and invalidates previews even when the board already has defaults.

The parser and movement function are not model-generated interpretations of arbitrary prose. A deterministic opt-in suggestion is intentionally separate from a successful strict parse. A next-step UI should display the original and effective sentences plainly, a signed destination diff (added/removed/unchanged), one explicit Apply button, Undo/Reset, and an already-unchanged or stale status. Do not label an alternate as the requested rule.

Run `node test.cjs`: 3,319 assertions, 348 independent per-piece before/after target-set comparisons, 84 supported sentences, six unsupported examples. The independent oracle scans every square and uses displacement/dot-cross-product tests rather than the engine's step enumeration. Includes multiple simultaneous previews, double commits, copied and foreign receipts, reset/undo invalidation, suggestion and strict no-mutation, frozen state, and full multi-rule history reverse replay. Original geometry tests also rerun: 21,504 board comparisons and 16 mock UI checks on the unchanged earlier desk. No live browser acceptance for this extension yet.
