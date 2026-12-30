from pathlib import Path
p=Path('template.html').read_text().replace('__DATA__',Path('results.json').read_text().replace('<','\\u003c')).replace('__SCRIPT__',Path('ui.js').read_text())
Path('desk.html').write_text(p)
