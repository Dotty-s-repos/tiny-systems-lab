'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const model=require('./model.js'),data=require('./catalog.json');
let checks=0;
const eq=(a,b)=>{assert.deepStrictEqual(a,b);checks++;};
const ok=a=>{assert.ok(a);checks++;};
function reference(query,date,entry,order){
 const words=query.toLowerCase().split(/\s+/).filter(Boolean);
 let result=[];
 for(const row of data.projects){
  if(date&&row.date!==date)continue;
  if(entry==='entry'&&row.entries.length===0)continue;
  if(entry==='source'&&row.entries.length>0)continue;
  const parts=[row.title,row.project].concat(row.entries.map(e=>e.title+' '+e.path));
  let matched=true;for(const word of words)if(!parts.join(' ').toLowerCase().includes(word))matched=false;
  if(matched)result.push(row);
 }
 // Independent multi-key stable sorting by repeated key sorts.
 result.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 result.sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:0);
 if(order==='oldest')result.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
 if(order==='title')result.sort((a,b)=>a.title.toLowerCase()<b.title.toLowerCase()?-1:a.title.toLowerCase()>b.title.toLowerCase()?1:0);
 if(order==='files')result.sort((a,b)=>b.files-a.files);
 return result;
}
const queries=['','frog','POND','stamp','lantern','  one   two  ','no-results#','contrast repair','tadpole echo','../','<script>',...data.projects.map(p=>p.project)];
for(const q of queries)for(const date of ['',...data.releases.map(r=>r.date)])for(const entry of ['all','entry','source'])for(const order of ['newest','oldest','title','files']){
 const want=reference(q,date,entry,order),got=model.filter(data,q,date,entry,order);
 eq(got.map(p=>p.id),want.map(p=>p.id));
 for(const k of [-1,1,2,20]){
  const state=model.page(got,k);
  const pages=Math.max(1,Math.ceil(want.length/18)),index=Math.max(1,Math.min(pages,k));
  eq([state.index,state.pages,state.total,state.first,state.last],[index,pages,want.length,want.length?(index-1)*18+1:0,Math.min(index*18,want.length)]);
  eq(state.rows.map(p=>p.id),want.slice((index-1)*18,index*18).map(p=>p.id));
 }
}
const dup=model.versionCounts(data.projects);
eq([...dup].filter(x=>x[1]>1).sort(),[['contrast-repair',2],['tadpole-echo',2]]);
eq(data.projects.length,120);
eq(data.projects.reduce((s,p)=>s+p.files,0),1533);
eq(data.projects.every(p=>p.declared_state==='staged'&&!p.published),true);
assert.throws(()=>model.filter(data,'','','oops'));checks++;
assert.throws(()=>model.page([],1,0));checks++;
// Execute the exact HTML inline script in a mock DOM. No live browser claim.
class Node{
  constructor(tag='div'){this.tagName=tag;this.children=[];this.textContent='';this.events={};this.value='';this.disabled=false;this.hidden=false;this.focused=false;this.selected=false;}
  appendChild(x){this.children.push(x);return x;}
  replaceChildren(...x){this.children=x;}
  addEventListener(ev,fn){this.events[ev]=fn;}
  fire(ev){this.events[ev]({target:this});}
  click(){if(!this.disabled)this.fire('click');}
  focus(){this.focused=true;}
  select(){this.selected=true;}
}
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
const elements=Object.fromEntries(ids.map(id=>[id,new Node()]));
elements.entry.value='all';elements.sort.value='newest';
const document={getElementById(id){ok(id in elements);return elements[id]},createElement(tag){return new Node(tag)}};
vm.runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document});
eq(elements.versions.textContent,'120');eq(elements.slugs.textContent,'118');eq(elements.files.textContent,'1,533');eq(elements.bundles.textContent,'7');
eq(elements.date.children.map(x=>x.value),data.releases.map(r=>r.date).reverse());
eq(elements.archives.children.length,7);
function checkUI(q='',date='',entry='all',sort='newest',page=1){
 const expected=model.page(reference(q,date,entry,sort),page);
 eq(elements.cards.children.length,expected.rows.length);
 eq(elements.cards.children.map(e=>e.children[0].children[0].textContent),expected.rows.map(e=>e.title));
 eq(elements.page.textContent,expected.index+' / '+expected.pages);
 eq(elements.empty.hidden,Boolean(expected.total));
 eq(elements.prev.disabled,expected.index===1);eq(elements.next.disabled,expected.index===expected.pages);
}
checkUI();elements.next.click();checkUI('','','all','newest',2);elements.prev.click();checkUI();
elements.query.value='contrast repair';elements.query.fire('input');checkUI('contrast repair');
eq(elements.cards.children.length,2);
for(const card of elements.cards.children){
 const meta=card.children[0].children[1];ok(meta.children.some(e=>e.textContent.includes('2 archived versions')));
 const body=card.children[1],line=body.children[body.children.length-1],inp=line.children[1],button=line.children[2];
 ok(inp.readOnly);ok(inp.value.endsWith('/contrast-repair'));eq(line.children[0].htmlFor,inp.id);
 button.click();ok(inp.selected&&inp.focused);
}
elements.date.value='2026-12-22';elements.date.fire('change');checkUI('contrast repair','2026-12-22');
elements.entry.value='source';elements.entry.fire('change');checkUI('contrast repair','2026-12-22','source');
eq(elements.cards.children.length,0);ok(!elements.empty.hidden);
elements.reset.click();checkUI();ok(elements.query.focused);
elements.sort.value='files';elements.sort.fire('change');checkUI('','','all','files');
elements.sort.value='title';elements.sort.fire('change');checkUI('','','all','title');
elements.query.value='<script>';elements.query.fire('input');checkUI('<script>','','all','title');
console.log(checks.toLocaleString('en-US')+' independent model and actual-inline DOM mock assertions passed');
