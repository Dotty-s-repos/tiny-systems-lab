from pathlib import Path as P
P('desk.html').write_text(P('template.html').read_text().replace('__DATA__',P('result.json').read_text().replace('<','\\u003c')).replace('__JS__',P('ui.js').read_text()))
