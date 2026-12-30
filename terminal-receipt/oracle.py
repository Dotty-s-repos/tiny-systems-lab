"""Independent curated-token reference using Python regex + code-unit encoding."""
import itertools,re,json
from pathlib import Path
single=['a','Z',' ','5','é','ö','ø','雨','蛙','駅','🐸','🚉']
comb=['e\u0301','o\u0308']
alphabet=single+comb
matcher=re.compile('e\u0301|o\u0308|[ -~éöø雨蛙駅🐸🚉]')
wide=set('雨蛙駅🐸🚉')
def measure(s):
    tokens=matcher.findall(s)
    assert ''.join(tokens)==s
    return [len(s.encode('utf-16-le'))//2,len(tokens),sum(2 if x in wide else 1 for x in tokens)]
def main():
    count=0;bad=0;left=right=offsetcancel=0
    from hashlib import sha256
    h=sha256()
    for n in range(5):
      for seq in itertools.product(alphabet,repeat=n):
        s=''.join(seq);u,g,c=measure(s)
        for w in (5,8,12,32):
          if max(u,c)>w: continue
          line=[s,w,u,g,c,w-u,w-c,c+w-u,w,c+w-u==w]
          h.update((json.dumps(line,ensure_ascii=False,separators=(',',':'))+'\n').encode())
          count+=1
          if c<u:left+=1
          elif c>u:right+=1
          else:
            if any(x in wide-{'🐸','🚉'} for x in seq) and any(x in comb for x in seq):offsetcancel+=1
    print(json.dumps(dict(rows=count,left=left,right=right,balancedMixed=offsetcancel,sha=h.hexdigest())))
if __name__=='__main__':main()
