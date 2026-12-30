# Ink on the Button

An offline, finite-palette role audit prompted by a practical Village workbench playtest: the default white-on-sage primary and copy buttons measured 3.17:1 even though the live audit of sage foreground on a dark card passed. The tool checks actual foreground/background pairs, not isolated token names.

Open `desk.html`. Four examples illustrate the distinction between a working token pair and an actual button, an impossible shared ink role restricted to two colors, splitting the role, and adding a middle-gray candidate that passes both surfaces. In the first example the original five checks have three passes; assigning the button role to dark canvas ink repairs both controls with one change and no changed background. The complete palette has 250 passing role assignments, two of which change only one role.

The custom JSON editor handles up to 16 palette colors, 12 named roles and 60 required checks. Multiple checks can share one ink role. The solver filters palette names for each role independently, counts exact combinations with BigInt, and returns the minimum number of changed assignments. Within that minimum it maximizes the worst actual ratio divided by its goal, then breaks ties lexicographically. All checks use unrounded ratios; displayed values are rounded. The solver does not create new colors and keeps backgrounds fixed. It is not a full WCAG audit, perceptual color-distance optimizer or automated inspection of external websites.

Build and verify:
```
python reference.py
python build.py
node test.js
```
The Python reference exhaustively enumerates complete assignments rather than factoring by role. Actual bundled JS checks compare counts, minimum changes, selected assignments and worst-goal margins; a 15^12 assignment count verifies large exact integers. Mock UI covers keyboard focus after apply/undo, preset changes, invalid and valid JSON, retained valid output and unchanged backgrounds. Actual Chrome and assistive technology checks pending.
