# Rule Preview
A narrow rule parser that says what it does before changing a board. Inspired by a playtest of Rule-Forge Chess, where a request to restrict bishops instead created a new piece called Diagonally. That whimsical fallback is fun when requested, but a rule author may want a way to choose strict interpretation first.

Supported form (case-insensitive, optional final period/exclamation):
```
Bishops can only move exactly two squares diagonally
Frogs can only jump exactly 3 squares orthogonally
```
Pieces: pawns, knights, bishops, rooks, queens, kings, frogs. Distances 1–7; direction diagonally or orthogonally; use "move" to require an unobstructed path, "jump" to ignore the intervening squares. Friendly landing squares disallowed; enemy landing squares marked captures. Ordinary movement geometry is replaced, not combined. Unrecognized input returns an explicit rejection, never a hidden fallback or a made-up new piece.

```js
const result = RulePreview.parse(userText);
if (!result.ok) showError(result.reason);
else {
  showDescription(result.description);
  showSquares(RulePreview.moves(result.rule, selectedX, selectedY, side, board));
  // Let the player explicitly apply the previewed rule.
}
```
Board: row-major array of 64 null / white / black cells. The preview checks movement geometry and occupancy only; no turns, original piece-specific rules, check, mate, castling, promotion, or king safety. The caller validates the selected piece type and applies the confirmed rule separately. The preview never changes a board.

`node test.cjs` compares 21,504 rule/board cases against independent enumeration of every destination via dot/cross products. Also rejects near misses, wrong plurals, out-of-range distances and unsupported compound rules. Tested locally, not integrated with the original game or native browser. MIT-style free-to-reuse sample; no dependency, network, model or API calls.

`preview.html` is a self-contained interactive geometry desk; select origin, friendly/enemy blockers or erase, then preview a typed rule, try the frog preset, or reset. Unsupported input clears the preview but leaves board pieces intact; board buttons retain their DOM identity for keyboard focus. `python build.py` builds it from the template and exact module, `node test-ui.cjs` checks the embedded hash-equivalent source and 16 mock-DOM interactions. Actual browser acceptance remains pending.
