'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),C=require('./model.js'),f=require('./fixtures.json');
let checks=0;function eq(a,b){assert.deepEqual(a,b);checks++}
for(let x of f.single)eq(C.classify(x.claims,x.truth),x.state);
for(let x of f.cases){let v=C.review(x.source,x.truth);eq(v.slots.map(s=>s.state),x.states);eq(v.slots.map(s=>s.duplicates),x.duplicates);eq(v.errors.length,0);}
let counts={};const subsets=d=>Array.from({length:32},(_,i)=>d.filter((_,j)=>i>>j&1));
const groups=C.fields.map((k,i)=>subsets(C.values[k]).map(x=>C.classify(x,f.truth[i])));
for(let a of groups[0])for(let b of groups[1])for(let c of groups[2])for(let d of groups[3]){let q=[a,b,c,d],key=[q.filter(s=>s!=='missing').length,q.filter(s=>s==='exact').length,q.filter(s=>s==='conflict').length].join('/');counts[key]=(counts[key]||0)+1;}
eq(counts,f.joint);
const sources=C.cases.map(c=>C.review(c.draft,c.truth));
eq(sources.map(v=>[v.present,v.exact,v.clean]),[[4,4,true],[4,1,false],[3,2,false],[4,3,false],[4,4,true]]);
eq(sources[4].slots[2].duplicates,1);
let truth=C.cases[0].truth, base=C.cases[0].draft;
for(let bad of ['bad=Ivy','author=ivy','author=Ivy extra','author: Ivy','permission=Ivy','publisher=','author=Ivy=Ivy','__proto__=Ivy']){let v=C.review(base+'\n'+bad,truth);eq(v.errors.length,1);eq(v.exact,4);eq(v.clean,false)}
eq(C.review(base.replaceAll('\n','\r\n'),truth).clean,true);
eq(C.review('author=?\nauthor=Ivy',truth).slots[0].state,'conflict');
eq(C.review('author=none',truth).slots[0].state,'wrong');
eq(C.review('author=?',truth).slots[0].state,'uncertain');
eq(C.review('',truth).slots[0].state,'missing');
let modelChecks=checks;
// Run the exact inline scripts through a small DOM-event mock.
const html=fs.readFileSync('desk.html','utf8'),scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]);
class Element{constructor(){this.children=[];this.hidden=false;this.value='';this.textContent='';this.className='';this.listeners={};}
 appendChild(x){this.children.push(x)}append(...args){this.children.push(...args)}replaceChildren(...args){this.children=args}
 addEventListener(e,fn){this.listeners[e]=fn}fire(e){this.listeners[e]();}
}
const ids=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(x=>[x[1],new Element()]));
vm.runInNewContext(scripts.join('\n'),{document:{getElementById:id=>ids[id],createElement:()=>new Element()}});
eq(ids.case.children.length,5);
for(let i=0;i<5;i++){ids.case.value=String(i);ids.case.fire('change');eq(ids.title.textContent,C.cases[i].title);eq(ids.draft.value,C.cases[i].draft);eq(ids.result.hidden,true);
 ids.check.fire('click');eq(ids.result.hidden,false);eq(ids.exact.textContent,sources[i].exact+'/4');eq(ids.present.textContent,sources[i].present+'/4');eq(ids.slots.children.length,4);
 for(let j=0;j<4;j++)eq(ids.slots.children[j].className,'slot '+sources[i].slots[j].state);
 ids.clear.fire('click');eq(ids.draft.value,'');eq(ids.result.hidden,true);ids.check.fire('click');eq(ids.exact.textContent,'0/4');eq(ids.present.textContent,'0/4');
 ids.reset.fire('click');eq(ids.draft.value,C.cases[i].draft);eq(ids.result.hidden,true);
 ids.draft.value=C.cases[i].draft+'\npermission=???';ids.draft.fire('input');eq(ids.result.hidden,true);ids.check.fire('click');eq(ids.errors.textContent.includes('Invalid line(s)'),true);
}
console.log({joint:Object.values(counts).reduce((a,b)=>a+b,0),modelChecks,mockChecks:checks-modelChecks,caseScores:sources.map(v=>[v.present,v.exact])});
