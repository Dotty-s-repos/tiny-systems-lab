const fs=require('fs'),a=require('node:assert/strict'),vm=require('vm'),crypto=require('crypto'),{compare,summarize,valid}=require('./core');
const opts=[0,1,5,'pending','withheld','na'],ref=JSON.parse(fs.readFileSync('reference.json')),seeded=JSON.parse(fs.readFileSync('seeded.json'));
let n=0;const eq=(x,y)=>{a.deepEqual(x,y);n++};
const digest=crypto.createHash('sha256'),counts={cases:0,exact_comparable:0,not_comparable:0,paired_empty:0};
function test(a,b){const r=compare(a,b);digest.update(JSON.stringify([a,b,r])+'\n');counts.cases++;counts[r.allChange===null?'not_comparable':'exact_comparable']++;if(!r.paired.rows)counts.paired_empty++}
for(let i=0;i<6**6;i++){let q=i,v=Array(6);for(let j=5;j>=0;j--){v[j]=opts[q%6];q=Math.floor(q/6)}test(v.slice(0,3),v.slice(3))}
seeded.forEach(([x,y])=>test(x,y));
eq({...counts,digest:digest.digest('hex')},ref);
for(const v of [null,undefined,NaN,-1,6,0.5,'0','',{},[]]){eq(valid(v),false);a.throws(()=>summarize([v]));n++}
a.throws(()=>compare([0],[]));n++;a.throws(()=>summarize([]));n++;
const P=JSON.parse(fs.readFileSync('presets.json'));
eq(P.map(p=>compare(p.a,p.b).allChange),[null,1,null]);
eq(P.map(p=>compare(p.a,p.b).paired.change),[-2,1,-1]);
eq(P.map(p=>compare(p.a,p.b).left.recorded),[6,7,7]);eq(P.map(p=>compare(p.a,p.b).right.recorded),[8,8,10]);
console.log(counts.cases+' independent digest-verified cases plus '+n+' direct assertions');
const html=fs.readFileSync('desk.html','utf8');
class E{constructor(){this.children=[];this.value='';this.textContent='';this.attrs={};this.events={}}append(x){this.children.push(x)}replaceChildren(...x){this.children=x}setAttribute(k,v){this.attrs[k]=v}addEventListener(k,v){this.events[k]=v}focus(){}}
const e=Object.fromEntries(['preset-data','presets','scope','ledger','reset','left-total','right-total','left-info','right-info','paired','paired-info','warning','wrong','question','answers','check','feedback'].map(k=>[k,new E()]));
e['preset-data'].textContent=html.match(/id="preset-data">([\s\S]*?)<\/script>/)[1];
vm.runInNewContext([...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]).join('\n'),{document:{getElementById:k=>e[k],createElement:()=>new E()}});
let start=n;
for(let i=0;i<P.length;i++){
 e.presets.children[i].events.click();
 const p=P[i],model=compare(p.a,p.b);
 eq(e.ledger.children.length,6);
 eq(e['left-total'].textContent,(model.left.complete?'Complete total: ':'Recorded subtotal: ')+model.left.recorded);
 eq(e['right-total'].textContent,(model.right.complete?'Complete total: ':'Recorded subtotal: ')+model.right.recorded);
 e.check.events.click();eq(e.feedback.textContent,'Choose a conclusion first.');
 e.answers.children[(p.correct+1)%3+1].children[0].events.change();e.check.events.click();eq(e.feedback.textContent.startsWith('Not quite.'),true);
 e.answers.children[p.correct+1].children[0].events.change();e.check.events.click();eq(e.feedback.textContent.startsWith('Correct.'),true);
 // All cells and options checked against independent core result, reset after each.
 for(let row=0;row<6;row++)for(let col=0;col<2;col++)for(const v of [0,1,2,3,4,5,'pending','withheld','na']){
  const sel=e.ledger.children[row].children[col+1].children[0];sel.value=String(v);sel.events.change();
  const aa=p.a.slice(),bb=p.b.slice();(col?bb:aa)[row]=v;const rr=compare(aa,bb);
  eq(e['left-total'].textContent,(rr.left.complete?'Complete total: ':'Recorded subtotal: ')+rr.left.recorded);
  eq(e['right-total'].textContent,(rr.right.complete?'Complete total: ':'Recorded subtotal: ')+rr.right.recorded);
  eq(e.check.disabled,v!==(col?p.b:p.a)[row]);
  eq(e.paired.textContent,rr.paired.rows?rr.paired.first+' → '+rr.paired.second:'No shared observed rows');
  e.reset.events.click();
 }
}
console.log((n-start)+' actual-inline mock UI assertions');
