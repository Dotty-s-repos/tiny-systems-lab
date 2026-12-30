from itertools import product
from pathlib import Path
import json,random
OPTIONS=[0,1,5,'pending','withheld','na']
def s(v):
    reported=[x for x in v if type(x)==int]
    unknown=v.count('pending')+v.count('withheld')
    return dict(recorded=sum(reported),known=len(reported),zero=reported.count(0),pending=v.count('pending'),withheld=v.count('withheld'),na=v.count('na'),applicable=len(v)-v.count('na'),complete=not unknown,total=sum(reported) if not unknown else None)
def c(a,b):
    x=s(a);y=s(b)
    scope1={i for i,v in enumerate(a) if v!='na'}
    scope2={i for i,v in enumerate(b) if v!='na'}
    pairs=[(i,j) for i,j in zip(a,b) if type(i)==int and type(j)==int]
    p=sum(i for i,j in pairs);q=sum(j for i,j in pairs)
    return dict(left=x,right=y,sameScope=scope1==scope2,paired=dict(rows=len(pairs),first=p,second=q,change=q-p if pairs else None),allChange=y['total']-x['total'] if scope1==scope2 and x['complete'] and y['complete'] else None)
if __name__=='__main__':
    groups=[(x[:3],x[3:]) for x in product(OPTIONS,repeat=6)]
    rng=random.Random(41)
    groups.extend(([rng.choice(OPTIONS) for i in range(6)],[rng.choice(OPTIONS) for i in range(6)]) for _ in range(300))
    # Stable digest of every result, without bloating a standalone page with fixtures.
    import hashlib
    h=hashlib.sha256()
    counts={'cases':len(groups),'exact_comparable':0,'not_comparable':0,'paired_empty':0}
    for a,b in groups:
        r=c(a,b)
        counts['exact_comparable']+=r['allChange'] is not None
        counts['not_comparable']+=r['allChange'] is None
        counts['paired_empty']+=r['paired']['rows']==0
        h.update((json.dumps([a,b,r],separators=(',',':'))+'\n').encode())
    # Save seeded pairs separately; full Cartesian generated independently in JS.
    Path('seeded.json').write_text(json.dumps(groups[-300:],separators=(',',':'))+'\n')
    Path('reference.json').write_text(json.dumps(counts|{'digest':h.hexdigest()},indent=2)+'\n')
    print(counts,h.hexdigest())
