from pathlib import Path as P
s=P('template.html').read_text().replace('__PRESETS__',P('presets.json').read_text()).replace('__CORE__',P('core.js').read_text()).replace('__UI__',P('ui.js').read_text())
P('desk.html').write_text(s)
