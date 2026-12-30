from train import *
import hashlib
(x,y),(v,w),mt,mv=dataset()
assert len(set(mt)&set(mv))==0 and len(mt)+len(mv)==6**3
assert len(set(mt))==len(mt) and len(set(mv))==len(mv)
p={k:np.asarray(a) for k,a in json.loads(Path("weights.json").read_text()).items()}
r=json.loads(Path("report.json").read_text());a=forward(p,v)[0].argmax(axis=-1)
out=[]
for row,expected,got in zip(v,w,a):
    if not (expected==got).all():out.append({"mode":RULES[row[0]-6],"motif":row[1:4].tolist(),"target":expected.tolist(),"actual":got.tolist()})
res,m=train()
assert json.dumps(m,separators=(",",":"))+"\n"==Path("weights.json").read_text(),"weights not byte reproducible"
assert res==r
other=[]
for seed in [1205,1206]:
    t,_=train(seed=seed)
    other.append({"seed":seed,"final":t["history"][-1]["held"]})
# Note-frequency baseline trained separately per rule and response slot.
maj=np.array([np.bincount(y[i::3,j],minlength=6).argmax() for i in range(3) for j in range(3)]).reshape(3,3)
g=maj[v[:,0]-6]
oracle=np.array([rule(t[0]-6,tuple(t[1:4])) for t in v])
audit={"disjoint":True,"held_errors":out,"repeat_sha256":hashlib.sha256(Path("weights.json").read_bytes()).hexdigest(),"other_seeds":other,"majority":{"note":float((g==w).mean()),"exact":float((g==w).all(axis=1).mean())},"symbolic_exact":float((oracle==w).all(axis=1).mean())}
Path("audit.json").write_text(json.dumps(audit,separators=(",",":"))+"\n")
print(json.dumps(audit,indent=2))
