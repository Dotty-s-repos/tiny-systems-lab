"""Independent brute-force full-assignment solver; no role factorization."""
import json,itertools,random
from pathlib import Path
d=Path(__file__).parent
def lum(h):
 rgb=[int(h[i:i+2],16)/255 for i in (1,3,5)]
 def convert(x):return x/12.92 if x<=.04045 else pow((x+.055)/1.055,2.4)
 return .2126*convert(rgb[0])+.7152*convert(rgb[1])+.0722*convert(rgb[2])
def ratio(a,b):
 x,y=sorted((lum(a),lum(b)))
 return (y+.05)/(x+.05)
def brute(t):
 roles=list(t['roles']);palette=t['palette'];keys=sorted(palette);good=[];attempts=0
 for inks in itertools.product(keys,repeat=len(roles)):
  attempts+=1;assignment=dict(zip(roles,inks))
  margin=min(ratio(palette[assignment[c['role']]],palette[c['bg']])/c['goal'] for c in t['checks'])
  if margin>=1:
   changed=sum(assignment[k]!=t['roles'][k] for k in roles)
   good.append((changed,-margin,inks))
 if not good:return {'count':'0','minimumCount':'0','minChanges':None,'bestMargin':None,'repair':None,'attempts':attempts}
 c,m,inks=min(good)
 return {'count':str(len(good)),'minimumCount':str(sum(g[0]==c for g in good)),'minChanges':c,'bestMargin':-m,'repair':dict(zip(roles,inks)),'attempts':attempts}
rng=random.Random(2704)
themes=[p['theme'] for p in json.loads((d/'presets.json').read_text())]
for i in range(512):
 colors=['#000000','#ffffff','#767676','#777777','#689d6a','#161618','#f5f3ee'] if i%2==0 else ['#%06x'%rng.randrange(2**24) for _ in range(6)]
 rng.shuffle(colors);palette=dict(zip('abcdefg',colors[:rng.randint(2,6)]));keys=list(palette)
 roles={r:rng.choice(keys) for r in 'wxyz'[:rng.randint(1,4)]}
 tests=[dict(label=r+str(j),role=r,bg=rng.choice(keys),goal=rng.choice([3,4.5,7])) for r in roles for j in range(rng.randint(1,3))]
 themes.append(dict(palette=palette,roles=roles,checks=tests))
# More feasible and near-feasible cases: every role has a supported opposing surface.
for i in range(256):
 palette={'black':'#000000','white':'#ffffff',**{k:'#%06x'%rng.randrange(2**24) for k in 'abc'}}
 keys=list(palette);roles={r:rng.choice(keys) for r in 'wxyz'[:rng.randint(1,4)]}
 tests=[]
 for r in roles:
  bg=rng.choice(['black','white'])
  tests.extend(dict(label=r+str(j),role=r,bg=bg,goal=rng.choice([3,4.5,7])) for j in range(rng.randint(1,3)))
 themes.append(dict(palette=palette,roles=roles,checks=tests))
out=[dict(theme=t,expected=brute(t)) for t in themes]
(d/'reference.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
print(len(out),sum(o['expected']['attempts'] for o in out),'full assignments',sum(o['expected']['minChanges'] is None for o in out),'infeasible cases')
