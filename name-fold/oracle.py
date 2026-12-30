"""Independent regex-indexed reference on the fixed fictional corpus."""
import json, re, unicodedata as u
from pathlib import Path
rows=json.loads(Path('places.json').read_text())
table=[
 dict(zip(map(ord,'øæœßłđðþ'),['o','a','oe','ss','l','d','d','th'])),
 dict(zip(map(ord,'øæœßłđðþ'),['oe','ae','oe','ss','l','d','d','th']))]
def lit(s):return ' '.join(u.normalize('NFC',s).lower().split())
def keys(s):
    # NFD segment decomposition, preserving marks following non-Latin bases.
    out='';latin=False
    for x in u.normalize('NFD',lit(s)):
        if u.category(x).startswith('M'):
            if not latin:out+=x
        else:
            latin='LATIN' in u.name(x,'')
            out+=x
    return list(dict.fromkeys(u.normalize('NFC',out.translate(t)) for t in table))
def classify(row,query,wide):
    q=lit(query)
    if not q:return [99,row['name'],'browse','all',None]
    found=[]
    for i,term in enumerate([row['name']]+row['aliases']):
        mode='alias' if i else 'name'
        pairs=[(lit(term),q,False)]+([(a,b,True) for a in keys(term) for b in keys(q)] if wide else [])
        for subject,needle,folded in pairs:
            m=re.search(re.escape(needle),subject)
            if not m:continue
            r=0 if subject==needle else 1 if m.start()==0 else 2
            found.append([r*4+2*folded+bool(i),term,('folded ' if folded else 'literal ')+mode,['equal','prefix','contains'][r],subject])
    return min(found,key=lambda r:r[0]) if found else None
def search(q,wide,region):
    out=[]
    for row in rows:
        if region!='All' and row['region']!=region:continue
        hit=classify(row,q,wide)
        if hit:out.append([row['id'],*hit])
    return sorted(out,key=lambda r:(r[1],r[0]))
queries={'', ' ', 'Mora','Møra','Moera','Mora ', 'ARHOLM','Ærholm','AeRholm','Élara','E\u0301lara','Flussweg','Fluẞweg','q\u0301','q','Μάϊος','Μαιος','不', 'İ','i','øæ','oae', 'øæœß', 'zzzz'}
for row in rows:
    for field in [row['name']]+row['aliases']:
        for k in [field,lit(field),u.normalize('NFD',field),*keys(field)]:
            queries.update((k,k.upper(),k.strip()+' ',k[:1],k[:3],k[-3:]))
cases=[]
for q in sorted(queries):
    for wide in [False,True]:
        for region in ['All','Estuary','Highlands','Workshop']:
            cases.append(dict(q=q,wide=wide,region=region,results=search(q,wide,region),keys=keys(q)))
Path('oracle.json').write_text(json.dumps(cases,separators=(',',':'),ensure_ascii=False)+'\n')
print(len(queries),'queries',len(cases),'mode/region cases',sum(len(c['results']) for c in cases),'ranked hits')
