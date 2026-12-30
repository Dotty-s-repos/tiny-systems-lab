# Live color-shortcut comparison

Open `compare.html` in a browser. Select any of the 216 geometry tuples, orientation and foreground color. The current and counterfactual opposite-color grids appear together. Both seed-zero networks compute their predictions from the actual saved parameters with every control change; predictions are not looked up. Geometry membership is explicit (train or held-out), true labels and correct/wrong text accompany predictions, and the two-class softmax confidence is labeled. Swap color, cycle through held-out geometry (wraps), or reset. The table separately aggregates actual results over five paired seed runs; the interactive viewer runs seed zero only. No accounts, storage, sound, network or external dependencies.

- `compare.html`: self-contained 210,386-byte browser page, exact embedded data.
- `inference.js`: actual-weight, portable two-layer inference using binary color channels and softmax.
- `viewer-ui.js` / `viewer.template.html`: native selects/buttons, visual 12×12 grids with readable description, two visible predictions for each hue.
- `build_viewer.py`: deterministic generation; two builds byte-identical.
- `viewer-check.cjs`: run with Node. Reads the exact HTML scripts, verifies report and weight objects identical to originals, tests 432 model/example predictions against independent scalar fixtures (maximum probability delta 2.22e-16). 68,481 mock DOM and numerical assertions across both complete grids, confidence/label text, geometry membership, wrap-around, reset and aggregate. Separate HTML parsing confirmed unique IDs, all six selects labeled, no remote resource attributes. All earlier files reopened and remained unchanged.

No actual Chrome/phone or screen-reader acceptance yet; mock DOM is not live rendering. Ready for supported preview/publication.
