from pathlib import Path
s=Path('template.html').read_text()
for tag,file in [('MODEL','model.js'),('UI','ui.js')]:
    v=Path(file).read_text();assert '</script' not in v.lower();s=s.replace('/* '+tag+' */',v)
Path('desk.html').write_text(s)
