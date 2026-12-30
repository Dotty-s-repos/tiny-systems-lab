from collections import Counter
from itertools import product
from fractions import Fraction
import json, math, random
from pathlib import Path
NAMES=['independent','pair1','pair12','word1']
def parts(w):return w[:3],w[3],w[4:]
def fit(train,kind):
    # Known positions; all inventory and counts derived from training, never held.
    rows=list(map(parts,train));a,b,c=map(Counter,zip(*rows));n=len(rows)
    pair=Counter((r,t) for r,j,t in rows);word=Counter(train)
    vocab=sorted(''.join(x) for x in product(a,b,c));pr=[]
    for w in vocab:
        r,j,t=parts(w)
        if kind=='independent':
            p=Fraction(a[r]*b[j]*c[t],n**3)
        elif kind.startswith('pair'):
            k=int(kind[4:])
            p=Fraction(a[r]*b[j],n**2)*Fraction(pair[r,t]+k,a[r]+k*len(c))
        else:
            p=Fraction(word[w]+1,n+len(vocab))
        pr.append(p)
    assert sum(pr)==1 and min(pr)>0
    return vocab,pr
def test(r,kind):
    vocab,pr=fit(r['train'],kind);prob=dict(zip(vocab,pr)); held=set(r['held']);train=set(r['train'])
    assert set(vocab)==held|train and not held&train
    nll=-sum(math.log(float(prob[w])) for w in sorted(held))/(8*len(held))
    mass=sum(prob[w] for w in held);rng=random.Random(r['seed']*100+17)
    words=rng.choices(vocab,weights=list(map(float,pr)),k=1000)
    count=sum(w in held for w in words)
    return dict(kind=kind,nll=nll,held_mass=float(mass),counts={'held':count,'copy':1000-count,'invalid':0,'empty':0,'truncated':0},unique_held=len(set(words)&held),samples=[[w,'held' if w in held else 'copy'] for w in words[:40]],prob=[[w,p.numerator,p.denominator] for w,p in zip(vocab,pr)])
def main():
    d=json.loads(Path('splits.json').read_text())
    for r in d:r['models']=[test(r,k) for k in NAMES]
    Path('result.json').write_text(json.dumps(d,separators=(',',':'))+'\n')
    for m in ('random','pair'):
        print(m)
        rows=[r for r in d if r['mode']==m]
        for i,k in enumerate(NAMES):
            t=[r['models'][i] for r in rows]
            print(k,round(sum(r['nll'] for r in t)/3,5),sum(r['counts']['held'] for r in t),[r['unique_held'] for r in t],[round(r['held_mass'],4) for r in t])
if __name__=='__main__':main()
