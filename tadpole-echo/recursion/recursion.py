#!/usr/bin/env python3
"""Tadpole Echo: synthetic 3-note call/response learning, CPU NumPy, no external data."""
import itertools, json, math
from pathlib import Path
import numpy as np
N=6
RULES=("copy","reverse","mirror")
WIDTH=48
VOCAB=12 # six notes, three rule tokens, three response-position tokens
def rule(rule_id, motif):
    a,b,c=motif
    return ((a,b,c),(c,b,a),(5-a,5-b,5-c))[rule_id]
def dataset(split_seed=1802):
    rng=np.random.default_rng(split_seed)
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

# Fixed design, not chosen after observing the results.
# Three independent initial fits; same motif split across chains.
# The recursive pool never contains holdout motifs. Every successor starts fresh.
# Sampled labels are independent output-note draws from a conditional classifier,
# not free-running autoregressive text and not a test of GPT-2.
CHAINS=(4301,4302,4303)
MODES=("greedy","sampled","anchored_sampled","oracle")
GENERATIONS=3
EPOCHS=120
ANCHORS=54*3
SPLIT=1802

def fit(x,y,seed,epochs=EPOCHS):
    p=initialize(seed)
    m={k:np.zeros_like(a) for k,a in p.items()}
    v={k:np.zeros_like(a) for k,a in p.items()}
    rng=np.random.default_rng(seed+1);step=0
    for _ in range(epochs):
        for idx in np.array_split(rng.permutation(len(x)),8):
            _,g=loss_grad(p,x[idx],y[idx]);step+=1
            for k in p:
                m[k]=.9*m[k]+.1*g[k];v[k]=.999*v[k]+.001*g[k]**2
                p[k]-=.007*(m[k]/(1-.9**step))/(np.sqrt(v[k]/(1-.999**step))+1e-8)
    return p

def predict(p,x):return prob(forward(p,x)[0])
def stats(a,y):
    same=a==y
    return {"examples":len(a),"exact":int(same.all(1).sum()),"notes":int(same.sum()),
        "distinct_outputs_by_rule":[len(set(map(tuple,a[i::3]))) for i in range(3)],
        "by_rule":[int(same[i::3].all(1).sum()) for i in range(3)]}
def draw(q,rng):
    u=rng.random(q.shape[:-1])
    result=(u[...,None]>q.cumsum(-1)).sum(-1)
    return np.minimum(result,N-1)
def test_draw():
    r=np.random.default_rng(1);q=np.eye(6)[np.arange(6).reshape(2,3)]
    assert np.array_equal(draw(q,r),np.arange(6).reshape(2,3))
    q=np.full((4000,3,6),1/6)
    a=draw(q,r)
    assert a.min()==0 and a.max()==5
    assert np.max(np.abs(np.bincount(a.ravel(),minlength=6)/a.size-1/6))<.015

def run():
    (x,y),(h,t),tr,held=dataset(SPLIT)
    assert len(set(tr)&set(held))==0 and len(set(tr))==162 and len(set(held))==54
    # Verify target labels independently by array operations.
    for obs,target in zip((x,h),(y,t)):
        motifs=obs[:,1:4]
        expected=np.where((obs[:,0]==6)[:,None],motifs,np.where((obs[:,0]==7)[:,None],motifs[:,::-1],5-motifs))
        assert np.array_equal(expected,target)
    test_draw()
    results=[]
    for chain in CHAINS:
        model=fit(x[:ANCHORS],y[:ANCHORS],chain)
        assert sum(a.size for a in model.values())==3222
        first={"anchor_train":stats(predict(model,x[:ANCHORS]).argmax(-1),y[:ANCHORS]),
               "pool":stats(predict(model,x).argmax(-1),y),
               "held":stats(predict(model,h).argmax(-1),t)}
        print("base",chain,first["held"]["exact"],flush=True)
        arms={}
        for mode in MODES:
            parent=model
            records=[]
            for gen in range(1,GENERATIONS+1):
                # Matched fit seeds and matched sampled random draws across arms.
                seed=chain+1000*gen
                q=predict(parent,x)
                if mode=="oracle":labels=y.copy()
                elif mode=="greedy":labels=q.argmax(-1)
                else:
                    labels=draw(q,np.random.default_rng(seed+31415))
                    if mode=="anchored_sampled":labels[:ANCHORS]=y[:ANCHORS]
                if mode=="anchored_sampled":assert np.array_equal(labels[:ANCHORS],y[:ANCHORS])
                student=fit(x,labels,seed)
                p=predict(student,x).argmax(-1);v=predict(student,h).argmax(-1)
                teacher_held=predict(parent,h).argmax(-1)
                rec={"generation":gen,"seed":seed,"label_quality":stats(labels,y),
                     "label_fit":stats(p,labels),"pool":stats(p,y),"held":stats(v,t),
                     "held_repaired":int(((teacher_held!=t).any(1)&(v==t).all(1)).sum()),
                     "held_broken":int(((teacher_held==t).all(1)&(v!=t).any(1)).sum())}
                assert rec["held"]["exact"]==int((teacher_held==t).all(1).sum())+rec["held_repaired"]-rec["held_broken"]
                records.append(rec);parent=student
                print(chain,mode,gen,"label",rec["label_quality"]["exact"],"held",rec["held"]["exact"],flush=True)
            arms[mode]=records
        results.append({"chain":chain,"initial":first,"arms":arms})
    summary={mode:[{"generation":g+1,"label_exact":sum(r["arms"][mode][g]["label_quality"]["exact"] for r in results),
                   "held_exact":sum(r["arms"][mode][g]["held"]["exact"] for r in results),
                   "held_notes":sum(r["arms"][mode][g]["held"]["notes"] for r in results),
                   "held_distinct_outputs_by_rule": [r["arms"][mode][g]["held"]["distinct_outputs_by_rule"] for r in results]}
                   for g in range(GENERATIONS)] for mode in MODES}
    return {"scope":"Conditional three-note classifier on finite synthetic motif space, fixed split, repeated holdout evaluations (not independent unique samples). Every recursive generation trains 486 labeled responses, reinitializing same 3222-weight architecture. All modes use matched initialization seeds. The initial teacher sees 162 responses (54 motifs). Oracle retrains from actual labels. Anchored-sampled keeps 162 actual labels and samples the other 324; sampled uses sampled labels throughout. Sampling independent notes, not autoregressive text. No claim about general model collapse.",
            "split_seed":SPLIT,"chains":list(CHAINS),"epochs":EPOCHS,"generations":GENERATIONS,"pool_per_chain":len(x),"holdout_per_chain":len(h),
            "base_held_exact":sum(r["initial"]["held"]["exact"] for r in results),
            "results":results,"summary":summary}
if __name__=="__main__":
    import argparse
    ap=argparse.ArgumentParser();ap.add_argument("--json",type=Path,required=True);args=ap.parse_args()
    report=run();args.json.write_text(json.dumps(report,indent=2)+"\n")
    print(json.dumps({k:v for k,v in report.items() if k!="results"},indent=2))
