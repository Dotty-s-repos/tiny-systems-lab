#!/usr/bin/env python3
"""
Tadpole Echo: can a learned musical transformation handle repeated notes
when it has never seen a repeated motif in training?

Run with Python 3 and NumPy:
  OPENBLAS_NUM_THREADS=1 python generalization.py
Prints exact counts and writes a local report.json. No network, data downloads,
or access to the published model is required; all six models train from scratch.
Both splits have 120 training motifs and 360 examples; 3 fixed seeds;
180 epochs and identical optimizer settings. The shared holdout is identical
between arms. This is a synthetic finite task, not a measure of general music
or language intelligence.

Observed in the original run (exact three-note answers):
  seed     distinct-only all held     shared held     random all held     shared held
  821           232/288                  92/117          273/288             113/117
  822           252/288                 105/117          268/288             108/117
  823           238/288                  98/117          259/288             108/117
All six fit 360/360 training replies. Shared repeated-note holdout:
295/351 vs 329/351 (~84.0% vs 93.7%, descriptive, not independent trials).
Across the distinct-only arm, fully repeated motifs yield 32/54 correct
vs 690/810 on two-equal motifs. The shared random test contains just one
all-equal motif, so no strong conclusion on matched all-equal performance.
A symbolic rule succeeds by construction on every possible motif.

"""
import itertools, json, math
from collections import Counter
import pathlib
from pathlib import Path
import numpy as np
N=6
RULES=("copy","reverse","mirror")
WIDTH=48
VOCAB=12 # six notes, three rule tokens, three response-position tokens
def rule(rule_id, motif):
    a,b,c=motif
    return ((a,b,c),(c,b,a),(5-a,5-b,5-c))[rule_id]
def dataset():
    rng=np.random.default_rng(1802)
    motifs=list(itertools.product(range(N),repeat=3))
    rng.shuffle(motifs)
    train=motifs[:162]; held=motifs[162:]
    def expand(motifs):
        x=[];y=[]
        for m in motifs:
            for r in range(3):
                x.append([6+r,*m,9,10,11]);y.append(rule(r,m))
        return np.asarray(x),np.asarray(y)
    return expand(train),expand(held),train,held
def initialize(seed):
    rng=np.random.default_rng(seed)
    return {
        "E":rng.normal(0,.26,(VOCAB,WIDTH)),
        "R":rng.normal(0,.12,(WIDTH,WIDTH)),
        "b":np.zeros(WIDTH),
        "O":rng.normal(0,.14,(WIDTH,N)),
        "c":np.zeros(N)}
def forward(p,x):
    h=[np.zeros((len(x),WIDTH))]
    for t in range(7):
        h.append(np.tanh(p["E"][x[:,t]]+h[-1]@p["R"]+p["b"]))
    logits=np.stack([h[t]@p["O"]+p["c"] for t in (5,6,7)],axis=1)
    return logits,h
def prob(z):
    e=np.exp(z-z.max(axis=-1,keepdims=True));return e/e.sum(axis=-1,keepdims=True)
def loss_grad(p,x,y):
    z,h=forward(p,x);q=prob(z)
    # Derivative averaged over all three supervised response positions.
    loss=float(-np.log(q[np.arange(len(x))[:,None],np.arange(3),y]+1e-30).mean())
    d=q.copy();d[np.arange(len(x))[:,None],np.arange(3),y]-=1;d/=3*len(x)
    g={k:np.zeros_like(v) for k,v in p.items()}
    dh=np.zeros_like(h[0])
    for t in range(6,-1,-1):
        if t>=4:
            dout=d[:,t-4,:]
            g["O"]+=h[t+1].T@dout;g["c"]+=dout.sum(axis=0);dh+=dout@p["O"].T
        da=dh*(1-h[t+1]**2)
        np.add.at(g["E"],x[:,t],da);g["R"]+=h[t].T@da;g["b"]+=da.sum(axis=0)
        dh=da@p["R"].T
    return loss,g
def metrics(p,x,y):
    z,_=forward(p,x);q=prob(z);a=q.argmax(axis=-1)
    return {"loss":float(-np.log(q[np.arange(len(x))[:,None],np.arange(3),y]+1e-30).mean()),"note":float((a==y).mean()),"exact":float((a==y).all(axis=1).mean()),"by_rule":[float((a[i::3]==y[i::3]).all(axis=1).mean()) for i in range(3)]}
def baseline(train_x,train_y,held_x,held_y):
    # Nearest training motif under Hamming distance, ties deterministically lexicographic.
    pool={tuple(x[1:4]):y for x,y in zip(train_x[::3],train_y[::3])}
    guesses=[]
    for row in held_x:
        m=tuple(row[1:4]);r=int(row[0]-6)
        closest=min(pool,key=lambda n:(sum(a!=b for a,b in zip(n,m)),n))
        guesses.append(rule(r,closest))
    a=np.asarray(guesses)
    return {"exact":float((a==held_y).all(axis=1).mean()),"note":float((a==held_y).mean())}
def gradient_probe():
    x,y=dataset()[0];p=initialize(91);x,y=x[:6],y[:6]
    _,g=loss_grad(p,x,y);eps=1e-5
    for k,q in p.items():
        for i in [tuple(0 for _ in q.shape),tuple(s//2 for s in q.shape),tuple(s-1 for s in q.shape)]:
            old=q[i];q[i]=old+eps;lp=loss_grad(p,x,y)[0];q[i]=old-eps;lm=loss_grad(p,x,y)[0];q[i]=old
            assert abs((lp-lm)/(2*eps)-g[k][i])<2e-7,(k,i)
def train(seed=1204,epochs=180):
    (x,y),(v,w),mt,mv=dataset()
    p=initialize(seed);m={k:np.zeros_like(a) for k,a in p.items()};s={k:np.zeros_like(a) for k,a in p.items()}
    rng=np.random.default_rng(seed+1);history=[];step=0
    def record(epoch):
        history.append({"epoch":epoch,"train":metrics(p,x,y),"held":metrics(p,v,w)})
    record(0)
    for epoch in range(1,epochs+1):
        for i in np.array_split(rng.permutation(len(x)),8):
            _,g=loss_grad(p,x[i],y[i]);step+=1
            for k in p:
                m[k]=.9*m[k]+.1*g[k];s[k]=.999*s[k]+.001*g[k]**2
                p[k]-=.007*(m[k]/(1-.9**step))/(np.sqrt(s[k]/(1-.999**step))+1e-8)
        if epoch in (1,5,10,20,40,80,120,epochs):record(epoch)
    result={"seed":seed,"params":sum(v.size for v in p.values()),"train_motifs":len(mt),"held_motifs":len(mv),"history":history,
        "baseline":baseline(x,y,v,w),"held": [list(a) for a in mv]}
    model={k:v.tolist() for k,v in p.items()}
    return result,model
motifs=list(itertools.product(range(N),repeat=3))
def kind(m):
    return ['','all_same','two_same','all_distinct'][len(set(m))]
def expand(ms):
    x=[]; y=[]
    for m in ms:
        for r in range(3):
            x.append([6+r,*m,9,10,11]); y.append(rule(r,m))
    return np.array(x),np.array(y)
def fit(ms,seed):
    x,y=expand(ms)
    p=initialize(seed)
    m={k:np.zeros_like(a) for k,a in p.items()}
    s={k:np.zeros_like(a) for k,a in p.items()}
    rng=np.random.default_rng(seed+1)
    step=0
    for epoch in range(180):
        for i in np.array_split(rng.permutation(len(x)),8):
            _,g=loss_grad(p,x[i],y[i]);step+=1
            for k in p:
                m[k]=.9*m[k]+.1*g[k];s[k]=.999*s[k]+.001*g[k]**2
                p[k]-=.007*(m[k]/(1-.9**step))/(np.sqrt(s[k]/(1-.999**step))+1e-8)
    return p
def evaluate(p,ms):
    x,y=expand(ms)
    a=forward(p,x)[0].argmax(axis=-1)
    ok=(a==y).all(axis=1)
    return {'motifs':len(ms),'exact':int(ok.sum()),'total':len(y),'notes_correct':int((a==y).sum()),'rules':{r:int(ok[i::3].sum()) for i,r in enumerate(RULES)}}
def run():
    # Same 120 motifs / 360 examples in both arms, same initialization
    # and number of optimizer steps. Random split fixed independently.
    distinct=[m for m in motifs if kind(m)=='all_distinct']
    shuffled=list(motifs);np.random.default_rng(5279).shuffle(shuffled)
    splits={'distinct_only':distinct,'random_matched':shuffled[:len(distinct)]}
    assert len(distinct)==120 and len(set(distinct))==120
    common=sorted(set(motifs)-set(splits['distinct_only'])-set(splits['random_matched']))
    assert len(common)==39
    runs=[]
    for arm,ms in splits.items():
        held=[m for m in motifs if m not in set(ms)]
        assert len(held)==96 and not set(ms)&set(held)
        print(arm,Counter(map(kind,ms)),Counter(map(kind,held)),flush=True)
        for seed in [821,822,823]:
            p=fit(ms,seed)
            row={'arm':arm,'seed':seed,'train':evaluate(p,ms),'held':evaluate(p,held),'shared_held':evaluate(p,common),
                 'by_kind':{k:evaluate(p,sub) for k in ['all_same','two_same','all_distinct'] if (sub:=[m for m in held if kind(m)==k])}}
            runs.append(row)
            print(json.dumps(row),flush=True)
    report={'description':'Test a repeated-note structural holdout vs size-matched random motif split. All seeds predeclared; no model selection. Exact reply counts, not general musicality. Different held sets, so compare strata with care.',
            'dataset':{key:{'train':list(vals),'held':[m for m in motifs if m not in set(vals)]} for key,vals in splits.items()},'runs':runs}
    pathlib.Path(__file__).with_name('report.json').write_text(json.dumps(report,indent=2)+'\n')
if __name__=='__main__':
    gradient_probe()
    run()
