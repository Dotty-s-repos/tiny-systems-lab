"""Independent enumeration of a Boolean formulation of the five retained TenSystem fields.
No imported implementation, external scripts, or network. Subsets numbered in numeric bitmask order.
"""
from itertools import combinations, product
from collections import Counter
from pathlib import Path
import hashlib, json

FULL = (1 << 10) - 1
TRI = tuple(m for m in range(FULL + 1) if m.bit_count() == 3)
TET = tuple(m for m in range(FULL + 1) if m.bit_count() == 4)
T = {m: i for i, m in enumerate(TRI, 1)}
Q = {m: i for i, m in enumerate(TET, 1+len(TRI))}

def subsets(m, k):
    bits = [1 << i for i in range(10) if m & (1<<i)]
    return (sum(c) for c in combinations(bits,k))

def extensions(u):
    return tuple(Q[u|b] for b in subsets(FULL^u,1))

def families():
    yield 'nonempty', tuple(Q.values())
    for u in TRI:
        yield 'pure', (-T[u], *extensions(u))
    for s in TET:
        q, c = Q[s], FULL^s
        for u in subsets(s,3):
            yield 'no_boundary', (-q, *(v for v in extensions(u) if v != q))
        for u in subsets(c,3):
            v = c^u
            if u < v:
                yield 'complementary', (-q,T[u],T[v])
                yield 'complementary', (-q,-T[u],-T[v])
        for p in subsets(c,2):
            choices = tuple(T[p|w] for w in subsets(c^p,1))
            for group in combinations(choices,3):
                yield 'pair_count', (-q,*group)
                yield 'pair_count', (-q,*(-g for g in group))

def satisfied(clauses, values):
    return all(any(values[abs(l)] == (l>0) for l in clause) for clause in clauses)

def verify():
    entries = list(families()); counts=Counter(k for k,c in entries)
    assert len(T)==120 and len(Q)==210
    assert counts==dict(nonempty=1,pure=120,no_boundary=840,complementary=4200,pair_count=25200)
    assert all(len(c)==len({abs(x) for x in c}) for k,c in entries)
    assert len({tuple(sorted(c)) for k,c in entries})==len(entries)
    # Local truth tables are independent direct predicates, not the implementation of the generators.
    checks=0
    for kind,clauses,pred,n in [
        ('pure',[(-1,*range(2,9))],lambda b:not b[0] or any(b[1:]),8),
        ('no_boundary',[(-1,*range(2,8))],lambda b:not b[0] or any(b[1:]),7),
        ('complementary',[(-1,2,3),(-1,-2,-3)],lambda b:not b[0] or sum(b[1:])==1,3),
        ('pair_count',[(-1,*g) for g in combinations(range(2,6),3)]+[(-1,*(-l for l in g)) for g in combinations(range(2,6),3)],lambda b:not b[0] or sum(b[1:])==2,5)]:
        for b in product([False,True],repeat=n):
            assert satisfied(clauses,dict(enumerate(b,1)))==pred(b), (kind,b)
            checks+=1
    # Construct actual clauses from an independent set formulation for every tetrahedron.
    def to_set(m):return frozenset(i for i in range(10) if m&(1<<i))
    def as_mask(s):return sum(1<<i for i in s)
    tri_sets={to_set(m):v for m,v in T.items()}; tet_sets={to_set(m):v for m,v in Q.items()}
    universe=frozenset(range(10)); expected=[]
    expected.append(('nonempty',tuple(sorted(Q.values()))))
    for u,t in tri_sets.items():
        expected.append(('pure',tuple(sorted([-t]+[v for s,v in tet_sets.items() if u <= s]))))
    for s,q in tet_sets.items():
        c=universe-s
        for u in tri_sets:
            if u<=s:
                expected.append(('no_boundary',tuple(sorted([-q]+[v for ss,v in tet_sets.items() if u<=ss and ss!=s]))))
        seen=set()
        for u,t in tri_sets.items():
            if u<=c and u not in seen:
                v=c-u;seen.update([u,v]);tv=tri_sets[v]
                expected.extend([('complementary',tuple(sorted([-q,t,tv]))),('complementary',tuple(sorted([-q,-t,-tv])))])
        for pair in combinations(sorted(c),2):
            p=frozenset(pair)
            vs=[t for u,t in tri_sets.items() if p<=u<=c]
            assert len(vs)==4
            # Enumerate assignments to 4 variables for q=true, add one clause per
            # partial pattern forcing three or more equal bits (minimal violations).
            for omit in range(4):
                other=[x for i,x in enumerate(vs) if i!=omit]
                expected.extend([('pair_count',tuple(sorted([-q]+other))),('pair_count',tuple(sorted([-q]+[-x for x in other])))])
    observed=Counter((k,tuple(sorted(c))) for k,c in entries)
    assert observed==Counter(expected)
    off={i:False for i in range(1,331)}
    assert not satisfied([c for k,c in entries],off)
    assert satisfied([c for k,c in entries if k!='nonempty'],off)
    print(json.dumps({'variables':330,'clauses':len(entries),'counts':counts,'local_truth_table_rows':checks,'set_reference_clauses_matched':len(expected),'control':'empty assignment accepted iff nonempty requirement absent'},indent=2))
    return entries

if __name__=='__main__':
    entries=verify()
    data='p cnf 330 %d\n'%len(entries)+''.join(' '.join(map(str,c))+' 0\n' for _,c in entries)
    # Different variable mapping and serialization from the pinned certificate; this is OUR digest only.
    print('independent DIMACS sha256:',hashlib.sha256(data.encode()).hexdigest())
