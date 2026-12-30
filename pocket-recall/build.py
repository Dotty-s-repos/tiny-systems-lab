from pathlib import Path
root=Path(__file__).resolve().parent
template=(root/'template.html').read_text()
core=(root/'model.js').read_text()
ui=(root/'ui.js').read_text()
for src in (core,ui):
    assert '</script' not in src.lower()
assert template.count('/* CORE */')==template.count('/* UI */')==1
(root/'index.html').write_text(template.replace('/* CORE */','const PocketRecall = (() => {const module={exports:{}};\n'+core+'\nreturn module.exports;})();').replace('/* UI */',ui))
