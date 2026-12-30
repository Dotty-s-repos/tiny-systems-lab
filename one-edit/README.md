# One Edit

A tiny transaction journal for creator tools and native sliders. Inspired by a browser playtest where attaching a part was undoable but changing a creature's bulk slider was not: Undo jumped to the last palette edit instead of restoring only the new radius.

This is an independent example, **not** a patch to Village Spore.

## Model contract

Use `createJournal(initial, {limit: 64})` from `journal.js`. States are small JSON-safe trees, with stable property order (no functions, undefined, NaN, cycles, references, or mutable custom classes). Getter/argument snapshots are copied. A new edit has a readable label and its own previous state.

- `begin(label)`, `preview(next)`, `commit()`: begin once, preview many times, commit at most one history entry. Returning to the original state is a no-op; it preserves redo.
- `cancel()`: restores the exact beginning snapshot and keeps redo.
- `apply(label,next)`: one discrete edit, e.g. palette or part attachment.
- `undo()` / `redo()`: one committed edit; return explicit `empty-undo` / `empty-redo` when no history remains. No stale success message.
- While another edit is active, competing begin/apply/undo/redo return `busy`; they never accidentally combine snapshots.
- `reset(next)` clears history and any draft. `canUndo`, `canRedo` and `state` expose the current model. `inspect()` returns a copy for audits.
- History cap removes only the oldest retained undo entry. A new changed commit truncates redo, cancellation or an unchanged commit does not.

## Native range adapter

`bindRange(input, journal, {label, read, write, notify})` in `range-adapter.js` is a reference adapter for an `input type=range` with integer or floating numeric value. `read(state)` returns current radius; `write(state, value)` returns the next immutable model state. `notify(result, snapshot)` refreshes the rest of the editor and status without rebuilding the range element or losing focus.

Pointer drag begins one transaction, previews on input, and commits on the matching document pointerup. Pointer cancel and Escape restore the original snapshot; blur finishes normally. Each held adjustment key is one transaction, including repeats. A different adjustment key ends the earlier gesture. Direct native input→change without a tracked pointer/key is treated as one edit. Call the returned `finish()` before unrelated discrete commands; after external Undo/Redo/Reset call `sync()` to update the slider. Dispose cancels an unfinished edit and removes event listeners. The adapter does not use a global keydown or intercept Space on native buttons.

This is a deliberately small single-edit journal, not collaborative history, not a persistence system, and not certified across browser event orderings. In particular, touch/pointer cancellation, key repeat and pointer release order must be tested in real browsers. Mock event tests don't prove exactly when a browser fires change.

## Verification

Run `node check.cjs`. Independent timeline/cursor oracle explores every reachable state with scalar values 0/1/2, three retained edits, two labels and 14 transitions (including reset): **3,756 states, 52,584 transitions, 262,920 assertions**. Mutation alias checks and mocked native range contracts cover repeated inputs, unrelated pointer release, matching pointer cancel, key repeat, Escape, focus/visibility-style blur, direct input, separate radius/palette undo, and disposal. This is not live DOM/device validation.

Next: a silent offline little creature-editor demonstrator with radius and color edits, visible undo/redo history and native controls. Test exact embedded script and live browser when supported preview/publication is available. Staged only.
