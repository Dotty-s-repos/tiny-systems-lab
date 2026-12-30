# Names on the Fold

A local search experiment inspired by an atlas whose exact spellings worked but ASCII substitutions missed. This is an entirely **fictional 18-place directory**, not a geographical claim or a copy of the atlas. Open **desk.html**; no network, external asset, account or library is required.

Literal mode normalizes NFC, simple Unicode lowercase and whitespace; Expanded adds two Latin-focused folding profiles, stripping combining marks attached to Latin bases while preserving marks attached to other scripts, and explicitly handling ø (o/oe), æ (a/ae), œ (oe), ß (ss), ł, đ, ð and þ. The two profiles are independent, not all mixed transliterations. Punctuation and ordinary spellings are not globally conflated. This is not universal language-aware collation or full Unicode casefold.

Matching order: whole names or aliases before prefixes before contained substrings; within each match class, literal name, literal alias, folded name, folded alias. Stable ties use the original record ID. All original names, IDs and aliases remain visible; even when multiple complete keys collide, the tool never automatically picks one identity.

- **Mora**: Literal finds Mora; Expanded finds Mora, Møra and Mørasund. The first two are separate complete matches, explicitly flagged.
- **Moera**: finds Møra's registered alias and Mørasund's alias prefix, not Mora.
- **Arholm**, **Elara**, **Flussweg**, **Muller Tor**: each exact spelling precedes the separate folded-name collision.
- Decomposed E + combining acute matches Élara, and a combining mark on a non-Latin base is preserved.
- Region filters, example buttons, matched original field and comparison key are exposed in the page; no results or multiple full-name matches are announced as text.

## Reproduce

`python oracle.py` generates a regenerable oracle.json of 377 queries × 2 modes × 4 region choices. Python uses NFC and NFD segmentation and literal regular-expression matching; JS uses direct string comparisons and explicit mark handling. `python build.py` inlines the model and data into desk.html. `node test.js` verifies the 3,016 queries and exact match reasons against Python, plus simulated DOM behavior for every case and clear/example controls.

Live desktop Chrome/touch/screen-reader tests pending approved preview or publication. Mock assertions are not browser tests.
