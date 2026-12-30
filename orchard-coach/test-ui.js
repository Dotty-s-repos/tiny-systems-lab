const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),C=require('./coach'),MODELS=require('./models'),RESULTS=require('./results'),SPLIT=require('./split');
let checks=0;const eq=(a,b)=>{assert.deepEqual(a,b);checks++}
const ids=[...fs.readFileSync('template.html','utf8').matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
eq(new Set(ids).size,ids.length);
let focus;
class E{constructor(id){this.id=id;this.events={};this.value='';this.innerHTML='';this.textContent='';this.disabled=false}addEventListener(k,f){this.events[k]=f}focus(){assert(!this.disabled);focus=this.id}}
const e=Object.fromEntries(ids.map(id=>[id,new E(id)]));
vm.runInNewContext(fs.readFileSync('ui.js','utf8'),{Coach:C,MODELS,RESULTS,SPLIT,document:{getElementById:id=>{if(!e[id])throw Error(id);return e[id]}}});
function click(id){if(!e[id].disabled){e[id].focus();e[id].events.click()}}
function base(b){b.forEach((x,i)=>{e['base'+i].value=''+x;e['base'+i].events.change()})}
eq(e.split.textContent,'Actual Orchard holdout');eq(e.reference.textContent,'Best attainable total from this prefix: 47 points.');
eq(e.summary.innerHTML.includes('54/54'),true);eq(e.summary.innerHTML.includes('2145/2160'),true);
const row=e.rollouts.innerHTML.match(/<tr>[\s\S]*?<\/tr>/g);eq(row.length,6);
eq(row[0].includes('<td>39</td><td class="loss">8</td>'),true);
eq(row[5].includes('<td>47</td><td>0</td>'),true);
click('shortcase');eq(e.split.textContent,'Synthetic holdout');eq(e.prefix.textContent,'No gestures yet');
click('seedcase');eq(e.split.textContent,'Actual Orchard holdout');
for(const b of C.orchardVectors()){
 base(b);
 for(const p of C.paths(3)){
  click('clear');let prior=[];
  for(const a of p){click('a'+a);prior.push(a);const q=C.exact(b,prior);eq(e.reference.textContent,'Best attainable total from this prefix: '+(C.score(b,prior)+Math.max(...q))+' points.');}
  eq(e.prefix.textContent,p.map(a=>C.actions[a]).join(' → '));eq(e.score.textContent,C.score(b,p)+' points earned · 1 gesture left');
  eq(e.choices.innerHTML.match(/<tr(?: class="highlight")?>/g).length,3);
  const q=C.exact(b,p),best=Math.max(...q);eq((e.choices.innerHTML.match(/class="highlight"/g)||[]).length,q.filter(v=>v===best).length);
  click('a'+C.argmax(q));eq(e.a0.disabled,true);eq(focus,'undo');eq(e.reference.textContent,'Phrase complete. Final score '+(C.score(b,p)+best)+'. Undo or clear to explore more.');
  click('undo');eq(e.a0.disabled,false);
 }
}
click('clear');eq(focus,'a0');eq(e.undo.disabled,true);
const b=C.vectors(SPLIT.train_groups)[0];base(b);eq(e.split.textContent,'Training family');
console.log(checks+' mock UI assertions passed');
