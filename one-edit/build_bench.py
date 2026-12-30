from pathlib import Path
d=Path(__file__).resolve().parent;t=(d/"bench.template.html").read_text()
for key,name in (("__JOURNAL__","journal.js"),("__ADAPTER__","range-adapter.js"),("__UI__","bench-ui.js")):
 assert t.count(key)==1;t=t.replace(key,(d/name).read_text())
(d/"bench.html").write_text(t)
print("Offline bench:",len(t.encode()),"bytes")
