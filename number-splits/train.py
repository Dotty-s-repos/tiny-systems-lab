"""Controlled synthetic digit-addition experiment. NumPy, no external data."""
import numpy as np, json
from pathlib import Path
from collections import Counter
D=Path(__file__).resolve().parent
SEEDS=[13,29,71]
# Same model, same training, five consecutive previously untested split seeds.
# Seed 826 is the original run, reproduced for a direct check.
SPLIT_SEEDS=list(range(826,832))
groups=[(i,j) for i in range(10) for j in range(i,10)]
allpairs=[(i,j) for i in range(10) for j in range(10)]
y=np.array([i+j for i,j in allpairs])
def make_split(split_seed):
    rng=np.random.default_rng(split_seed)
    counts=Counter(i+j for i,j in groups)
    hold=[]
    for k in rng.permutation(len(groups)):
        a,b=groups[k]
        if counts[a+b]>1 and a!=b:
            hold.append((a,b));counts[a+b]-=1
        if len(hold)==16:break
    hold=set(hold); assert len(hold)==16
    train_idx=np.array([k for k,(i,j) in enumerate(allpairs) if (min(i,j),max(i,j)) not in hold])
    test_idx=np.array([k for k,(i,j) in enumerate(allpairs) if (min(i,j),max(i,j)) in hold])
    assert len(train_idx)==68 and len(test_idx)==32
    assert len(set(y[train_idx]))==19
    assert set(i for k in train_idx for i in allpairs[k])==set(range(10))
    return hold,train_idx,test_idx
def encode(mode):
    out=np.zeros((100,20))
    for k,(a,b) in enumerate(allpairs):
        if mode=='onehot':out[k,a]=out[k,10+b]=1
        else:out[k,:a]=1;out[k,10:10+b]=1
    return out
def probs(logits):
    e=np.exp(logits-logits.max(axis=1,keepdims=True))
    return e/e.sum(axis=1,keepdims=True)
def train(mode,objective,seed,train_idx,test_idx):
    x=encode(mode);xt=x[train_idx];yt=y[train_idx];n=len(xt)
    r=np.random.default_rng(seed)
    w=[r.normal(0,np.sqrt(2/20),(20,32)),np.zeros(32),r.normal(0,np.sqrt(2/32),(32,19)),np.zeros(19)]
    m=[np.zeros_like(a) for a in w];v=[np.zeros_like(a) for a in w]
    history=[]
    ord_targets=(yt[:,None]>=np.arange(1,20)[None,:]).astype(float)
    def predict(x):
        logits=np.tanh(x@w[0]+w[1])@w[2]+w[3]
        return logits.argmax(axis=1) if objective=="categorical" else (logits>=0).sum(axis=1)
    for t in range(1,501):
        a=np.tanh(xt@w[0]+w[1]);logits=a@w[2]+w[3]
        if objective=="categorical":
            p=probs(logits);d=p.copy();d[np.arange(n),yt]-=1;d/=n
        else:d=(1/(1+np.exp(-np.clip(logits,-100,100)))-ord_targets)/(n*19)
        h=(d@w[2].T)*(1-a*a)
        g=[xt.T@h,h.sum(axis=0),a.T@d,d.sum(axis=0)]
        for i in range(4):
            m[i]=.9*m[i]+.1*g[i];v[i]=.999*v[i]+.001*g[i]*g[i]
            w[i]-=.02*(m[i]/(1-.9**t))/(np.sqrt(v[i]/(1-.999**t))+1e-8)
        if t in (1,10,25,50,100,200,300,400,500):
            pred=predict(x)
            history.append([t,int((pred[train_idx]==y[train_idx]).sum())])
    pred=predict(x)
    correct=pred==y
    carried=(y>=10)
    def stat(idx):return {'correct':int(correct[idx].sum()),'carry_correct':int(((pred[idx]>=10)==carried[idx]).sum()),'n':len(idx)}
    return dict(mode=mode,objective=objective,seed=seed,parameters=sum(a.size for a in w),weights=[a.tolist() for a in w],prediction=pred.tolist(),history=history,train=stat(train_idx),heldout=stat(test_idx),heldoutCarry=stat(test_idx[carried[test_idx]]),heldoutNoCarry=stat(test_idx[~carried[test_idx]]))
splits=[]; weights={}
for split_seed in SPLIT_SEEDS:
    hold,train_idx,test_idx=make_split(split_seed)
    runs=[train(mode,obj,s,train_idx,test_idx) for mode in ['onehot','thermometer'] for obj in ['categorical','ordinal'] for s in SEEDS]
    for i,r in enumerate(runs):
        weight=r.pop('weights')
        for j,a in enumerate(weight): weights[f's{split_seed}_r{i}_w{j}']=np.array(a)
    splits.append(dict(seed=split_seed,heldoutPairs=sorted(hold),trainIndices=train_idx.tolist(),testIndices=test_idx.tolist(),runs=runs))
    print(split_seed, [sum(r['heldout']['correct'] for r in runs[i:i+3]) for i in (0,3,6,9)])
data=dict(steps=500,training=68,holdout=32,orderedPairs=allpairs,splitSeeds=SPLIT_SEEDS,splits=splits)
(D/'results.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
np.savez_compressed(D/'weights.npz',**weights)
