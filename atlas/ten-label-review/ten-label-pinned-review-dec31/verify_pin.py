"""Re-map our previous independent mask-order CNF, then replay public proof data.
Only the numeric mapping and canonical serialization were read from the packet after our original analysis.
No third-party executable code imported. The separately written C++ checker is invoked locally.
"""
import argparse,hashlib,itertools,json,pathlib,random,subprocess,sys,tempfile,time
from itertools import combinations
if not __debug__:
    raise RuntimeError("Run without Python optimization: verification assertions are required")
ROOT=pathlib.Path(__file__).resolve().parent
PREVIOUS=ROOT.parent/'ten-label-review-dec31'
ORIG_HASH='6c6b0acb9d2ac0406fbb3f83cf6205f6a512a7ad242e0b2d862fb1f483a4a2e0'
PIN='78e2bd711ec1c60222bb2e2962669d7cc755da38e07a256f27b555e073987a10'
CERT_SHA='f98da2cbdc8584a180fee391e6a03dc8ee6367bd31828b22e6652e9b0fc4ddd1'
assert hashlib.sha256((PREVIOUS/'independent_encoding.py').read_bytes()).hexdigest()==ORIG_HASH
sys.path.insert(0,str(PREVIOUS))
from independent_encoding import T,Q,families,satisfied

def wire(n,base,proof):
    return (f'{n} {len(base)} {len(proof)}\n'+''.join(str(len(c))+' '+ ' '.join(map(str,c))+'\n' for c in [*base,*proof])).encode()

def simple_rup(base,clause):
    true={-l for l in clause}
    while True:
        changed=False
        for c in base:
            if any(l in true for l in c):continue
            rest=[l for l in c if -l not in true]
            if not rest:return True
            if len(rest)==1 and rest[0] not in true:true.add(rest[0]);changed=True
        if not changed:return False

def random_probes(binary):
    r=random.Random(523756); checks=0
    # Keep watches persistent between independent queries, compare with fresh exhaustive unit scan.
    for _ in range(80):
        n=r.randint(3,8)
        def literalset(allow_empty=False):
            return [v*r.choice([-1,1]) for v in r.sample(range(1,n+1),r.randint(0 if allow_empty else 1,min(4,n)))]
        base=[literalset() for _ in range(r.randint(1,24))]
        queries=[literalset(True) for _ in range(30)]
        out=subprocess.run([str(binary),'probe'],input=wire(n,base,queries),capture_output=True,check=True).stdout.splitlines()
        want=[b'1' if simple_rup(base,c) else b'0' for c in queries]
        assert out==want, (base,queries,out,want);checks+=len(queries)
    return checks

def validate_controls(entries):
    # from the documented five-cycle model; construct from mathematical description, not existing code.
    A=set(range(5)); B=set(range(5,10)); edges={frozenset(e) for e in [(5,6),(6,8),(8,9),(9,7),(7,5)]}
    mask=lambda s:sum(1<<i for i in s)
    chosen_q={mask(s) for s in combinations(A,4)}
    chosen_t={mask(set(e)|{a}) for a in A for e in edges}|{mask(B-set(e)) for e in combinations(B,2) if frozenset(e) not in edges}
    assert (len(chosen_t),len(chosen_q))==(30,5)
    b={**{v:m in chosen_t for m,v in T.items()},**{v:m in chosen_q for m,v in Q.items()}}
    violated={k for k,c in entries if not satisfied([c],b)}
    assert violated=={'pure'}
    assert satisfied([c for k,c in entries if k!='pure'],b)
    # Verify source predicates directly on sets, independent of SAT clauses.
    ts={frozenset(i for i in range(10) if m&(1<<i)) for m in chosen_t};qs={frozenset(i for i in range(10) if m&(1<<i)) for m in chosen_q}
    assert qs and all(len(s)==4 for s in qs)
    assert any(not any(t<=s for s in qs) for t in ts)
    for s in qs:
        c=set(range(10))-s
        assert all(any(u<=other and other!=s for other in qs) for u in map(frozenset,combinations(s,3)))
        assert all((u in ts)!=(frozenset(c-u) in ts) for u in map(frozenset,combinations(c,3)))
        assert all(sum(frozenset(p|{w}) in ts for w in c-p)==2 for p in map(frozenset,combinations(c,2)))
    zero={v:False for v in range(1,331)}
    assert satisfied([c for k,c in entries if k!='nonempty'],zero)
    assert not satisfied([c for k,c in entries],zero)
    return {'empty_assignment_without_nonempty':True,'five_cycle_without_pure':True,'triangles':len(ts),'tetrahedra':len(qs)}

def main():
    raw=(ROOT/'no_down_certificate.json').read_bytes(); assert hashlib.sha256(raw).hexdigest()==CERT_SHA
    cert=json.loads(raw); assert set(cert)=={'schema_version','variables','clauses','cnf_sha256','canonical_cnf_sha256','proof'}
    assert (cert['schema_version'],cert['variables'],cert['clauses'],cert['canonical_cnf_sha256'])==(1,330,30361,PIN)
    assert isinstance(cert['proof'],list) and len(cert['proof'])==18302 and cert['proof'][-1]==[]
    for c in cert['proof']:
        assert isinstance(c,list) and all(type(x)==int and 1<=abs(x)<=330 for x in c) and len(set(map(abs,c)))==len(c)
    lex={sum(1<<v for v in c):i for i,c in enumerate([*combinations(range(10),3),*combinations(range(10),4)],1)}
    mapping={v:lex[m] for m,v in (T|Q).items()}; assert set(mapping)==set(mapping.values())==set(range(1,331))
    entries=list(families());base=[[(1 if l>0 else -1)*mapping[abs(l)] for l in c] for _,c in entries]
    h=hashlib.sha256(json.dumps(sorted(tuple(sorted(c)) for c in base),separators=(',',':')).encode()).hexdigest(); assert h==PIN
    controls=validate_controls(entries)
    with tempfile.TemporaryDirectory() as d:
        binary=pathlib.Path(d)/'checker'; subprocess.run(['g++','-O2','-std=c++17','-Wall','-Wextra','-Werror',str(ROOT/'check_rup.cpp'),'-o',str(binary)],check=True)
        probes=random_probes(binary)
        proof=cert['proof']; rows={};
        for name,clauses,additions,expected in [('full',base,proof,0),('truncated',base,proof[:-1],1),('unsupported_empty',base,[[]],1),('mutated_first',base,[[],*proof[1:]],1)]:
            t=time.monotonic();p=subprocess.run([str(binary)],input=wire(330,clauses,additions),capture_output=True,timeout=180)
            text=p.stdout.decode().strip();print(name,p.returncode,text,flush=True)
            assert p.returncode==expected,(name,p.stderr,p.stdout)
            rows[name]={'exit':p.returncode,'stdout':text,'seconds':round(time.monotonic()-t,3)}
    print(json.dumps({'canonical_digest':h,'certificate_digest':CERT_SHA,'bijection_size':len(mapping),'named_controls':controls,'random_rup_probes':probes,'rows':rows,'scope':'finite system only, no Lean kernel proof'},indent=2))
if __name__=='__main__':main()
