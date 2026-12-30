from pathlib import Path
import json, re
d=Path(__file__).parent
read=lambda n:(d/n).read_text()
catalog=json.loads(read('catalog.json'))
assert catalog['schema']==1 and all(p['id']==p['date']+'/'+p['project'] for p in catalog['projects'])
# Encode JSON safely in a script block. Treat all titles and archive paths as text.
payload=json.dumps(catalog,ensure_ascii=True,separators=(',',':')).replace('<','\\u003c').replace('>','\\u003e').replace('&','\\u0026')
template=read('viewer.template.html')
assert all(template.count(k)==1 for k in ['/* @MODEL@ */','/* @CATALOG@ */','/* @UI@ */'])
blocks={'MODEL':read('model.js'),'CATALOG':'globalThis.SHELF_DATA='+payload+';','UI':read('ui.js')}
out=re.sub(r'/\* @(MODEL|CATALOG|UI)@ \*/',lambda m:blocks[m.group(1)],template)
(d/'index.html').write_text(out)
