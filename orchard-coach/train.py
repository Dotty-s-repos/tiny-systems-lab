"""A tiny synthetic imitation experiment for the Orchard Ambassador scoring rules.
No external data/model. Group splits keep every permutation of an effective-value
triple together. The actual Orchard Ambassador builds/nests are all held out.
"""
from itertools import product, combinations_with_replacement, permutations
from functools import lru_cache
from pathlib import Path
import json
import numpy as np
VALUES=(1,2,3,4,5,6,8,9,10,12,15)
BUILD=[b for b in product(range(1,6),repeat=3) if sum(b)==8]
WEIGHT=[(3,2,1),(1,3,2),(2,1,3)]
ORCHARD=sorted({tuple(i*j for i,j in zip(b,w)) for b in BUILD for w in WEIGHT})
ORCHARD_GROUPS={tuple(sorted(b)) for b in ORCHARD}
PREFIX=[p for i in range(4) for p in product(range(3),repeat=i)]
def gain(base,last,seen,a):
    return (base[a]//2 if last==a else base[a])+3*(not (seen>>a&1))
@lru_cache(None)
def qvalues(base,last,seen,left):
    if left==0:return (0,0,0)
    return tuple(gain(base,last,seen,a)+(max(qvalues(base,a,seen|(1<<a),left-1)) if left>1 else 0) for a in range(3))
def state(p):
    return (p[-1] if p else 3, sum(1<<i for i in set(p)),4-len(p))
def feat(base,p):
    last,seen,left=state(p)
    return [*(v/15 for v in base),*[int(last==a) for a in range(4)],*[(seen>>a)&1 for a in range(3)],left/4]
def brute(base,p):
    # Independent full-extension traversal, computes only future reward by
    # direct action-index comparisons and first-use membership.
    rem=4-len(p);out=[]
    for a in range(3):
        best=-1
        for tail in product(range(3),repeat=rem-1):
            full=p+(a,)+tail
            x=0
            for i in range(len(p),len(full)):
                b=full[i];v=base[b]
                x+=(v//2 if i and full[i-1]==b else v)+(0 if b in full[:i] else 3)
            best=max(best,x)
        out.append(best)
    return tuple(out)
def make(vectors):
    x=[];truth=[];greedy=[];two=[]
    for b in vectors:
        for p in PREFIX:
            last,seen,left=state(p)
            x.append(feat(b,p));truth.append(qvalues(b,last,seen,left))
            g=tuple(gain(b,last,seen,a) for a in range(3));greedy.append(g)
            two.append(tuple(g[a]+(max(gain(b,a,seen|(1<<a),c) for c in range(3)) if left>1 else 0) for a in range(3)))
    return tuple(np.asarray(a,dtype=np.float32 if i==0 else np.int16) for i,a in enumerate((x,truth,greedy,two)))
def predict(x,pars):
    w,b,u,c=pars
    return np.maximum(x@w+b,0)@u+c
def train(x,y,seed,epochs=100):
    rng=np.random.default_rng(seed)
    p=[rng.normal(0,np.sqrt(2/11),(11,32)).astype(np.float32),np.zeros(32,np.float32),
       rng.normal(0,np.sqrt(2/32),(32,3)).astype(np.float32),np.zeros(3,np.float32)]
    moments=[np.zeros_like(a) for a in p];squares=[np.zeros_like(a) for a in p];step=0
    for epoch in range(epochs):
        indices=rng.permutation(len(x))
        lr=.003 if epoch<60 else .001
        for start in range(0,len(x),512):
            idx=indices[start:start+512];z=x[idx];target=y[idx]/60
            hidden=z@p[0]+p[1];rel=np.maximum(hidden,0);out=rel@p[2]+p[3]
            err=(out-target)*np.float32(2/(len(idx)*3));back=(err@p[2].T)*(hidden>0)
            grad=[z.T@back,back.sum(axis=0),rel.T@err,err.sum(axis=0)]
            step+=1
            for k,g in enumerate(grad):
                moments[k]=.9*moments[k]+.1*g;squares[k]=.999*squares[k]+.001*g*g
                p[k]-=lr*(moments[k]/(1-.9**step))/(np.sqrt(squares[k]/(1-.999**step))+1e-8)
    return p
def stats(truth,values):
    acts=np.argmax(values,axis=1);loss=truth.max(axis=1)-truth[np.arange(len(truth)),acts]
    return {'n':len(loss),'optimal':int((loss==0).sum()),'accuracy':float((loss==0).mean()),'mean_regret':float(loss.mean()),'worst_regret':int(loss.max())}
def rollouts(vectors,policy):
    losses=[];samples=[]
    for base in vectors:
        p=()
        for _ in range(4):
            vals=policy(base,p);p=p+(int(np.argmax(vals)),)
        done=sum((base[a]//2 if i and p[i-1]==a else base[a])+3*(a not in p[:i]) for i,a in enumerate(p))
        optimum=max(qvalues(base,3,0,4));losses.append(optimum-done)
        if done<optimum:samples.append({'base':base,'actions':p,'achieved':done,'optimal':optimum})
    l=np.array(losses)
    return {'n':len(l),'optimal':int((l==0).sum()),'accuracy':float((l==0).mean()),'mean_regret':float(l.mean()),'worst_regret':int(l.max()),'examples':sorted(samples,key=lambda a:a['optimal']-a['achieved'],reverse=True)[:4]}
def policy_now(b,p):
    last,seen,left=state(p);return [gain(b,last,seen,a) for a in range(3)]
def policy_two(b,p):
    last,seen,left=state(p);return [gain(b,last,seen,a)+(max(gain(b,a,seen|(1<<a),c) for c in range(3)) if left>1 else 0) for a in range(3)]
def main():
    rng=np.random.default_rng(8423)
    groups=sorted(set(combinations_with_replacement(VALUES,3))-ORCHARD_GROUPS)
    groups=[groups[i] for i in rng.permutation(len(groups))]
    cut=int(len(groups)*.8);tr_group=set(groups[:cut]);te_group=set(groups[cut:])
    assert not (tr_group&te_group or tr_group&ORCHARD_GROUPS or te_group&ORCHARD_GROUPS)
    def vec(g):return sorted({p for b in g for p in permutations(b)})
    train_b=vec(tr_group);test_b=vec(te_group)
    # Entire actual Orchard vector set remains excluded. Direct brute force
    # verifies the recurrence on every actual Orchard prefix.
    for b in ORCHARD:
        for p in PREFIX:assert brute(b,p)==qvalues(b,*state(p))
    x,y,_,_=make(train_b)
    sets={'synthetic_holdout':test_b,'orchard_holdout':ORCHARD}
    data={k:make(v) for k,v in sets.items()}
    report={'definition':'all optimal ties accepted; regret is future score forfeited by choosing action then optimal continuation. Rollout regret compares realized four-gesture score to optimum.', 
        'split_seed':8423,'train_groups':len(tr_group),'synthetic_holdout_groups':len(te_group),'orchard_groups':len(ORCHARD_GROUPS),
        'train_vectors':len(train_b),'train_rows':len(x),'synthetic_holdout_vectors':len(test_b),'orchard_vectors':len(ORCHARD),
        'parameters':483,'features':'three normalized effective values, one-hot last gesture/no previous, three seen bits, remaining turns',
        'brute_verified_prefixes':len(ORCHARD)*len(PREFIX),'baselines':{},'runs':[]}
    for k,(xx,yy,g,t) in data.items():
        report['baselines'][k]={'greedy':stats(yy,g),'two_step':stats(yy,t),'greedy_rollout':rollouts(sets[k],policy_now),'two_step_rollout':rollouts(sets[k],policy_two)}
    models=[]
    for seed in (13,29,71):
        pars=train(x,y,seed)
        run={'seed':seed,'train_mse':float(np.mean((predict(x,pars)*60-y)**2))}
        for k,(xx,yy,g,t) in data.items():
            pred=predict(xx,pars)*60;run[k]=stats(yy,pred);run[k]['rmse']=float(np.mean((pred-yy)**2)**.5)
            run[k+'_rollout']=rollouts(sets[k],lambda b,p:predict(np.array([feat(b,p)],np.float32),pars)[0])
        report['runs'].append(run)
        models.append({'seed':seed,'weights':[p.tolist() for p in pars]})
        print(seed,json.dumps({k:{'optimal':run[k]['optimal'],'n':run[k]['n'],'regret':run[k]['mean_regret'],'rollout_optimal':run[k+'_rollout']['optimal'],'rollout_n':run[k+'_rollout']['n']} for k in sets}),flush=True)
    Path('results.json').write_text(json.dumps(report,indent=2)+'\n')
    Path('models.json').write_text(json.dumps(models,separators=(',',':'))+'\n')
    Path('split.json').write_text(json.dumps({'train_groups':sorted(tr_group),'test_groups':sorted(te_group),'orchard_groups':sorted(ORCHARD_GROUPS)},separators=(',',':'))+'\n')
    print('rows',len(x),'vectors',len(train_b),len(test_b),len(ORCHARD),'brute prefix checks',report['brute_verified_prefixes'])
if __name__=='__main__':main()
