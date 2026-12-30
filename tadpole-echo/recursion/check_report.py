"""Check report totals and conservation identities without importing model code."""
import json
from pathlib import Path
r=json.loads(Path(__file__).with_name("report.json").read_text())
assert len(r["results"])==3 and r["generations"]==3
modes=("greedy","sampled","anchored_sampled","oracle")
assert r["base_held_exact"]==sum(c["initial"]["held"]["exact"] for c in r["results"])
for c in r["results"]:
    for mode in modes:
        parent=c["initial"]["held"]["exact"]
        for i,g in enumerate(c["arms"][mode],1):
            assert g["generation"]==i and g["seed"]==c["chain"]+1000*i
            assert g["held"]["exact"]==parent+g["held_repaired"]-g["held_broken"]
            parent=g["held"]["exact"]
            for key in ("label_quality","label_fit","pool","held"):
                a=g[key];n=a["examples"]
                assert n==(162 if key=="held" else 486)
                assert sum(a["by_rule"])==a["exact"]
                assert a["exact"]*3<=a["notes"]<=a["exact"]*3+2*(n-a["exact"])
                assert all(0<=q<=n//3 for q in a["distinct_outputs_by_rule"])
            if mode=="oracle":assert g["label_quality"]["exact"]==486
            if mode=="anchored_sampled":assert g["label_quality"]["exact"]>=162
for mode in modes:
    for i,s in enumerate(r["summary"][mode]):
        generations=[c["arms"][mode][i] for c in r["results"]]
        assert s["label_exact"]==sum(g["label_quality"]["exact"] for g in generations)
        assert s["held_exact"]==sum(g["held"]["exact"] for g in generations)
        assert s["held_notes"]==sum(g["held"]["notes"] for g in generations)
        assert s["held_distinct_outputs_by_rule"]==[g["held"]["distinct_outputs_by_rule"] for g in generations]
print("Validated 36 generation records, all counts, label constraints, paired seeds, repaired/broken transitions.")
