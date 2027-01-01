"""Exhaustive lower-bound/candidate check on a dated coordinate snapshot."""
from itertools import product
from pathlib import Path
import json
from graph import adjacency, components, reference

OFFSETS=((1,0),(-1,0),(0,1),(0,-1))
FORWARD=((1,0),(0,1))
def neighbor(a,b):
    return abs(a[0]-b[0])+abs(a[1]-b[1])==1

def main():
    points={tuple(v) for v in json.loads(Path(__file__).with_name('coordinates.json').read_text())['coordinates']}
    assert len(points)==38
    g=adjacency(points,neighbor)
    leaves=sorted(v for v in g if len(g[v])==1)
    options=[{(x+dx,y+dy) for dx,dy in OFFSETS}-points for x,y in leaves]
    assert len(leaves)==3 and all(len(s)==3 for s in options)
    assert sum(map(len,options))==len(set.union(*options))
    cases=0; checks=0; solutions=[]
    for extra in product(*map(sorted,options)):
        q=points|set(extra)
        assert len(q)==41
        a=adjacency(q,neighbor)
        disconnected=[]
        for removed in [None]+sorted(q):
            omit=set() if removed is None else {removed}
            sizes=sorted(map(len,components(a,omit)),reverse=True)
            assert sizes==reference(q-omit,FORWARD)[1]
            checks+=1
            if len(sizes)!=1:
                disconnected.append(removed)
        if not disconnected:
            solutions.append(extra)
        cases+=1
    assert cases==27 and len(solutions)==2
    print('Leaf cells:',leaves)
    print('Disjoint possible new neighbors:',[sorted(s) for s in options])
    print('Minimum size:',len(leaves))
    print('All minimum candidates:',cases,'; cross-checked component comparisons:',checks)
    for i,extra in enumerate(solutions,1):
        q=points|set(extra); edge_count=reference(q,FORWARD)[0]
        print(f'Solution {i}: {extra}; {edge_count} edges; all single deletions connected')
        for y in range(-3,7):
            print(' '.join('+' if (x,y) in extra else 'L' if (x,y) in leaves else 'o' if (x,y) in points else '.' for x in range(-4,6)))
if __name__=='__main__': main()
