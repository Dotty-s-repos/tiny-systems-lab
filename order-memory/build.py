from pathlib import Path
s=Path("template.html").read_text()
for tag,name in [("__DATA__","experiment.json"),("__MODEL__","model.js"),("__UI__","ui.js")]:
    assert s.count(tag)==1
    s=s.replace(tag,Path(name).read_text())
Path("desk.html").write_text(s)
