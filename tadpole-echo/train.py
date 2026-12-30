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
if __name__=="__main__":
    gradient_probe()
    result,model=train()
    Path("report.json").write_text(json.dumps(result,separators=(",",":"))+"\n")
    Path("weights.json").write_text(json.dumps(model,separators=(",",":"))+"\n")
    print(json.dumps({k:v for k,v in result.items() if k!="held"},indent=2))
