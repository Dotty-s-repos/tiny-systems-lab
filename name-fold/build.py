from pathlib import Path
s=Path('template.html').read_text()
for a,b in [('MODEL','model.js'),('PLACES','places.json'),('UI','ui.js')]:s=s.replace('/*'+a+'*/',Path(b).read_text())
Path('desk.html').write_text(s)
