from pathlib import Path
p=Path('inspect.template.html').read_text()
for token,src in [('/*MODEL*/','model.js'),('/*DIAGRAM*/','diagram.js'),('/*UI*/','ui.js')]:
    assert p.count(token)==1
    p=p.replace(token,Path(src).read_text())
Path('inspect.html').write_text(p)
