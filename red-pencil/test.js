const C=require('./model.js'),f=require('./fixtures.json'),vm=require('vm'),fs=require('fs'),assert=require('assert').strict;let checks=0;
function eq(a,b){assert.deepEqual(a,b);checks++}
for(let x of f.subsets){let seq=x.inds.map(i=>f.events[i]);eq(C.reduce(seq),x.truth);eq(C.reduce(seq.slice().reverse()),x.truth);eq(C.naive(seq),x.quick)}
function* perm(xs){if(!xs.length){yield [];return}for(let i=0;i<xs.length;i++){let r=xs.slice();let a=r.splice(i,1)[0];for(let p of perm(r))yield [a,...p]}}
let counter={};for(let order of perm(f.events.map((_,i)=>i))){let xs=order.map(i=>f.events[i]);eq(C.reduce(xs),f.full);let k=C.naive(xs).join('/');counter[k]=(counter[k]||0)+1}
eq(counter,f.outcomes);
let invalid=[null,{id:'A',op:'add',field:'ink',value:'coral'},{id:'a',op:'add',field:'ink',value:'green'},{id:'b',op:'withdraw',target:'!'},{id:'c',op:'x'}];eq(C.reduce(invalid).invalid,5);
let known=C.cards.map(c=>C.reduce(c.events));eq(known.map(r=>r.slots.map(s=>s.values.join('/')||'blank')),[['coral','A'],['violet','C'],['moss','B'],['violet','A/C'],['coral','B']]);eq(known[4].collisions,['a']);eq(known[4].pending,['z']);eq(known[2].slots[0].ids,['b']);eq(known[0].slots[0].ids,['d']);
for(let c of C.cards)for(let order of perm(c.events.map((_,i)=>i)))eq(C.reduce(order.map(i=>c.events[i])),C.reduce(c.events));
let modelChecks=checks;
const html=fs.readFileSync('desk.html','utf8'),scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]);
class Element{constructor(){this.children=[];this.value='';this.textContent='';this.className='';this.listeners={};this.disabled=false}appendChild(e){this.children.push(e)}replaceChildren(...e){this.children=e}addEventListener(n,f){this.listeners[n]=f}fire(n){this.listeners[n]()}}
let d=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(x=>[x[1],new Element()]));vm.runInNewContext(scripts.join('\n'),{document:{getElementById:id=>d[id],createElement:()=>new Element()}});
eq(d.case.children.length,5);
for(let [i,c] of C.cards.entries()){d.case.value=i;d.case.fire('change');for(let mode of ['orig','reverse','shuf']){d[mode].fire('click');eq(d.step.value,0);eq(d.back.disabled,true);let order=mode==='orig'?c.events.map((_,j)=>j):mode==='reverse'?c.events.map((_,j)=>j).reverse():c.order;for(let n=0;n<=order.length;n++){let eventList=order.slice(0,n).map(j=>c.events[j]),r=C.reduce(eventList),q=C.naive(eventList);eq(d.progress.textContent,n+' / '+order.length+' envelopes received');eq(d.keeper.children.map(e=>e.textContent),r.slots.map(s=>s.field+': '+(s.values.join(' / ')||'(blank)')+' · '+s.kind+(s.ids.length?' · slips '+s.ids.join(', '):'')));eq(d.quick.children.map(e=>e.textContent),q.map((v,j)=>C.fields[j]+': '+v));if(n<order.length)d.next.fire('click')}
eq(d.all.disabled,true);d.back.fire('click');eq(d.step.value,order.length-1);d.step.value='1';d.step.fire('input');eq(d.step.value,1);d.all.fire('click');eq(d.step.value,order.length);
}}
console.log({permutations:Object.values(counter).reduce((a,b)=>a+b,0),modelChecks,mockChecks:checks-modelChecks,quickOutcomes:counter,final:known.map(r=>r.slots.map(s=>s.values))})
