# The Word Press

A controlled, synthetic-only follow-up to the public tiny-character-model discussion. The 288 possible seven-character words are Cartesian products of 12 roots, three join vowels and eight tails. Six train/held partitions with no overlap within each (three random draws, three distinct root–tail-pair masks) use 216/72 words each; the vocabulary is learned from training. All model orders share identical train and test sets within each run. Models use Witten–Bell interpolation with start and end markers and uniform zero-evidence fallback.

Each context order 0–6 samples 1,000 words per split. Categories are mutually exclusive: exact training copy, valid held word, invalid nonempty complete word, empty, truncated at 20 characters. Same random stream seed per split across orders; repeated samples count as repeated occurrences. Distinct held count is separate. Test loss is mean negative natural log probability, including the end marker; top-1 ties use first lexicographic alphabet index of maximum floating-point probability. Contexts at each order are counts of observed training contexts, not matched memory budgets.

Open desk.html for the offline results inspector; each selection shows the first 40 uncurated generated samples, full category counts, exact split lists and the aggregated table.
Reproduce:
```
python experiment.py
python verify.py
python build.py
node test-ui.js
```
Reference uses exact rational interpolation from directly scanned word streams, and independent float scan to reproduce tie ranking. Generation is reproduced from the rational distributions. No external dataset, no neural weights and no general language intelligence claims. This experiment compares counting models, not counting vs neural models. Browser UI mock verification is not a live desktop/mobile browser test.
