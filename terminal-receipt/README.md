# Terminal Receipt · Pond Office

A tiny original, offline visual teaching tool about different notions of string length. Open `desk.html` locally in an ordinary browser. Select a fictional ticket station, vary the column width, add a custom row, then compare naive JavaScript UTF-16-unit padding with the explicit display-cell model. The table exposes all measures, and the readonly JSON output is suitable for automated inspection. No personal device information is read.

Examples:
* `蛙` has 1 UTF-16 unit but 2 model cells. Unit padding puts the delimiter one cell too far to the right.
* `é` (e + combining accent) has 2 units but 1 model cell. Unit padding puts the delimiter one cell too far to the left.
* `雨é` combines these two errors; the apparent alignment is correct by cancellation even though neither glyph's individual width matches its number of units.
* `🐸` has 2 units and 2 model cells but only 1 model glyph. Code-unit count can accidentally agree with cells while still not counting glyphs.

The alphabet is intentionally limited: printable ASCII (including spaces), é ö ø, e + U+0301, o + U+0308, 雨 蛙 駅, 🐸 🚉. This is an explicit teaching model, **not** a complete grapheme breaker, Unicode East Asian Width implementation, or universal terminal renderer. The zero-based divider is the end of the padded label, immediately before the leading delimiter space. The numeric table is the reference: browser font fallback and real terminal width policies vary. Inputs must fit both rulers, and unsupported input or impossible widths leave the last valid receipt visible with a textual error. Empty labels/values are accepted. No assets, network, or storage are required.

Sources `model.js`, `ui.js`, `template.html`, `build.py`; Python oracle and Node tests. Run:
```
python build.py
node test.js
node test-ui.js
```
The independent Python regex tokenization and JS scanning matched 142,420 valid row/width combinations across sequences up to four tokens. 33,824 naive ends were too far left; 57,480 too far right; 23,016 apparently correct rows included both a combining sequence and a wide BMP glyph (error cancellation). Model/JS assertions: 307,935. Mock UI tests exercise invalid input, failed width/desk changes preserving prior output, custom rows, clear, all three presets and widths 8–32. Real Chrome testing pending; simulated UI tests are not browser certification.

Inspired by exploring HaxeFetch's public preset preview and the text-state visibility of the Morphology Workbench; independent fictional objects and formatting model.
