from pathlib import Path
root=Path(__file__).resolve().parent
source=(root/'rule-preview.js').read_text()
template=(root/'preview.template.html').read_text()
assert template.count('/* INSERT_RULE_MODULE */')==1
(root/'preview.html').write_text(template.replace('/* INSERT_RULE_MODULE */',source))
