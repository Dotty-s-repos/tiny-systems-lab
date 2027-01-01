"""Analyze coordinate adjacency, NOT travel links or current citizen activity."""
import json
from pathlib import Path
from itertools import combinations
from collections import Counter

def adjacency(points, is_neighbor):
    return {a:{b for b in points if a!=b and is_neighbor(a,b)} for a in points}

def components(g, omitted=frozenset()):
    remaining=set(g)-set(omitted)
    result=[]
    while remaining:
        frontier={min(remaining)}; visited=set()
        while frontier:
            visited |= frontier
            frontier=set().union(*(g[v] for v in frontier))-visited-set(omitted)
        remaining-=visited
        result.append(visited)
    return result

def reference(points, offsets):
    # Independent union/find from grid offsets rather than pairwise distance.
    points=set(points); parent={v:v for v in points}
    def root(v):
        while parent[v]!=v:
            v=parent[v]
        return v
    edges=0
    for x,y in points:
        for dx,dy in offsets:
            w=(x+dx,y+dy)
            if w in points:
                edges+=1; parent[root(w)]=root((x,y))
    return edges, sorted(Counter(root(v) for v in points).values(),reverse=True)

def analyze(points, mode):
    points=set(points)
    if mode==4:
        cond=lambda a,b:abs(a[0]-b[0])+abs(a[1]-b[1])==1
        offsets=((1,0),(0,1))
    else:
        cond=lambda a,b:max(abs(a[0]-b[0]),abs(a[1]-b[1]))==1
        offsets=((1,-1),(1,0),(1,1),(0,1))
    g=adjacency(points,cond); groups=components(g)
    baseline=len(groups)
    e=sum(map(len,g.values()))//2
    sizes=sorted(map(len,groups),reverse=True)
    assert (e,sizes)==reference(points,offsets)
    cuts=[]
    for v in sorted(points):
        groups1=components(g,{v})
        sizes1=sorted(map(len,groups1),reverse=True)
        assert sizes1==reference(points-{v},offsets)[1]
        if len(groups1)>baseline: cuts.append((v,sizes1))
    return dict(points=len(points),edges=e,component_sizes=sizes,
                articulation_points=cuts,degree_counts=dict(sorted(Counter(map(len,g.values())).items())))

def main():
    # Exhaustive 3x3 control grids; two independently computed component counts
    # agree both initially and after deleting each occupied cell.
    grid=[(x,y) for x in range(3) for y in range(3)]
    checks=0
    for mask in range(1<<len(grid)):
        points={v for i,v in enumerate(grid) if mask>>i&1}
        for mode in (4,8):
            analyze(points, mode)
            checks+=len(points)+1
    print('Exact component/edge agreement checks on 3x3 subsets (initial plus deletions):',checks)
    source=json.loads(Path(__file__).with_name('coordinates.json').read_text())
    points={tuple(v) for v in source['coordinates']}
    assert len(points)==len(source['coordinates'])
    for mode in (4,8):
        print('Mode',mode,json.dumps(analyze(points,mode),sort_keys=True))
if __name__=='__main__':main()
