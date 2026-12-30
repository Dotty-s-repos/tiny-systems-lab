"""Independent explicit visible facts, all states/action transitions, and label collisions."""
import itertools,json,collections
states=[]; transitions=[]
for view,source,i in itertools.product(('case','cutaway','trace'),('off','amber','teal'),range(16)):
    bits=[(i>>g)&1 for g in range(4)]
    # Explicit topology lookup from source and switch settings.
    if source=='off': path=[]
    elif source=='amber':
        path=['A','D','F' if bits[3] else 'E'] if bits[0] else ['A','C','F' if bits[2] else 'E']
    else:
        path=['B','D','F' if bits[3] else 'E'] if bits[1] else ['B','C','F' if bits[2] else 'E']
    facts={'view':view,'source':source,'lit':path[-1] if path else None}
    if view!='case': facts['route']=path
    if view=='cutaway': facts['switches']=[('A→D' if bits[0] else 'A→C'),('B→D' if bits[1] else 'B→C'),('C→F' if bits[2] else 'C→E'),('D→F' if bits[3] else 'D→E')]
    states.append({'state':{'source':source,'view':view,'bits':bits},'facts':facts})
def signature(s):return s['view'],s['source'],tuple(s['bits'])
lookup={signature(x['state']):x['facts'] for x in states}
actions=[{'type':'source','value':x} for x in ('off','amber','teal')]+[{'type':'view','value':x} for x in ('case','cutaway','trace')]+[{'type':'flip','value':x} for x in range(4)]
changed=collections.Counter();same=collections.Counter();state_noop=collections.Counter()
for x in states:
    s=x['state']
    for a in actions:
        n={**s,'bits':s['bits'][:]}
        if a['type']=='flip':n['bits'][a['value']]^=1
        else:n[a['type']]=a['value']
        f=lookup[signature(n)]
        bucket=s['view']
        changed[bucket]+=f!=x['facts']
        same[bucket]+=f==x['facts']
        state_noop[bucket]+=n==s
        transitions.append([s,a,n,f])
classes={v:len({json.dumps(x['facts'],sort_keys=True) for x in states if x['state']['view']==v}) for v in ('case','cutaway','trace')}
report={'states':len(states),'transitions':len(transitions),'view_classes':classes,'visible_changes':dict(changed),'visible_unchanged':dict(same),'state_noop':dict(state_noop)}
with open('oracle.json','w') as f:json.dump({'states':states,'transitions':transitions,'report':report},f,ensure_ascii=False,separators=(',',':'))
print(json.dumps(report,indent=2))
