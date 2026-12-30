from pathlib import Path
s=Path('template.html').read_text()
for tag,p in [('DATA','results.json'),('MODEL','model.js'),('UI','ui.js')]:
    v=Path(p).read_text()
    assert '</script' not in v.lower()
    s=s.replace('/* '+tag+' */',v)
Path('desk.html').write_text(s)
