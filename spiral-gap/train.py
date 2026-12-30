"""Original from-scratch MLP experiment; no data/weights from the visited workbench."""
import numpy as np
import json, math
from pathlib import Path
SEEDS=[11,23,37,41,59,73,89,101]
EPOCHS=700
GAP=(.375,.625)
N=200
def spiral(t):
    t=np.asarray(t,dtype=np.float64)
    theta=2*np.pi*1.5*t
    r=.12+.82*t
    arm=np.column_stack([r*np.cos(theta),r*np.sin(theta)])
    return np.vstack([arm,-arm]),np.repeat([0.,1.],len(t))[:,None]
def training(split):
    t=(np.arange(N)+.5)/N
    if split=='gap':
        t=t*.75
        t=np.where(t<.375,t,t+.25)
    return spiral(t)
def test():
    t=(np.arange(400)+.5)/400
    x,y=spiral(t)
    mask=np.tile((t>=GAP[0])&(t<GAP[1]),2)
    return x,y,mask
def init(seed):
    rng=np.random.default_rng(seed)
    sizes=[2,20,20,1]
    p=[]
    for i,o in zip(sizes,sizes[1:]):
        p.extend([rng.normal(0,math.sqrt(2/(i+o)),(i,o)),np.zeros(o)])
    return p
def forward(p,x):
    a=np.tanh(x@p[0]+p[1])
    b=np.tanh(a@p[2]+p[3])
    z=b@p[4]+p[5]
    return a,b,z
def accuracy(p,x,y):
    return int(((forward(p,x)[2]>=0)==y).sum())
def loss(p,x,y):
    z=forward(p,x)[2]
    return float(np.mean(np.logaddexp(0,z)-y*z))
def grads(p,x,y):
    a,b,z=forward(p,x)
    dz=(1/(1+np.exp(-np.clip(z,-60,60)))-y)/len(x)
    db=(dz@p[4].T)*(1-b*b)
    da=(db@p[2].T)*(1-a*a)
    return [x.T@da,da.sum(axis=0),a.T@db,db.sum(axis=0),b.T@dz,dz.sum(axis=0)]
def fit(split,seed):
    x,y=training(split);p=init(seed);mom=[np.zeros_like(a) for a in p];var=[np.zeros_like(a) for a in p]
    for e in range(1,EPOCHS+1):
        for i,g in enumerate(grads(p,x,y)):
            mom[i]=.9*mom[i]+.1*g;var[i]=.999*var[i]+.001*g*g
            p[i]-=.03*(mom[i]/(1-.9**e))/(np.sqrt(var[i]/(1-.999**e))+1e-8)
    return p
def main():
    x,y,gap=test();nx=x+np.random.default_rng(20261228).normal(0,.06,x.shape)
    r={'seeds':SEEDS,'epochs':EPOCHS,'params':501,'trainCount':400,'testCount':800,'gapCount':int(gap.sum()),'outsideCount':int((~gap).sum()),'noiseSigma':.06,'runs':[]}
    for seed in SEEDS:
        for split in ['interleaved','gap']:
            p=fit(split,seed);tx,ty=training(split)
            row={'seed':seed,'split':split,'train':accuracy(p,tx,ty),'test':accuracy(p,x,y),'gap':accuracy(p,x[gap],y[gap]),'outside':accuracy(p,x[~gap],y[~gap]),'noisy':accuracy(p,nx,y),'noisyGap':accuracy(p,nx[gap],y[gap]),'loss':round(loss(p,tx,ty),10),'weights':[a.tolist() for a in p]}
            r['runs'].append(row);print({k:v for k,v in row.items() if k!='weights'},flush=True)
    r['testPoints']=[[float(a),float(b),int(c),bool(d)] for (a,b),c,d in zip(x,y.ravel(),gap)]
    r['noisyPoints']=[[float(a),float(b)] for a,b in nx]
    r['trainPoints']={s:[[float(a),float(b),int(c)] for (a,b),c in zip(*[training(s)[0],training(s)[1].ravel()])] for s in ['interleaved','gap']}
    Path('results.json').write_text(json.dumps(r,separators=(',',':'),allow_nan=False)+'\n')
if __name__=='__main__':main()
