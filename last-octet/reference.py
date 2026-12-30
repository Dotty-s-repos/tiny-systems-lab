"""Independent strict UTF-8 decoder plus exhaustive scalar-prefix census.

CPython incremental decoding can defer errors (e.g. ED A0) until another byte.
The desk instead asks whether a prefix can be extended to a valid scalar.
"""
import codecs,json
from pathlib import Path
reps=[b'',b'\xc2',b'\xe1',b'\xf1',b'\xe0',b'\xed',b'\xf0',b'\xf4',b'\x80']
lengths=[0]*5;completion=[0]*9;completion[0]=1
prefixes=set()
for c in range(0x110000):
    if 0xD800<=c<=0xDFFF:continue
    enc=chr(c).encode('utf-8')
    lengths[len(enc)]+=1
    for i in range(1,len(enc)):prefixes.add(enc[:i])
    for i,p in enumerate(reps[1:8],1):
        if enc.startswith(p):completion[i]+=1
assert sum(lengths)==1112064
def buffered(buf):
    d=codecs.getincrementaldecoder('utf-8')('strict')
    try:d.decode(buf,final=False)
    except UnicodeDecodeError:return None
    return d.getstate()[0]
def state(buf):
    pending=buffered(buf)
    if pending is None:return 8
    if not pending:return 0
    if pending not in prefixes:return 8
    b=pending[0]
    if len(pending)==1 and b in (224,237,240,244):return {224:4,237:5,240:6,244:7}[b]
    need=(2 if b<224 else 3 if b<240 else 4)-len(pending)
    assert 1<=need<=3
    return need
transitions=[[state(p+bytes([b])) for b in range(256)] for p in reps]
assert all(state(p)==i for i,p in enumerate(reps))
singles=[state(bytes([a])) for a in range(256)]
pairs=[state(bytes([a,b])) for a in range(256) for b in range(256)]
deferred=[]
for p in reps:
    for b in range(256):
        a=p+bytes([b]);buf=buffered(a)
        if buf and buf not in prefixes:deferred.append(a.hex(' ').upper())
assert deferred==['ED '+f'{b:02X}' for b in range(0xA0,0xC0)]
data={'transitions':transitions,'singles':singles,'pairs':pairs,'lengths':lengths,'completion':completion,'extendibleNonemptyPrefixes':len(prefixes),'deferredInvalid':deferred}
Path('fixtures.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
print('Strict transitions',len(reps)*256,'one/two raw bytes',len(singles)+len(pairs),'valid scalars',sum(lengths),'prefixes',len(prefixes),'deferred errors',len(deferred),'counts',completion)
