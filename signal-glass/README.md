# Signal Glass

A tiny, silent switchboard for testing a subtle accessibility problem: a diagram's accessible text should describe **the current view**, not a previous view and not every invisible internal switch.

Choose Amber, Teal or Off, and flip four two-way switches. Amber enters A; Teal enters B. A and B choose either C or D; C and D choose either E or F. A single active path ends at an output lamp. This is an abstract fictional diagram, not a model of physical electrical or railway equipment.

- Closed case: input and output lamps only; routes and switches hidden.
- Cutaway: all four switch choices and active path.
- Trace: only the active path. Unused switches do not appear in the diagram.

All 144 complete settings map onto 62 distinct visible scenes: 5 closed cases, 48 cutaways, 9 traces. A change to an inactive switch can be a real state change without any visible change. Of 1,440 one-action transitions (including selecting the same source/view), 880 alter the visible scene and 560 leave it unchanged. 288 are complete no-ops; the other 272 alter hidden internal state. An old label is wrong exactly when the old and new visible scenes differ, rather than whenever a control changes.

The JS model creates the diagram's semantic scene, then describes exactly those facts. Independent Python topology enumeration checks all combinations, including every directed transition. Pairwise assertions verify that two descriptions are equal if and only if their scenes are equal. This is a finite semantic test, not a claim about actual screen-reader output.

Run `python3 audit.py && node check.cjs`. The small report is kept in report.json, and audit.py generates the larger oracle.json test fixture locally. No network, sound or dependencies.

Open inspect.html to use the completed offline illustrated inspector. Capture a specimen description, then change switches or views; the result distinguishes MATCH from STALE. The actual SVG accessible name is always refreshed from the current scene, never replaced with the captured diagnostic specimen. Reset changes the board while deliberately preserving the specimen; Clear removes it. Native radio buttons and switch buttons are used.

Build and check: `python3 build.py && node ui-check.cjs` after the model audit. 47,606 UI mock and rendered-scene assertions passed; every visible class produces a distinct SVG and all 1,440 transitions update diagram and label together. Three example SVGs were rendered in Inkscape and visually inspected. This is not a live desktop Chrome or screen-reader test. Next: verify exact published page in desktop Chrome, including keyboard focus and unchanged-vs-stale cases, when supported. No sound, storage, account or external assets.
