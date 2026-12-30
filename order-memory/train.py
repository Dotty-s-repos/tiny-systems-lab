"""A tiny supervised next-token task with grouped held-out pairs."""
import json, numpy as np
from pathlib import Path

WORDS = ["frog", "moth", "snail", "heron", "beetle", "newt", "crab", "finch"]
N = len(WORDS)
SEEDS = [13, 29, 71]
EPOCHS = 400
H = 32
# Adjacent unordered pairs are entirely absent from training. Both orderings,
# both query markers included in each split, no identical-symbol examples.
rows = [(a,b,q) for a in range(N) for b in range(N) if a!=b for q in range(2)]
train = [r for r in rows if (r[0]-r[1])%N not in (1,N-1)]
test = [r for r in rows if (r[0]-r[1])%N in (1,N-1)]
assert len(train)==80 and len(test)==32
assert not ({tuple(sorted(r[:2])) for r in train}&{tuple(sorted(r[:2])) for r in test})
def encode(rows,mode):
    x=np.zeros((len(rows),2*N+2))
    for i,(a,b,q) in enumerate(rows):
        if mode=="ordered":
            x[i,a]=x[i,N+b]=1.
        else:
            x[i,a]+=0.5; x[i,b]+=0.5
            x[i,N+a]+=0.5; x[i,N+b]+=0.5
        x[i,2*N+q]=1.
    return x
def truth(rows): return np.array([r[r[2]] for r in rows])
def forward(x,w):
    z=x@w[0]+w[1]
    h=np.maximum(z,0)
    l=h@w[2]+w[3]; l-=l.max(axis=1,keepdims=True)
    p=np.exp(l); p/=p.sum(axis=1,keepdims=True)
    return z,h,p
def scores(p,y):
    c=np.argmax(p,axis=1)==y
    return {"correct":int(c.sum()),"total":len(y),"loss":float(-np.log(p[np.arange(len(y)),y]).mean()),"first":int(c[::2].sum()),"second":int(c[1::2].sum())}
def ngram(n):
    counts={}
    for a,b,q in train:
        k=(q,) if n==1 else (b,q)
        counts.setdefault(k,np.zeros(N))[a if q==0 else b]+=1
    def predict(rs):
        out=[]
        for a,b,q in rs:
            c=counts[(q,) if n==1 else (b,q)]+1
            out.append((c/c.sum()).tolist())
        return out
    return {"train":predict(train),"test":predict(test)}
result={"words":WORDS,"train":train,"test":test,"epochs":EPOCHS,"models":[],"baselines":[]}
for n in [1,2]:
    p=ngram(n)
    result["baselines"].append({"name":"Query only" if n==1 else "Last word + query","n":n,**{k:scores(np.array(v),truth(train if k=="train" else test)) for k,v in p.items()}})
for mode in ["ordered","pooled"]:
    x,xt=encode(train,mode),encode(test,mode)
    y,yt=truth(train),truth(test)
    one=np.eye(N)[y]
    for seed in SEEDS:
        rng=np.random.default_rng(seed)
        w=[rng.normal(0,(2/x.shape[1])**.5,(x.shape[1],H)),np.zeros(H),rng.normal(0,(2/H)**.5,(H,N)),np.zeros(N)]
        m=[np.zeros_like(v) for v in w]; v=[np.zeros_like(q) for q in w]
        curve=[]
        for step in range(1,EPOCHS+1):
            z,h,p=forward(x,w)
            dl=(p-one)/len(y)
            dh=(dl@w[2].T)*(z>0)
            grads=[x.T@dh,dh.sum(0),h.T@dl,dl.sum(0)]
            for j,g in enumerate(grads):
                m[j]=.9*m[j]+.1*g
                v[j]=.999*v[j]+.001*g*g
                w[j]-=.015*(m[j]/(1-.9**step))/(np.sqrt(v[j]/(1-.999**step))+1e-8)
            if step in (1,10,25,50,100,200,400):
                curve.append([step,scores(forward(x,w)[2],y),scores(forward(xt,w)[2],yt)])
        result["models"].append({"mode":mode,"seed":seed,"parameters":sum(q.size for q in w),"weights":[q.tolist() for q in w],"curve":curve,"train":scores(forward(x,w)[2],y),"test":scores(forward(xt,w)[2],yt),"testProb":forward(xt,w)[2].tolist(),"trainProb":forward(x,w)[2].tolist()})
Path("experiment.json").write_text(json.dumps(result,separators=(",",":"))+"\n")
for a in result["baselines"]+result["models"]:
    print(a.get("name",str((a.get("mode"),a.get("seed")))),a["train"],a["test"])
