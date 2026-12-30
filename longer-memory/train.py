"""Boundary copy: a controlled length-extrapolation experiment."""
import itertools as it, numpy as np, json
from pathlib import Path
WORDS=["frog","moth","snail","heron","beetle","newt","crab","finch"]
N=8; MAX=6; H=32; SEEDS=[13,29,71]; STEPS=240
def canon(s):
    def norm(u):return tuple((x-u[0])%N for x in u)
    return min(norm(s),norm(s[::-1]))
def orbit(s):
    return sorted({tuple((x+k)%N for x in u) for u in (s,s[::-1]) for k in range(N)})
rng=np.random.default_rng(177)
groups={}
for l in range(2,7):
    keys=sorted({canon((0,*v)) for v in it.product(range(N),repeat=l-1)})
    rng.shuffle(keys)
    # Limit group count to keep this desk small; whole shift/reversal orbits stay together.
    if l<=4:
        count=min(32,len(keys)-1); groups[l]={"train":keys[:count],"held":keys[count:count+min(8,len(keys)-count)]}
    else:groups[l]={"long":keys[:24]}
def samples(kind):
    return [(list(s),q) for l,g in groups.items() for k in g.get(kind,[]) for s in orbit(k) for q in range(2)]
rows={k:samples(k) for k in ("train","held","long")}
for l in range(2,7):
    print("split",l,[(k,len([1 for s,q in v if len(s)==l])) for k,v in rows.items()])
def enc(rs,mode):
    x=np.zeros((len(rs),MAX*N+2))
    for i,(s,q) in enumerate(rs):
        ordered=s[::-1] if mode=="boundary" and q==1 else s
        for j,v in enumerate(ordered):x[i,j*N+v]=1
        x[i,MAX*N+q]=1
    return x
def truth(rs):return np.array([s[-1] if q else s[0] for s,q in rs])
Y={k:truth(v) for k,v in rows.items()}
def forward(x,w):
    z=x@w[0]+w[1]; h=np.maximum(z,0); l=h@w[2]+w[3];l-=l.max(1,keepdims=True)
    p=np.exp(l);p/=p.sum(1,keepdims=True);return z,h,p
def metric(p,rs,y):
    correct=p.argmax(1)==y
    losses=-np.log(p[np.arange(len(y)),y])
    ans={"total":len(y),"correct":int(correct.sum()),"loss":float(losses.mean()),"lengths":{}}
    for l in sorted({len(s) for s,q in rs}):
        ans["lengths"][str(l)]=[]
        for q in range(2):
            mask=np.array([len(s)==l and t==q for s,t in rs])
            ans["lengths"][str(l)].append([int(correct[mask].sum()),int(mask.sum()),float(losses[mask].mean())])
    return ans
out={"words":WORDS,"max":MAX,"splitSeed":177,"seeds":SEEDS,"steps":STEPS,"groups":groups,"rows":rows,"models":[]}
for mode in ("absolute","boundary"):
    X={k:enc(v,mode) for k,v in rows.items()};x=X["train"];y=Y["train"];one=np.eye(N)[y]
    for seed in SEEDS:
        r=np.random.default_rng(seed);w=[r.normal(0,(2/x.shape[1])**.5,(x.shape[1],H)),np.zeros(H),r.normal(0,(2/H)**.5,(H,N)),np.zeros(N)]
        # The untrained position slots are not allowed to inject random activations.
        w[0][4*N:6*N]=0
        ms=[np.zeros_like(v) for v in w];vs=[np.zeros_like(v) for v in w]
        for t in range(1,STEPS+1):
            z,h,p=forward(x,w);dl=(p-one)/len(y);dh=(dl@w[2].T)*(z>0)
            grads=[x.T@dh,dh.sum(0),h.T@dl,dl.sum(0)]
            for j,g in enumerate(grads):
                ms[j]=.9*ms[j]+.1*g;vs[j]=.999*vs[j]+.001*g*g
                w[j]-=.01*(ms[j]/(1-.9**t))/(np.sqrt(vs[j]/(1-.999**t))+1e-8)
        assert np.all(w[0][4*N:6*N]==0)
        scores={k:metric(forward(X[k],w)[2],rs,Y[k]) for k,rs in rows.items()}
        out["models"].append({"mode":mode,"seed":seed,"parameters":sum(v.size for v in w),"weights":[v.tolist() for v in w],"scores":scores})
        print(mode,seed,{k:(v["correct"],v["total"],{l:[z[:2] for z in v] for l,v in v["lengths"].items()}) for k,v in scores.items()})
Path("experiment.json").write_text(json.dumps(out,separators=(",",":"))+"\n")
