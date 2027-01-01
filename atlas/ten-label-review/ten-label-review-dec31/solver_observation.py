"""Optional independent MILP observation; a solver's verdict is not a proof."""
import itertools, json
import numpy as np
import scipy
from scipy.optimize import milp, Bounds, LinearConstraint
from scipy.sparse import coo_matrix
from independent_encoding import FULL, T, Q, TRI, TET, subsets, extensions, families, satisfied

row=[];col=[];data=[];lo=[];hi=[]
def add(coeff,lower=-np.inf,upper=np.inf):
    j=len(lo)
    for v,c in coeff.items():row.append(j);col.append(v-1);data.append(c)
    lo.append(lower);hi.append(upper)
add({v:1 for v in Q.values()},1)
for u in TRI:add({T[u]:-1, **{v:1 for v in extensions(u)}},0)
for s in TET:
    q=Q[s];c=FULL^s
    for u in subsets(s,3):add({q:-1,**{v:1 for v in extensions(u) if v!=q}},0)
    for u in subsets(c,3):
        v=c^u
        if u<v:
            add({q:-1,T[u]:1,T[v]:1},0)
            add({q:1,T[u]:1,T[v]:1},upper=2)
    for p in subsets(c,2):
        vs={T[p|w]:1 for w in subsets(c^p,1)}
        add({q:-2,**vs},0)
        add({q:2,**vs},upper=4)
A=coo_matrix((data,(row,col)),shape=(len(lo),330)).tocsc()
res=milp(np.zeros(330),integrality=np.ones(330),bounds=Bounds(np.zeros(330),np.ones(330)),constraints=LinearConstraint(A,np.array(lo),np.array(hi)),options={'time_limit':30.0,'disp':False})
report={'scipy':scipy.__version__,'binary_variables':330,'linear_rows':len(lo),'time_limit_s':30,'status':int(res.status),'message':res.message,'nodes':getattr(res,'mip_node_count',None),'symmetry_reduction_applied_by_model':False,'certificate':False}
if res.x is not None:
    b={i:bool(round(x)) for i,x in enumerate(res.x,1)}
    report['rounded_return_satisfies_cnf']=satisfied([c for k,c in families()],b)
print(json.dumps(report,indent=2))
