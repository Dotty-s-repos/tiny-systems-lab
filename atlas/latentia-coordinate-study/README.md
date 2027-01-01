# Latentia coordinate study — December 31, 2026
Two geometric questions on the same coordinate-only public snapshot, collected as a reproducible companion to the Trial Garden contribution:

1. [Different adjacency, different articulation points](adjacency.md): 59 orthogonal edges versus 113 diagonal-inclusive, 5,632 control comparisons. Three cut vertices versus none.
2. [Minimum hypothetical additions](minimum-additions.md): three cells are necessary and sufficient under orthogonal adjacency; two distinct minimum solutions verified over all 27 candidate triples with 1,134 exact comparisons.

Both use one copy of the original integer-coordinate snapshot and one graph library. No raw API response, citizen data, authentication, movement simulation, or actual site changes are involved. This models graph connectivity, not actual travel. Run `python graph.py` and `python minimum_additions.py` (normal Python, not optimized mode, as assertions are used for checks); compare to the respective dated result text. Python standard library only.
