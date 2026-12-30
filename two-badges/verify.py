"""Independent scalar inference, dataset/labels and aggregate audit."""
import json,math,itertools,hashlib
from pathlib import Path
D=Path(__file__).parent;d=json.loads((D/'results.json').read_text());t=d['test'];n=d['testN']
def layer(w,b,x):return [math.fsum([bb]+[x[i]*w[i][j] for i in range(len(x))]) for j,bb in enumerate(b)]
def softmax(x):
 mx=max(x);e=[math.exp(v-mx) for v in x];den=math.fsum(e);return [v/den for v in e]
def forward(w,x):
 h=[math.tanh(v) for v in layer(w[0],w[1],x)]
 return softmax(layer(w[2],w[3],h)),softmax(layer(w[4],w[5],h))
def argmax(x):return max(range(len(x)),key=x.__getitem__)
assert n==len(t['x'])==576
counts={}
for i,(a,b,c,s) in enumerate(t['spec']):
 key=(a,b,c,s);counts[key]=counts.get(key,0)+1
 assert t['task'][i]==int(a!=b) and t['style'][i]==s and t['agree'][i]==(c==2*int(a!=b)-1)
 base=[a,b,c]+[1 if j==s else -1 for j in range(6)]
 assert all(abs(v-u)<=.1+1e-12 for v,u in zip(t['x'][i],base))
assert len(counts)==48 and all(v==12 for v in counts.values())
assert sum(t['agree'])==288
assert len({tuple(x) for x in t['x']})==576
# Save scalar probabilities for every original + counterfactual sample rounded at 13 decimal places.
probs=[];worst=0
for r in d['runs']:
 w=r['weights'];m={'n':n,'task':0,'style':0,'agreeN':288,'conflictN':288,'agreeTask':0,'conflictTask':0,'highStyle':0,'highStyleWrongTask':0,'highCorrectStyleWrongTask':0};tc=[];sc=[];row=[]
 for i,x in enumerate(t['x']):
  p,q=forward(w,x);a=argmax(p)==t['task'][i];b=argmax(q)==t['style'][i];hc=max(q)>=.95
  m['task']+=a;m['style']+=b;m['agreeTask' if t['agree'][i] else 'conflictTask']+=a;m['highStyle']+=hc;m['highStyleWrongTask']+=hc and not a;m['highCorrectStyleWrongTask']+=hc and b and not a
  tc.append(max(p));sc.append(max(q));f=x.copy();f[2]-=2*t['spec'][i][2];pf,qf=forward(w,f)
  row.append([*[round(v,13) for v in p+q],*[round(v,13) for v in pf+qf]])
 m['meanTaskConfidence']=math.fsum(tc)/n;m['meanStyleConfidence']=math.fsum(sc)/n
 for k,v in m.items():
  delta=abs(v-r['test'][k]);worst=max(worst,delta);assert delta<1e-12
 probs.append(row)
# Verify embedded data is exactly the persisted result.
assert ('const DATA='+ (D/'results.json').read_text().strip()+';') in (D/'desk.html').read_text()
(D/'scalar.json').write_text(json.dumps(probs,separators=(',',':'))+'\n')
print(len(d['runs'])*n,'original test cards and as many counterfactuals; max NumPy/scalar aggregate delta',worst)
