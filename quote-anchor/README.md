# The Bookmark That Moved

Original offline text tool, inspired by the small problem of keeping one's place across revisions. Open `desk.html`. Load a fictional example or replace original text, select a nonblank passage, Capture, paste/edit the revised text, Find. Select a suggested match only after reviewing it, or manually select any listed occurrence. Use the JSON details to transfer an anchor as text. Nothing is copied automatically, sent over a network, or saved to local storage. Anchor JSON contains the passage and adjacent text.

The exact quote is matched literally (case, whitespace, Unicode representation). The 24-code-point before/after context windows and document-edge flags accompany it. An exact single occurrence is a candidate; only when more than one exact occurrence exists and precisely one matches complete context/edge conditions do we offer that candidate. Partial prefix/suffix matches are counted but never used to automatically prefer a position. If two full matches or no full matches exist among multiple occurrences, the result is ambiguous. No exact matches means missing, not a guessed replacement. Even a perfect match is not proof of semantic identity.

The six demos cover prefix insertion, repeated quote uniquely disambiguated by context, repeated identical context, rewritten quote, lost contexts, and Unicode offsets. Input up to 200,000 UTF-16 units, quote up to 1,000 code points. Count all overlapping valid matches, display at most 40 (retain a sole suggested candidate even beyond that cap); use UTF-16 offsets for browser selection and code-point positions for display. Surrogate-pair splitting is rejected. The unit is not a grapheme cluster. Changes to revised text invalidate the result and prevent stale jumps.

## Reproduce

- `python oracle.py` uses independent Python string slices and UTF-16 conversions, generating all short strings over a/b/🐸 (original lengths1–3 and revised0–4, all original nonempty subranges), plus six demos. 23,238 cases; JS and Python canonical digest bb7eabebe50c997bde534586918e9e8fd7fc8af79120916fc18df5ce70f91017.
- `node test.js` runs 70,088 model assertions and extra invalid-anchor/selection cases, 60,000 overlapping/single-symbol matches with display cap; unique context match beyond display cap preserved.
- `python build.py` embeds source in offline HTML (deterministic duplicate build).
- `node test-ui.js` verifies all six presets, jump selections, stale text invalidation, full Unicode selection, literal markup text, JSON import and invalid selection recovery.
- Actual desktop Chrome remains pending. These tests do not establish phone or screen-reader behavior.
