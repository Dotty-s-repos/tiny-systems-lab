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
def train(seed=1204,epochs=180,split_seed=1802):
    (x,y),(v,w),mt,mv=dataset(split_seed)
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

# Fixed before observing ensemble predictions: same seeds/split as Tadpole Echo.
# All three models are trained on the same training partition; no held-set tuning.
SEEDS=(1204,1205,1206)
CUTS=(0.5,0.8,0.9,0.95,0.99)
def evaluate_ensemble(split_seed):
    (_, _),(x,y),tr,held=dataset(split_seed)
    assert len(set(tr)&set(held))==0 and len(set(tr+held))==216
    qs=[]
    for seed in SEEDS:
        _,weight=train(seed,split_seed=split_seed)
        q=prob(forward({k:np.asarray(a) for k,a in weight.items()},x)[0])
        assert np.allclose(q.sum(-1),1)
        qs.append(q)
    qs=np.stack(qs)
    picks=qs.argmax(-1)
    mean=qs.mean(0)
    meanpick=mean.argmax(-1)
    counts=np.eye(N,dtype=np.int8)[picks].sum(0)
    # When three different classes get one vote each, choose strongest mean probability
    # among the tied classes; then lowest index on exact tie, as numpy argmax.
    voted=np.where(counts==counts.max(-1,keepdims=True),mean,-1).argmax(-1)
    for i in range(len(x)):
        for j in range(3):
            votes=[int(picks[k,i,j]) for k in range(3)]
            top=max(votes.count(a) for a in set(votes))
            ties=[a for a in set(votes) if votes.count(a)==top]
            expected=min(ties,key=lambda a:(-float(mean[i,j,a]),a))
            assert int(voted[i,j])==expected
    assert np.array_equal(y,np.array([rule(row[0]-6,tuple(row[1:4])) for row in x]))
    def stat(pred,mask=None):
        if mask is None:mask=np.ones(len(x),dtype=bool)
        match=(pred[mask]==y[mask])
        return {"accepted":int(mask.sum()),"exact":int(match.all(1).sum()),"notes":int(match.sum())}
    agree=(picks==picks[:1]).all((0,2))
    wrong=(picks!=y).any(-1)
    def selective(q,p):
        conf=q.max(-1).min(-1)
        return {str(c):stat(p,conf>=c) for c in CUTS}
    errors=[]
    for i,row in enumerate(x):
        if wrong[:,i].any() or not (meanpick[i]==y[i]).all():
            errors.append({"mode":RULES[row[0]-6],"motif":row[1:4].tolist(),"target":y[i].tolist(),
              "predictions":picks[:,i,:].tolist(),"confidence_min":[round(float(qs[k,i].max(-1).min()),8) for k in range(3)],
              "mean_prediction":meanpick[i].tolist(),"mean_min":round(float(mean[i].max(-1).min()),8),
              "vote_prediction":voted[i].tolist()})
    report={"scope":"216 possible three-note motifs; 54 held motifs × 3 rules, fixed training partition; descriptive, not tuned",
      "seeds":list(SEEDS),"parameters_per_model":3222,"ensemble_parameters":3*3222,"evaluated_examples":len(x),
      "individual":[{"seed":seed,**stat(picks[k]),"selective":selective(qs[k],picks[k])} for k,seed in enumerate(SEEDS)],
      "mean_probability":stat(meanpick),"majority_vote":stat(voted),
      "unanimous":stat(meanpick,agree),"disagreement":stat(meanpick,~agree),
      "min_note_confidence_cutoffs_mean":selective(mean,meanpick),
      "wrong_model_count_histogram":np.bincount(wrong.sum(0),minlength=4).tolist(),
      "three_way_note_vote_ties":int((counts.max(-1)==1).sum()),
      "error_cases":errors}
    assert sum(report["wrong_model_count_histogram"])==len(x)
    assert report["unanimous"]["accepted"]+report["disagreement"]["accepted"]==len(x)
    return report


# Five consecutive alternate split seeds; declared before running them.
# Same init seeds, same architecture, optimizer, epoch count, same size split.
# The original split is not pooled with these follow-up runs.
SPLIT_SEEDS=(1803,1804,1805,1806,1807)
def run_splits():
    reports=[]
    for seed in SPLIT_SEEDS:
        r=evaluate_ensemble(seed);r["split_seed"]=seed;reports.append(r)
    def tally(report,key):
        return sum(r[key]["exact"] for r in report)
    singles=[sum(r["individual"][i]["exact"] for r in reports) for i in range(3)]
    majority=tally(reports,"majority_vote")
    mean=tally(reports,"mean_probability")
    worst=[min(x["exact"] for x in r["individual"]) for r in reports]
    best=[max(x["exact"] for x in r["individual"]) for r in reports]
    report={
       "claim":"Exploratory five fixed alternate disjoint-motif split seeds; each split internally disjoint, but motifs can overlap across splits. Counts are evaluations, not independent unique samples. Original split not pooled.",
       "splits":list(SPLIT_SEEDS),"train_seeds":list(SEEDS),
       "evaluations_per_model":162*len(reports),"individual_exact_by_init":singles,
       "majority_exact":majority,"mean_exact":mean,
       "unanimous_accepted":sum(r["unanimous"]["accepted"] for r in reports),
       "unanimous_exact":tally(reports,"unanimous"),
       "best_single_per_split_oracle_not_deployable":sum(best),
       "worst_single_per_split":sum(worst),
       "wrong_model_count_histogram":np.sum([r["wrong_model_count_histogram"] for r in reports],axis=0).tolist(),
       "per_split":[{"seed":r["split_seed"],"individual":[x["exact"] for x in r["individual"]],
          "vote":r["majority_vote"]["exact"],"mean":r["mean_probability"]["exact"],
          "unanimous":r["unanimous"],"histogram":r["wrong_model_count_histogram"],
          "errors":r["error_cases"]} for r in reports]}
    assert sum(report["wrong_model_count_histogram"])==report["evaluations_per_model"]
    return report
if __name__=="__main__":
    import argparse
    parser=argparse.ArgumentParser(description="Tadpole Echo alternate split ensemble audit")
    parser.add_argument("--json",type=Path)
    args=parser.parse_args();r=run_splits()
    if args.json:args.json.write_text(json.dumps(r,indent=2)+"\n")
    print(json.dumps({**r,"per_split":[{k:v for k,v in s.items() if k!="errors"} for s in r["per_split"]]},indent=2))
