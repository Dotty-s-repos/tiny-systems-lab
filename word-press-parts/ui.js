'use strict';
const $=id=>document.getElementById(id),data=JSON.parse($('data').textContent);
const names={independent:'Independent parts',pair1:'Pair +1',pair12:'Pair +12',word1:'Whole word +1'};
function el(tag,text,attrs={}){const x=document.createElement(tag);x.textContent=text;for(const [k,v] of Object.entries(attrs))x.setAttribute(k,v);return x}
function render(){
 const mode=$('mode').value,seed=+$('seed').value,kind=$('model').value,filter=$('filter').value;
 const runs=data.filter(x=>x.mode===mode),run=runs.find(x=>x.seed===seed),m=run.models.find(x=>x.kind===kind),held=new Set(run.held);
 $('summary').replaceChildren();
 for(const spec of [{order:2,name:'Context 2 (prior)'},{order:6,name:'Context 6 (prior)'},...Object.entries(names).map(([kind,name])=>({kind,name}))]){
  const list=runs.map(x=>spec.kind?x.models.find(t=>t.kind===spec.kind):x.baseline.find(t=>t.order===spec.order));
  const sum=f=>list.reduce((s,r)=>s+f(r),0),tr=el('tr','',spec.kind===kind?{'aria-current':'true'}:{});
  tr.append(el('th',spec.name,{scope:'row'}));[ (sum(r=>r.nll)/3).toFixed(4),sum(r=>r.counts.held),sum(r=>r.counts.copy),sum(r=>r.counts.invalid+r.counts.empty+r.counts.truncated)].forEach(x=>tr.append(el('td',String(x))));
  $('summary').append(tr);
 }
 $('stats').textContent='Exact unseen probability: '+(100*m.held_mass).toFixed(2)+'% · observed '+m.counts.held+'/1000 · distinct held '+m.unique_held+'/72 · loss '+m.nll.toFixed(4)+' nats/character.';
 const roots=[...new Set(run.train.map(w=>w.slice(0,3)))].sort(),tails=[...new Set(run.train.map(w=>w.slice(4)))].sort();
 $('grid').replaceChildren();const head=el('tr','');head.append(el('th','Root / tail',{scope:'col'}));tails.forEach(t=>head.append(el('th',t,{scope:'col'})));$('grid').append(head);
 roots.forEach(r=>{const tr=el('tr','');tr.append(el('th',r,{scope:'row'}));tails.forEach(t=>{const entries=m.prob.filter(([w])=>w.startsWith(r)&&w.endsWith(t)),h=entries.filter(([w])=>held.has(w)).length,p=entries.reduce((s,[w,n,d])=>s+n/d,0),td=el('td',(100*p).toFixed(3)+'%',h===3?{class:'missing'}:{});td.append(el('span',h+'/3 held',{class:'mini'}));tr.append(td)});$('grid').append(tr)});
 $('samples').replaceChildren();const list=m.samples.filter(x=>filter==='all'||x[1]===filter);
 list.forEach(([w,k])=>$('samples').append(el('li',w+' · '+(k==='held'?'held out':'copy'),{class:k})));$('count').textContent=list.length+' of the first 40 shown.';
}
['mode','seed','model','filter'].forEach(id=>$(id).addEventListener('change',render));render();
