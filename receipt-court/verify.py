from pathlib import Path
import itertools,json,random,collections,hashlib
fields=('author','custodian','publisher','permission')
domains=[['Ivy','Moss','Pip','none','?']]*3+[['workshop','public','denied','none','?']]
truth=['Ivy','Moss','Pip','workshop']
def state(xs,t):
    distinct=sorted(dict.fromkeys(xs))
    if not distinct:return 'missing'
    if len(distinct)!=1:return 'conflict'
    if distinct[0]=='?':return 'uncertain'
    if distinct[0]!=t:return 'wrong'
    return 'exact'
def fixture(pairs,truth):
    obs=collections.defaultdict(list)
    for f,v in pairs:obs[f].append(v)
    return dict(source='\n'.join(f'{f}={v}' for f,v in pairs),truth=truth,states=[state(obs[k],v) for k,v in zip(fields,truth)],duplicates=[len(obs[k])-len(set(obs[k])) for k in fields])
single=[]
for i,f in enumerate(fields):
    for t in domains[i][:-1]:
        for n in range(6):
            for combo in itertools.combinations(domains[i],n):
                single.append(dict(field=f,truth=t,claims=combo,state=state(combo,t)))
rng=random.Random(71241); cases=[]
for _ in range(2048):
    q=[rng.choice(d[:-1]) for d in domains]
    pairs=[(f,rng.choice(d)) for f,d in zip(fields,domains) for i in range(rng.randint(0,8))]
    rng.shuffle(pairs);cases.append(fixture(pairs,q))
choices=[list(itertools.chain.from_iterable(itertools.combinations(d,n) for n in range(len(d)+1))) for d in domains]
counts=collections.Counter()
for seq in itertools.product(*choices):
    scores=[state(xs,t) for xs,t in zip(seq,truth)]
    counts[f'{sum(s!="missing" for s in scores)}/{scores.count("exact")}/{scores.count("conflict")}']+=1
out={'single':single,'cases':cases,'joint':dict(sorted(counts.items())),'truth':truth}
p=Path('fixtures.json');p.write_text(json.dumps(out,separators=(',',':'),sort_keys=True)+'\n')
print(len(single),len(cases),sum(counts.values()),len(counts),'joint bins',hashlib.sha256(p.read_bytes()).hexdigest())
