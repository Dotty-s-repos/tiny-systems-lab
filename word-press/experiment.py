"""Synthetic-only Witten–Bell character models. No external corpora."""
import collections, math, random, json
from pathlib import Path
ROOTS=['bal','ber','cal','cer','dal','der','fal','fer','gal','ger','hal','her']
JOINS=['a','i','u']
TAILS=['mok','mep','nok','nep','sok','sep','tok','tep']
WORDS={r+j+t:(i,k,l) for i,r in enumerate(ROOTS) for k,j in enumerate(JOINS) for l,t in enumerate(TAILS)}
SEEDS=[13,29,71]
START='^'; END='$'
def partition(mode,seed):
    if mode=='random':
        held=set(random.Random(seed).sample(sorted(WORDS),72))
    else:
        # Withhold root/tail combinations across all connectors, never a whole root or tail.
        held={w for w,(i,k,l) in WORDS.items() if (i+l+SEEDS.index(seed))%4==0}
    train=set(WORDS)-held
    assert len(train)==216 and len(held)==72 and not train&held
    assert set(''.join(train))==set(''.join(held))==set(''.join(WORDS))
    return sorted(train),sorted(held)
def train_model(train):
    vocab=sorted(set(''.join(train))|{END})
    tables=[collections.defaultdict(collections.Counter) for _ in range(7)]
    for w in train:
        history=START*6
        for ch in w+END:
            for d,t in enumerate(tables):
                t[history[-d:] if d else ''][ch]+=1
            history+=ch
    return vocab,tables
def probs(vocab,tables,history,order):
    p=[1/len(vocab)]*len(vocab)
    for d in range(order+1):
        c=tables[d].get(history[-d:] if d else '',{})
        n=sum(c.values()); t=len(c)
        if n:
            p=[(c.get(ch,0)+t*q)/(n+t) for ch,q in zip(vocab,p)]
    return p
def run(mode,seed):
    train,held=partition(mode,seed)
    vocab,tables=train_model(train)
    rows=[]
    for order in range(7):
        count=correct=0; nll=0.
        for w in held:
            h=START*6
            for ch in w+END:
                ps=probs(vocab,tables,h,order)
                nll-=math.log(ps[vocab.index(ch)])
                correct+=vocab[max(range(len(vocab)),key=lambda i:ps[i])]==ch
                count+=1; h+=ch
        rng=random.Random(seed*100+17)
        counts=collections.Counter(); samples=[]; unique=set()
        for _ in range(1000):
            h=START*6; word=''
            for _ in range(20):
                ps=probs(vocab,tables,h,order)
                ch=rng.choices(vocab,weights=ps,k=1)[0]
                if ch==END: break
                word+=ch;h+=ch
            else: ch=None
            cat=('truncated' if ch is None else 'empty' if not word else 'copy' if word in train else 'held' if word in held else 'invalid')
            counts[cat]+=1
            if cat=='held':unique.add(word)
            samples.append([word,cat])
        rows.append(dict(order=order,nll=nll/count,correct=correct,denominator=count,counts={c:counts[c] for c in ['copy','held','invalid','empty','truncated']},unique_held=len(unique),samples=samples[:40],contexts=len(tables[order])))
    return dict(mode=mode,seed=seed,train=train,held=held,vocab=vocab,rows=rows)
def main():
    data=dict(roots=ROOTS,joins=JOINS,tails=TAILS,runs=[run(mode,seed) for mode in ['random','pair'] for seed in SEEDS])
    Path('results.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
    for mode in ['random','pair']:
        print(mode)
        for d in range(7):
            rows=[x['rows'][d] for x in data['runs'] if x['mode']==mode]
            print(d, f"{sum(x['nll'] for x in rows)/3:.4f}", {k:sum(x['counts'][k] for x in rows) for k in rows[0]['counts']}, 'unique held', [x['unique_held'] for x in rows])
if __name__=='__main__':main()
