"""Tiny original two-color shape experiment. Entire corpus is synthetic."""
from pathlib import Path
import json,hashlib
import numpy as np
D=Path(__file__).resolve().parent
N=12; HIDDEN=16
# 0 horizontal, 1 vertical; for fixed geometry both have exactly the same pixel count.
# Geometry split independent of class and color; held-out locations/length combinations.
def corpus():
 train=[];test=[]
 for y in range(3,9):
  for x in range(3,9):
   for length in (4,5,6):
    for thickness in (1,2):
     g=(x,y,length,thickness)
     # Hold out one quarter of geometry tuples, with both target labels and colors absent.
     ((test if (x+2*y+length+2*thickness)%4==0 else train)).append(g)
 return train,test
def mask(g,label):
 x,y,length,thick=g
 w,h=(length,thick) if label==0 else (thick,length)
 a=np.zeros((N,N),dtype=np.float32)
 a[y-h//2:y-h//2+h,x-w//2:x-w//2+w]=1
 assert a.sum()==length*thick
 return a
def image(g,label,color):
 a=mask(g,label);z=np.zeros((N,N,2),dtype=np.float32);z[:,:,color]=a
 return z.reshape(-1)
def dataset(gs,mode):
 rows=[];ys=[]
 for g in gs:
  for label in (0,1):
   if mode=="balanced": colors=(0,1)
   elif mode=="matched": colors=(label,label)
   elif mode=="flipped":colors=(1-label,)
   elif mode=="single-match":colors=(label,)
   else:raise ValueError(mode)
   for c in colors:rows.append(image(g,label,c));ys.append(label)
 return np.array(rows),np.array(ys)
def softmax(a):
 s=a-a.max(axis=1,keepdims=True);e=np.exp(s);return e/e.sum(axis=1,keepdims=True)
def train(x,y,seed):
 rng=np.random.default_rng(seed);w1=rng.normal(0,np.sqrt(2/x.shape[1]),(x.shape[1],HIDDEN));b1=np.zeros(HIDDEN)
 w2=rng.normal(0,np.sqrt(2/HIDDEN),(HIDDEN,2));b2=np.zeros(2)
 params=[w1,b1,w2,b2];m=[np.zeros_like(p) for p in params];v=[np.zeros_like(p) for p in params]
 # Full-batch reproducible Adam; exactly same update budget in the two conditions.
 for step in range(1,301):
  pre=x@w1+b1;h=np.maximum(pre,0);pr=softmax(h@w2+b2)
  pr[np.arange(len(y)),y]-=1;pr/=len(y)
  dh=(pr@w2.T)*(pre>0)
  grads=[x.T@dh,dh.sum(axis=0),h.T@pr,pr.sum(axis=0)]
  for p,mi,vi,g in zip(params,m,v,grads):
   mi*=.9;mi+=.1*g;vi*=.999;vi+=.001*g*g
   p-=.015*(mi/(1-.9**step))/(np.sqrt(vi/(1-.999**step))+1e-8)
 return params
def probs(params,x):
 w1,b1,w2,b2=params
 return softmax(np.maximum(x@w1+b1,0)@w2+b2)
def metric(params,x,y):
 pr=probs(params,x);a=pr.argmax(axis=1);return {"correct":int((a==y).sum()),"n":len(y),"accuracy":float((a==y).mean()),"meanConfidence":float(pr.max(axis=1).mean())}
def run():
 tr,te=corpus();assert not set(tr)&set(te)
 # Exact masks cannot leak across partitions for same class: each distinct geometry maps uniquely.
 for label in (0,1):
  train_shapes={mask(g,label).tobytes() for g in tr}
  test_shapes={mask(g,label).tobytes() for g in te}
  assert len(train_shapes)==len(tr) and len(test_shapes)==len(te) and not train_shapes&test_shapes
 fit={m:dataset(tr,m) for m in ("matched","balanced")};assert len(fit["matched"][1])==len(fit["balanced"][1])
 tests={m:dataset(te,m) for m in ("single-match","flipped","balanced")}
 summary=[];weights={}
 for seed in range(5):
  row={"seed":seed,"conditions":{}}
  for condition,(x,y) in fit.items():
   p=train(x,y,seed)
   scores={name:metric(p,xx,yy) for name,(xx,yy) in tests.items()}
   scores["training"]=metric(p,x,y)
   # For identical held-out shape, change only color and measure prediction switches.
   for label in (0,1):
    x0=np.array([image(g,label,0) for g in te]);x1=np.array([image(g,label,1) for g in te])
    a=probs(p,x0).argmax(1);b=probs(p,x1).argmax(1)
    scores["colorSwitchLabel"+str(label)]={"changed":int((a!=b).sum()),"n":len(te)}
   row["conditions"][condition]=scores
   if seed==0:weights[condition]=[v.tolist() for v in p]
  summary.append(row);print(seed,{k:{n:s["correct"] for n,s in v.items() if "correct" in s} for k,v in row["conditions"].items()},flush=True)
 # All arrays are simple portable data; no pickles.
 (D/"weights.json").write_text(json.dumps(weights,separators=(",",":"))+"\n")
 agg={}
 for c in fit:
  agg[c]={}
  for m in ("single-match","flipped","balanced","training"):
   scores=[s["conditions"][c][m] for s in summary]
   agg[c][m]={"correct":sum(s["correct"] for s in scores),"n":sum(s["n"] for s in scores),"meanConfidence":sum(s["meanConfidence"] for s in scores)/len(scores)}
  for i in (0,1):
   key="colorSwitchLabel"+str(i);scores=[s["conditions"][c][key] for s in summary]
   agg[c][key]={"changed":sum(s["changed"] for s in scores),"n":sum(s["n"] for s in scores)}
 report={"description":"Synthetic color vs bar orientation; label 0 horizontal, 1 vertical. Two color channels. Exact geometry holdout.","parameters":288*16+16+16*2+2,"updates":300,"trainGeometry":tr,"testGeometry":te,"trainImagesPerCondition":len(fit["matched"][1]),"testImagesPerCondition":{k:len(y) for k,(x,y) in tests.items()},"aggregate":agg,"seeds":summary}
 (D/"report.json").write_text(json.dumps(report,indent=2)+"\n")
 print(json.dumps(agg,indent=2))
if __name__=="__main__":run()
