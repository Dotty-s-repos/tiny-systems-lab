import itertools,json,hashlib
from pathlib import Path
alphabet=['a','b','🐸']
def strings(n):return [''.join(s) for i in range(n+1) for s in itertools.product(alphabet,repeat=i)]
def offset(s,i):return len(s[:i].encode('utf-16-le'))//2
def analyze(old,a,b,text):
 q=old[a:b];pre=old[max(0,a-24):a];post=old[b:b+24]
 hits=[]
 for i in range(len(text)):
  if text[i:i+len(q)]!=q:continue
  j=i+len(q)
  left=max(n for n in range(min(i,len(pre))+1) if text[i-n:i]==pre[len(pre)-n:])
  right=max(n for n in range(min(len(text)-j,len(post))+1) if text[j:j+n]==post[:n])
  full=left==len(pre) and right==len(post) and (len(pre)==24 or i==len(pre)) and (len(post)==24 or len(text)-j==len(post))
  hits.append([offset(text,i),offset(text,j),i,left,right,full])
 total=len(hits);f=sum(x[-1] for x in hits);status='missing' if total==0 else 'unique' if total==1 else 'context' if f==1 else 'ambiguous'
 return [status,total,f,hits]
rows=[]
for old in strings(3)[1:]:
 for a in range(len(old)):
  for b in range(a+1,len(old)+1):
   for r in strings(4):rows.append(analyze(old,a,b,r))
for d in json.loads(Path('demos.json').read_text()):
 old=d['original'];a=old.index(d['quote']);b=a+len(d['quote']);rows.append(analyze(old,a,b,d['revised']))
raw=json.dumps(rows,ensure_ascii=False,separators=(',',':')).encode()
print(len(rows),hashlib.sha256(raw).hexdigest())
