"""Synthetic two-head classification study. No external model or corpus."""
import numpy as np,json,hashlib,itertools
from pathlib import Path
D=Path(__file__).parent
SEEDS=[11,23,37,41,53,67,73,89]
H=12;DIMS=(9,H,2,6);EPOCHS=400;LR=.02
def data(mode,reps,seed):
 rng=np.random.default_rng(seed);x=[];y=[];style=[];agree=[];spec=[]
 for a,b,s in itertools.product((-1,1),(-1,1),range(6)):
  task=int(a!=b)
  for clip in ([2*task-1] if mode=='biased' else [-1,1]):
   for _ in range(reps):
    row=np.r_[a,b,clip,2*np.eye(6)[s]-1]+rng.uniform(-.10,.10,9)
    x.append(row);y.append(task);style.append(s);agree.append(clip==2*task-1);spec.append([a,b,clip,s])
 return np.array(x),np.array(y),np.array(style),np.array(agree),np.array(spec)
def init(seed):
 r=np.random.default_rng(seed)
 return [r.normal(0,1/3,(9,H)),np.zeros(H),r.normal(0,1/np.sqrt(H),(H,2)),np.zeros(2),r.normal(0,1/np.sqrt(H),(H,6)),np.zeros(6)]
def softmax(z):
 e=np.exp(z-z.max(axis=1,keepdims=True));return e/e.sum(axis=1,keepdims=True)
def forward(w,x):
 h=np.tanh(x@w[0]+w[1]);return h,softmax(h@w[2]+w[3]),softmax(h@w[4]+w[5])
def loss_grad(w,x,y,s):
 h,py,ps=forward(w,x);n=len(x)
 ly=-np.log(py[np.arange(n),y]).mean();ls=-np.log(ps[np.arange(n),s]).mean()
 dy=(py-np.eye(2)[y])/n;ds=(ps-np.eye(6)[s])/n
 dh=(dy@w[2].T+ds@w[4].T)*(1-h*h)
 return [float(ly),float(ls)],[x.T@dh,dh.sum(0),h.T@dy,dy.sum(0),h.T@ds,ds.sum(0)]
def metrics(w,x,y,s,agree):
 _,py,ps=forward(w,x);correct=py.argmax(1)==y;sc=ps.argmax(1)==s;hc=ps.max(1)>=.95
 return dict(n=len(x),task=int(correct.sum()),style=int(sc.sum()),agreeN=int(agree.sum()),agreeTask=int((correct&agree).sum()),conflictN=int((~agree).sum()),conflictTask=int((correct&~agree).sum()),highStyle=int(hc.sum()),highStyleWrongTask=int((hc&~correct).sum()),highCorrectStyleWrongTask=int((hc&sc&~correct).sum()),meanStyleConfidence=float(ps.max(1).mean()),meanTaskConfidence=float(py.max(1).mean()))
def training(mode,seed,test):
 x,y,s,a,_=data(mode,16 if mode=='biased' else 8,1000+seed)
 # Test uses independently sampled jitter and contains all cue combinations, same for every run.
 assert len(x)==384 and len({tuple(i) for i in x})==384 and not {tuple(i) for i in x}&{tuple(i) for i in test[0]}
 w=init(seed);m=[np.zeros_like(v) for v in w];v=[np.zeros_like(v) for v in w];curve=[]
 for i in range(1,EPOCHS+1):
  losses,g=loss_grad(w,x,y,s)
  for k,p in enumerate(w):
   m[k]=.9*m[k]+.1*g[k];v[k]=.999*v[k]+.001*g[k]**2;p-=LR*m[k]/(1-.9**i)/(np.sqrt(v[k]/(1-.999**i))+1e-8)
  if i in (1,20,50,100,200,400):
   z,_=loss_grad(w,x,y,s);curve.append([i,*z])
 z=metrics(w,x,y,s,a);val=metrics(w,*test[:4]);return dict(mode=mode,seed=seed,train=z,test=val,curve=curve,weights=[p.tolist() for p in w])
def main():
 test=data('balanced',12,98761);runs=[]
 for seed in SEEDS:
  for mode in ('biased','balanced'):runs.append(training(mode,seed,test))
 # Central finite-difference gradient check at nonsaturated initial weights.
 w=init(543); x,y,s,_,_=data('balanced',1,1);loss,g=loss_grad(w,x,y,s);err=0;checks=0;epsilon=1e-5
 for p,grad in zip(w,g):
  for ix in np.ndindex(p.shape):
   v=p[ix];p[ix]=v+epsilon;a=sum(loss_grad(w,x,y,s)[0]);p[ix]=v-epsilon;b=sum(loss_grad(w,x,y,s)[0]);p[ix]=v;err=max(err,abs((a-b)/(2*epsilon)-grad[ix]));checks+=1
 assert err<1e-7
 dataOut=dict(seeds=SEEDS,epochs=EPOCHS,lr=LR,parameterCount=sum(p.size for p in w),shape=DIMS,trainingN=384,testN=len(test[0]),test=dict(x=test[0].tolist(),task=test[1].tolist(),style=test[2].tolist(),agree=test[3].tolist(),spec=test[4].tolist()),runs=runs,gradient={'checks':checks,'maxError':err})
 (D/'results.json').write_text(json.dumps(dataOut,separators=(',',':'))+'\n')
 for mode in ('biased','balanced'):
  z=[r for r in runs if r['mode']==mode];print(mode,[(r['seed'],r['test']['agreeTask'],r['test']['conflictTask'],r['test']['style'],r['test']['highCorrectStyleWrongTask']) for r in z])
  print({k:sum(r['test'][k] for r in z)/len(z) for k in z[0]['test']},'train',[(r['train']['task'],r['train']['style']) for r in z])
 print('finite differences',checks,err)
if __name__=='__main__':main()
