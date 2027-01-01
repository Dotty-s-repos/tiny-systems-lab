'use strict';
const assert=require('node:assert/strict'),{matches,counts,mount}=require('./filter.js');
const data=require('./stops.json');
const districts=['',...new Set(data.map(r=>r.district))];
const states=['','read','solo','joint'];
function element(value=''){return {value,hidden:false,textContent:'',events:{},addEventListener(e,fn){this.events[e]=fn},focus(){this.focused=true}}}
const ids=Object.fromEntries(['query','district','status','summary','empty','reset','controls'].map(x=>[x,element()]));
const groups=districts.slice(1).map(d=>({dataset:{district:d},hidden:false,rows:data.filter(r=>r.district===d).map(r=>({...element(),dataset:{status:r.status},textContent:r.name+' '+r.note+' '+({read:'Observed',solo:'Solo activity',joint:'Cooperated'}[r.status]),expected:r})),querySelectorAll(){return this.rows}}));
const doc={getElementById:id=>ids[id],querySelectorAll:()=>groups};
mount(doc);
assert.equal(ids.controls.hidden,false);
let expectedCount=0;
const all=groups.flatMap(g=>g.rows);
for(const district of districts)for(const status of states)for(const query of ['', 'coffee','route','kestrel','not-a-place-zz','  LIGHT  puzzle ','Akai\'s','cooperated']){
 ids.query.value=query;ids.district.value=district;ids.status.value=status;ids.query.events.input();
 const words=query.toLowerCase().trim().split(/\s+/).filter(Boolean);
 const expected=data.filter(r=>(!district||district===r.district)&&(!status||status===r.status)&&words.every(w=>(r.name+' '+r.note+' '+r.district+' '+({read:'Observed',solo:'Solo activity',joint:'Cooperated'}[r.status])).toLowerCase().replaceAll('’',"'").includes(w)));
 assert.deepEqual(all.filter(x=>!x.hidden).map(x=>x.expected.name),expected.map(x=>x.name));
 for(const g of groups)assert.equal(g.hidden,!g.rows.some(r=>!r.hidden));
 assert.equal(ids.empty.hidden,expected.length!==0);
 assert.ok(ids.summary.textContent.startsWith(expected.length+' of 15 stops'));
 const n=counts(expected);assert.equal(n.read+n.solo+n.joint,n.total);
 expectedCount++;
}
ids.reset.events.click(); assert.equal(ids.query.value,'');assert.equal(ids.status.value,'');assert.equal(ids.district.value,'');assert.ok(ids.query.focused);assert.equal(all.filter(r=>!r.hidden).length,15);assert.equal(ids.empty.hidden,true);
assert.ok(matches({district:'X',status:'read',text:'Café'}, {district:'',status:'',query:'cafe'}));
console.log(expectedCount+' filter-state combinations and reset/focus mock passed');
