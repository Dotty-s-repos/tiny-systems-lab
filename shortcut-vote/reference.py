"""Independent scalar gradient and Decimal intervention sweep."""
from pathlib import Path
from decimal import Decimal as D,localcontext
import json,math,itertools
f=Path(__file__).parent
data=json.loads((f/'models.json').read_text())
refs=[]
with localcontext() as ctx:
 ctx.prec=50
 for m in data['models']:
  w=list(map(lambda x:D(str(x)),m['weights']));rate=D(str(m['agreement']));L=D(str(data['regularization']))
  g=[L*x for x in w];loss=L*sum(x*x for x in w)/2
  for c in data['cases']:
   x=list(map(D,[*c['votes'],c['shortcut'],1]));y=D(c['target']);weight=(rate if c['shortcut']==c['target'] else 1-rate)/8
   z=y*sum(a*b for a,b in zip(x,w));q=1/(1+z.exp())
   for i in range(5):g[i]-=weight*y*x[i]*q
   loss+=weight*(1+(-z).exp()).ln()
  assert max(abs(x) for x in g)<D('1e-10')
  assert abs(loss-D(str(m['train_loss'])))<D('1e-12')
  assert max(w[:3])-min(w[:3])<D('1e-10') and abs(w[-1])<D('1e-10')
  cases=[]
  for mask in range(8):
   out=[]
   for mode in ('observe','zero','oracle'):
    groups={k:{'correct':0,'wrong':0,'tie':0,'n':0} for k in ('all','aligned','conflict')}
    predictions=[]
    for c in data['cases']:
     values=[0 if mask&(1<<i) else v for i,v in enumerate(c['votes'])]+[c['shortcut'] if mode=='observe' else 0 if mode=='zero' else c['target'],1]
     terms=[D(v)*t for v,t in zip(values,w)];z=sum(terms);p=1/(1+(-z).exp())
     pred=1 if z>D('1e-10') else -1 if z< -D('1e-10') else 0
     hit='tie' if not pred else 'correct' if pred==c['target'] else 'wrong'
     for k in ['all','aligned' if c['shortcut']==c['target'] else 'conflict']:
      groups[k][hit]+=1;groups[k]['n']+=1
     predictions.append({'terms':list(map(float,terms)),'logit':float(z),'p':float(p),'pred':pred})
    out.append({'predictions':predictions,'stats':groups})
   cases.append(out)
  refs.append(cases)
  print(m['agreement'], 'baseline',cases[0][0]['stats'],'zero shortcut',cases[0][1]['stats'],'one honest vote and shortcut zero',cases[1][1]['stats'])
(f/'reference.json').write_text(json.dumps(refs,separators=(',',':'))+'\n')
