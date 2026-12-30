from pathlib import Path
p=Path(__file__).parent
h=(p/'template.html').read_text().replace('__CORE__',(p/'core.js').read_text()).replace('__UI__',(p/'ui.js').read_text())
(p/'compare.html').write_text(h)
