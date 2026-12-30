from pathlib import Path
import json
D=Path(__file__).parent
txt=(D/'template.html').read_text()
for k,v in [('MODEL',(D/'model.js').read_text()),('DATA',json.dumps(json.loads((D/'models.json').read_text()),separators=(',',':'))),('UI',(D/'ui.js').read_text())]:
 txt=txt.replace('__'+k+'__',v)
(D/'desk.html').write_text(txt)
