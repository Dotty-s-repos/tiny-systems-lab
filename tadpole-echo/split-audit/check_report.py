"""Independent counts for disagreement rows from split audit."""
from collections import Counter
import json
from pathlib import Path
r=json.loads(Path(__file__).with_name('report.json').read_text())
iv=[0,0,0];vote=mean=0;hist=[0,0,0,0]
for s in r['per_split']:
 good=162-len(s['errors']);vc=mc=good;sc=[good]*3;hh=[good,0,0,0]
 seen=set()
 for e in s['errors']:
  key=(e['mode'],tuple(e['motif']));assert key not in seen;seen.add(key)
  motif=e['motif'];target={'copy':motif,'reverse':motif[::-1],'mirror':[5-n for n in motif]}[e['mode']]
  assert e['target']==target
  wrong=sum(p!=target for p in e['predictions']);hh[wrong]+=1
  for k,p in enumerate(e['predictions']):sc[k]+=p==target
  for j,col in enumerate(zip(*e['predictions'])):
   votes=Counter(col);maxv=max(votes.values());allowed={n for n,v in votes.items() if v==maxv}
   assert e['vote_prediction'][j] in allowed
  vc+=e['vote_prediction']==target
  mc+=e['mean_prediction']==target
 assert sc==s['individual'] and vc==s['vote'] and mc==s['mean'] and hh==s['histogram']
 for k,c in enumerate(sc):iv[k]+=c
 vote+=vc;mean+=mc
 for k,c in enumerate(hh):hist[k]+=c
assert iv==r['individual_exact_by_init'] and vote==r['majority_exact'] and mean==r['mean_exact'] and hist==r['wrong_model_count_histogram']
print('Independent Counter/explicit rule check passed across 5 splits')
