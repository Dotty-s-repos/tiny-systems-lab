"""Independent exact reference enumerates conditional draws as count distributions."""
from itertools import product
from fractions import Fraction
import json,random,math,bisect
from pathlib import Path
d=json.loads(Path('result.json').read_text());n=0
for r in d:
    train=r['train']; held=set(r['held']); trainset=set(train)
    assert len(trainset)==216 and len(held)==72 and not held&trainset
    roots=sorted(set(w[:3] for w in train));joins=sorted(set(w[3] for w in train));tails=sorted(set(w[4:] for w in train))
    v=[''.join(v) for v in product(roots,joins,tails)]
    assert set(v)==trainset|held
    for m in r['models']:
        weights=[]
        kind=m['kind']
        for w in v:
            a=[x for x in train if x[:3]==w[:3]]
            b=[x for x in train if x[3]==w[3]]
            c=[x for x in train if x[4:]==w[4:]]
            if kind=='independent':
                p=Fraction(len(a),216)*Fraction(len(b),216)*Fraction(len(c),216)
            elif kind=='word1':
                p=Fraction(int(w in trainset)+1,216+288)
            else:
                # Uniform pseudo-observations for each tail within each root.
                alpha=1 if kind=='pair1' else 12
                pseudo=[t for t in tails for _ in range(alpha)]
                obs=[x[4:] for x in a]+pseudo
                p=Fraction(len(a),216)*Fraction(len(b),216)*Fraction(obs.count(w[4:]),len(obs))
            weights.append(p)
        assert sum(weights)==1
        for (word,num,den),w,p in zip(m['prob'],v,weights):
            assert word==w and Fraction(num,den)==p
            n+=1
        hm=sum(p for w,p in zip(v,weights) if w in held)
        assert abs(float(hm)-m['held_mass'])<1e-13
        val=-sum(math.log(float(p)) for w,p in zip(v,weights) if w in held)/576
        assert abs(val-m['nll'])<1e-13
        cdf=[];s=0.
        for p in weights:s+=float(p);cdf.append(s)
        rng=random.Random(r['seed']*100+17);seen=set();count=0
        for i in range(1000):
            w=v[bisect.bisect_right(cdf,rng.random()*s,0,len(v)-1)]
            if w in held:count+=1;seen.add(w)
            if i<40:assert m['samples'][i]==[w,'held' if w in held else 'copy'];n+=1
        assert m['counts']==dict(held=count,copy=1000-count,invalid=0,empty=0,truncated=0)
        assert m['unique_held']==len(seen)
        n+=5
print(f'{n} independent probability and sampling checks, 24,000 sample draws reproduced')
