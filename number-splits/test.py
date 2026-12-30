"""Independent scalar inference and score audit of the complete saved models."""
import json,math,numpy as np
from pathlib import Path
D=Path(__file__).resolve().parent
d=json.loads((D/'results.json').read_text())
p=json.loads((D.parent/'number-steps-prepared/results.json').read_text())
z=np.load(D/'weights.npz',allow_pickle=False)
checks=0
def ck(condition):
    global checks
    assert condition
    checks+=1
ck(len(z.files)==72*4)
ck(d['splitSeeds']==list(range(826,832)))
ck(len({tuple(s['testIndices']) for s in d['splits']})==6)
for s in d['splits']:
    train=set(s['trainIndices']);test=set(s['testIndices'])
    ck(len(train)==68 and len(test)==32 and not train&test and train|test==set(range(100)))
    ck(set(a+b for i in train for a,b in [divmod(i,10)])==set(range(19)))
    for a in range(10):
        for b in range(10):ck((a*10+b in test)==(b*10+a in test))
    for i,r in enumerate(s['runs']):
        w,b,q,c=[z[f"s{s['seed']}_r{i}_w{j}"] for j in range(4)]
        ck(w.shape==(20,32) and b.shape==(32,) and q.shape==(32,19) and c.shape==(19,))
        ck(sum(a.size for a in (w,b,q,c))==1299)
        if s['seed']==826:
            for old,new in zip(p['runs'][i]['weights'],(w,b,q,c)):ck(np.array_equal(old,new))
            ck(p['runs'][i]['prediction']==r['prediction'])
        # Independent scalar dot product: sum only input positions that are active.
        values=[]
        for k in range(100):
            a1,a2=divmod(k,10)
            active=[a1,a2+10] if r['mode']=='onehot' else list(range(a1))+list(range(10,10+a2))
            h=[math.tanh(float(b[j])+math.fsum(float(w[k,j]) for k in active)) for j in range(32)]
            logits=[float(c[j])+math.fsum(v*float(q[k,j]) for k,v in enumerate(h)) for j in range(19)]
            pred=max(range(19),key=lambda j:logits[j]) if r['objective']=='categorical' else sum(v>=0 for v in logits)
            values.append(pred);ck(pred==r['prediction'][k])
        for inds,stats in [(train,r['train']),(test,r['heldout']),(set(k for k in test if sum(divmod(k,10))>=10),r['heldoutCarry']),(set(k for k in test if sum(divmod(k,10))<10),r['heldoutNoCarry'])]:
            ck(len(inds)==stats['n'])
            ck(sum(values[k]==sum(divmod(k,10)) for k in inds)==stats['correct'])
            ck(sum((values[k]>=10)==(sum(divmod(k,10))>=10) for k in inds)==stats['carry_correct'])
print(checks,'checks including 7200 independent scalar predictions; original split exact down to every weight.')
print('Five new splits cover',len(set().union(*(set(s['testIndices']) for s in d['splits'][1:]))),'distinct ordered pairs; repeat observations are not independent trials.')
