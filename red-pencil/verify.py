from collections import Counter
from itertools import combinations,permutations
import json
def add(i,f,v):return dict(id=i,op='add',field=f,value=v)
def wd(i,t):return dict(id=i,op='withdraw',target=t)
events=[add('a','ink','moss'),add('a','ink','moss'),wd('b','a'),add('c','ink','coral'),add('d','drawer','A'),add('d','drawer','B'),wd('e','z'),wd('f','b')]
def read(xs):
    ids=set(x['id'] for x in xs)
    # Compare the literal event objects; no arrival order, counters or last-value behavior.
    collisions=sorted(i for i in ids if len({tuple(sorted(x.items())) for x in xs if x['id']==i})>1)
    no_collision=[x for x in xs if x['id'] not in collisions]
    cut_targets={x['target'] for x in no_collision if x['op']=='withdraw'}
    add_ids={x['id'] for x in no_collision if x['op']=='add'}
    result=[]
    for f in ['ink','drawer']:
        relevant=[x for x in no_collision if x['op']=='add' and x['field']==f and x['id'] not in cut_targets]
        values=sorted({x['value'] for x in relevant})
        result.append(dict(field=f,ids=sorted({x['id'] for x in relevant}),values=values,kind=['blank','one','conflict'][min(2,len(values))]))
    return dict(slots=result,collisions=collisions,pending=sorted(cut_targets-ids),wrongTarget=sorted(cut_targets&ids-add_ids),invalid=0)
def quick(xs):
    answer=[]
    for field in ['ink','drawer']:
        a=None
        for x in xs:
            if x['op']=='add' and x['field']==field:a=x
            if a is not None and x['op']=='withdraw' and x['target']==a['id']:a=None
        answer.append(a['value'] if a else 'blank')
    return answer
subsets=[]
for n in range(len(events)+1):
    for inds in combinations(range(len(events)),n):
        xs=[events[i] for i in inds];subsets.append(dict(inds=inds,truth=read(xs),quick=quick(xs)))
outcomes=Counter()
for order in permutations(range(len(events))):
    xs=[events[i] for i in order]
    assert read(xs)==read(events)
    outcomes['/'.join(quick(xs))]+=1
out=dict(events=events,subsets=subsets,outcomes=dict(sorted(outcomes.items())),full=read(events))
open('fixtures.json','w').write(json.dumps(out,separators=(',',':'),sort_keys=True)+'\n')
print(len(subsets),sum(outcomes.values()),outcomes)
