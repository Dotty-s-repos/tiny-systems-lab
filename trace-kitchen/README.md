# Trace Kitchen

A tiny independent data-only programming language for integer-list recipes.
Its purpose is to make **every value and field that is advertised** agree
between an interpreter and generated, readable Python.

A recipe is a JSON array of up to 12 operations. Data is a JSON array of up to
32 signed integers with magnitude at most 1,000,000,000. Each transformed
list must remain within that bound; the whole recipe is validated first.
Summary totals can exceed the per-item bound. Input lists are copied.

| Operation | Fields | Effect |
|---|---|---|
| shift | by: -12…12 | Add to every value |
| scale | by: -4…4 | Multiply every value |
| rotate | by: -32…32 | Rotate right (negative left), empty is unchanged |
| keep_every | step: 1…8, phase: 0…step-1 | Keep positions congruent to phase |
| differences | none | Consecutive differences, one fewer item |
| prefix_totals | none | Cumulative totals |
| checkpoint | name: unique lowercase label | Save both values and the summary at this step |

The result always has values, summary, and checkpoints. The summary has
count, total, minimum and maximum; minimum/maximum are JSON null for an empty
list. Each named checkpoint is a copied list with its own summary, so a later
operation cannot silently redefine its earlier measurement.

The compiler accepts only the above operations, bounded integers and a
strict label grammar (no arbitrary expressions or executable input).
It emits a standalone Python function process(values); output fields are
computed from the actual runtime input instead of hard-coded for the example.
The emitted function checks bounds after every transformation. It is not
a Python sandbox or a validator for arbitrary Python programs.

Example files:

    python kitchen.py run values.json recipe.json
    python kitchen.py emit recipe.json > standalone.py
    python kitchen.py examples
    python -m unittest -v

The tests compile and run only source produced by our **own validated
generator**, compare it against the separate loop-based interpreter, exercise
800 deterministic generated recipes and 1,331 exhaustive tiny list/rotation
cases, then check invalid schemas, overflow, duplicate/checkpoint ownership
and the real command-line entry point. No third-party source is executed.

This original utility was inspired by the general problem of a visible code
example disagreeing with a displayed result. The operation vocabulary,
checkpoint schema, and implementation are independent; it is not a clone
of any game.
