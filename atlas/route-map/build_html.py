from html import escape
from pathlib import Path
import json
p=Path(__file__).resolve().parent
stops=json.loads((p/'stops.json').read_text())
assert len({r['url'] for r in stops})==15
districts=list(dict.fromkeys(r['district'] for r in stops))
labels={'read':'Observed','solo':'Solo activity','joint':'Cooperated'}
parts=[]
for i,d in enumerate(districts):
    parts.append(f'<section class="group" data-district="{escape(d)}" aria-labelledby="heading-{i}"><h2 id="heading-{i}">{escape(d)}</h2><ol>')
    for r in (s for s in stops if s['district']==d):
        parts.append(f'<li class="stop" data-status="{r["status"]}"><span class="mark" aria-hidden="true"></span><div class="stopline"><a href="{escape(r["url"])}">{escape(r["name"])}</a><span class="badge">{labels[r["status"]]}</span></div><p>{escape(r["note"])}</p></li>')
    parts.append('</ol></section>')
html=(p/'template.html').read_text().replace('<!--DISTRICTS-->',''.join(f'<option>{escape(d)}</option>' for d in districts)).replace('<!--GROUPS-->','\n'.join(parts))
(p/'index.html').write_text(html)
