# The Last Octet

An original offline UTF-8 prefix puzzle, following a public ByteCrucible-256 playtest. No model code or weights reused. Open `desk.html`; use the hex tape, preset menu, original text encoder or 256-byte keyboard/pointer grid. Gray transitions are deliberately clickable: the tool explains bad prefixes and Undo. The seven puzzles distinguish valid next byte count from number of suffixes that finish the one current scalar. No network traffic or server dependency.

## Exact prefix semantics

The tape can contain many complete Unicode scalar values followed by a partial scalar. "Allowed" means the appended byte leaves a tape that could be extended to valid RFC 3629-style UTF-8. Strictly valid UTF-8 may include NUL, BOM and noncharacters; they are scalar values. Surrogates and overlong encodings are invalid.

At a boundary 179 bytes may begin the next scalar; for each pending state the allowed next byte interval is explicit. E0 allows A0–BF, ED 80–9F, F0 90–BF, F4 80–8F. Counts of exact completions: 1 at boundary (empty suffix), 64/4,096/262,144 with one/two/three ordinary continuation bytes remaining; E0 and ED each 2,048, F0 196,608, F4 65,536. An invalid prefix has zero completions. A state is not an arbitrary prediction mask for a model; it enforces only UTF-8 extendibility.

A subtle distinction found during verification: CPython's incremental strict decoder buffers ED A0–BF without an immediate error, even though these 32 prefixes cannot ever end in a scalar. It rejects them on completion. The independent reference uses exhaustive valid scalar-prefix membership to distinguish buffered and extendible. The desk rejects as soon as no legal completion exists.

## Verification

```
python reference.py
python build.py
node test.js
```

The Python reference enumerates every valid scalar (1,112,064), counts complete encodings by length 128,1,920,61,440,1,048,576, gathers all 17,651 distinct nonempty proper prefixes, and consults CPython's strict incremental decoder plus that prefix set for all 2,304 representative-state transitions and 65,792 raw one-/two-byte cases. The JS checks all fixtures, independently encodes every scalar using native TextEncoder and verifies every proper prefix remains incomplete, plus raw syntax and exact completion counts. Actual inline code exercised in a DOM mock: valid/invalid states, all 256 byte labels per sample, arrow cursor, append/undo, BOM retention, malformed-input rejection and seven challenge answers. Exact desktop Chrome, physical touch and screen-reader tests remain pending.
