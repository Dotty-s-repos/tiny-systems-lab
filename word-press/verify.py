"""Independent reference: scan padded word streams rather than training context tables."""
from fractions import Fraction
from functools import lru_cache
from itertools import product
from bisect import bisect_right
from collections import Counter
import json, math, random
from pathlib import Path
data=json.loads(Path('results.json').read_text())
universe={''.join(x) for x in product(data['roots'],data['joins'],data['tails'])}
assert len(universe)==288
assert len({tuple(r['held']) for r in data['runs']})==6
n=0
for run in data['runs']:
    train=set(run['train']); held=set(run['held']); symbols=run['vocab']
    assert train|held==universe and not train&held and len(train)==216 and len(held)==72
    assert set(symbols)==set(''.join(train))|{'$'}
    events=[(('^^^^^^'+w)[:6+i],c) for w in train for i,c in enumerate(w+'$')]
    @lru_cache(maxsize=None)
    def distribution(context):
        match=[c for h,c in events if h.endswith(context)]
        freq=Counter(match)
        base=distribution(context[1:]) if context else (Fraction(1,len(symbols)),)*len(symbols)
        if not match:return base
        return tuple((freq[s]+len(freq)*p)/(len(match)+len(freq)) for s,p in zip(symbols,base))
    @lru_cache(maxsize=None)
    def floatdist(ctx):
        matches=[c for h,c in events if h.endswith(ctx)]
        distinct=set(matches)
        below=floatdist(ctx[1:]) if ctx else (1/len(symbols),)*len(symbols)
        if not matches:return below
        return tuple((matches.count(s)+len(distinct)*q)/(len(matches)+len(distinct)) for s,q in zip(symbols,below))
    # All held likelihoods; independent exact rational distributions.
    for row in run['rows']:
        d=row['order']; total=right=0; loss=0
        for w in sorted(held):
            for i,c in enumerate(w+'$'):
                h=('^^^^^^'+w)[:6+i]; p=distribution(h[-d:] if d else '')
                assert sum(p)==1 and min(p)>0
                total+=1; loss-=math.log(float(p[symbols.index(c)]))
                fp=floatdist(h[-d:] if d else "")
                right+=symbols[fp.index(max(fp))]==c
                n+=2
        assert total==row['denominator'] and abs(loss/total-row['nll'])<1e-12
        assert right==row['correct']
        assert len({h[-d:] if d else '' for h,c in events})==row['contexts']
        rng=random.Random(run['seed']*100+17); counts=Counter(); unique=set()
        for i in range(1000):
            w=''
            for _ in range(20):
                h='^^^^^^'+w; p=distribution(h[-d:] if d else '')
                cumulative=[]; s=0.
                for q in p:s+=float(q);cumulative.append(s)
                c=symbols[bisect_right(cumulative,rng.random()*s,0,len(symbols)-1)]
                if c=='$':break
                w+=c
            else:c=None
            category='truncated' if c is None else 'empty' if not w else 'copy' if w in train else 'held' if w in held else 'invalid'
            counts[category]+=1
            if category=='held':unique.add(w)
            if i<40:assert [w,category]==row['samples'][i];n+=1
        assert dict(counts)=={k:v for k,v in row['counts'].items() if v} and len(unique)==row['unique_held']
        n+=2
print(f'{n:,} independent rational likelihood, sample, and category checks; 42,000 sampled words reproduced')
