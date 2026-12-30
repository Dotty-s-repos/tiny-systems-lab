"""Train five ridge-regularized logistic classifiers on a fully enumerated synthetic distribution."""
import itertools,json
from pathlib import Path
import numpy as np
D=Path(__file__).parent
X=np.array([(*a,s,1) for a in itertools.product((-1,1),repeat=3) for s in (-1,1)],dtype=np.float64)
Y=np.where(X[:,:3].sum(1)>0,1.,-1.)
L=.025
def calc(w,weights):
    z=Y*(X@w)
    prob=1/(1+np.exp(z))
    loss=np.dot(weights,np.logaddexp(0,-z))+L/2*np.dot(w,w)
    grad=X.T@(-weights*Y*prob)+L*w
    h=(X.T*(weights*prob*(1-prob)))@X+L*np.eye(len(w))
    return loss,grad,h
def train(rate):
    weights=np.where(X[:,3]==Y,rate,1-rate)/8
    w=np.zeros(5)
    for step in range(80):
        loss,g,h=calc(w,weights)
        if np.max(np.abs(g))<1e-12:break
        w-=np.linalg.solve(h,g)
    loss,g,h=calc(w,weights)
    assert max(abs(g))<1e-10
    return {'agreement':rate,'weights':w.tolist(),'train_loss':float(loss),'max_abs_gradient':float(max(abs(g))),'steps':step}
def main():
    data={'regularization':L,'cases':[{'votes':list(map(int,x[:3])),'shortcut':int(x[3]),'target':int(y)} for x,y in zip(X,Y)],'models':[train(r) for r in [.5,.8,.95,.99,1.0]]}
    (D/'models.json').write_text(json.dumps(data,indent=2)+'\n')
    for m in data['models']:
        w=np.array(m['weights']);pred=np.where(X@w>=0,1,-1);print(m['agreement'],np.round(w,4),sum(pred==Y),'of 16',sum(pred[X[:,3]!=Y]==Y[X[:,3]!=Y]),'of 8 conflicts',m['max_abs_gradient'])
if __name__=='__main__':main()
