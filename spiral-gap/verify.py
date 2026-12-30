"""Gradient and dataset audit independent of training run's displayed metrics."""
import train as t
import numpy as np,json
from pathlib import Path
p=t.init(11);x,y=t.training('interleaved');x=x[::51];y=y[::51];g=t.grads(p,x,y)
err=0.;checked=0;eps=1e-5
for a,b in zip(p,g):
    for i in np.ndindex(a.shape):
        v=a[i];a[i]=v+eps;u=t.loss(p,x,y);a[i]=v-eps;l=t.loss(p,x,y);a[i]=v
        err=max(err,abs((u-l)/(2*eps)-b[i]));checked+=1
assert checked==501 and err<1e-8
testx,testy,mask=t.test()
mins={}
for s in ['interleaved','gap']:
    a,b=t.training(s)
    assert len(a)==400 and sum(b)==200
    distance=np.linalg.norm(a[:,None,:]-testx[None,:,:],axis=2)
    mins[s]=float(distance.min())
    assert mins[s]>1e-6, 'train/test collision'
    if s=='gap':
        assert not np.any((np.linalg.norm(a,axis=1)>.12+.82*.375)&(np.linalg.norm(a,axis=1)<.12+.82*.625))
assert len(testx)==800 and mask.sum()==200 and testy[mask].sum()==100
d=json.loads(Path('results.json').read_text());assert len(d['runs'])==16
out={'finiteDifferenceParameters':checked,'maxGradientError':err,'minTrainTestCoordinateDistance':mins,'balancedTrainAndTest':True}
Path('audit.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
