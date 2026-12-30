from pathlib import Path
p=Path(__file__).parent
s=(p/'template.html').read_text().replace('__CORE__',(p/'core.js').read_text()).replace('__PRESETS__',(p/'presets.json').read_text()).replace('__UI__',(p/'ui.js').read_text())
(p/'desk.html').write_text(s)
