const A=require('node:assert/strict'),F=require('./model'),rows=require('./places.json'),oracle=require('./oracle.json'),vm=require('node:vm'),fs=require('node:fs');
let n=0;const eq=(a,b)=>{A.deepEqual(a,b);n++};
const index=Object.fromEntries(rows.map(r=>[r.id,r]));
for(const c of oracle){
 eq(F.keys(c.q),c.keys);
 eq(F.search(rows,c.q,c.wide,c.region).map(({row,hit:h})=>[row.id,h.tier,h.source,h.mode,h.match,h.matchedKey]),c.results)
}
eq(F.keys('q\u0301'),['q']);eq(F.keys('Μάϊος'),['μάϊος']);eq(F.keys('Møra'),['mora','moera']);eq(F.literal('E\u0301lara'),'élara');
eq(F.search(rows,'Mora',false).map(x=>x.row.id),['mora']);eq(F.search(rows,'Mora',true).map(x=>x.row.id),['mora','moera','moerasund']);
class E{constructor(){this.children=[];this.attrs={};this.events={};this.value='';this._text=''}
 set textContent(x){this._text=String(x);this.children=[]}get textContent(){return this._text+this.children.map(e=>e.textContent).join('')}
 append(...xs){this.children.push(...xs)}setAttribute(k,v){this.attrs[k]=v}addEventListener(k,f){this.events[k]=f}click(){this.events.click?.({})}focus(){doc.activeElement=this}}
const ids=['query','literal','wide','region','clear','examples','keys','summary','warning','results'],els=Object.fromEntries(ids.map(id=>[id,new E()]));els.region.value='All';
const doc={createElement:()=>new E(),getElementById:x=>els[x]},ctx=vm.createContext({document:doc});
for(const[,v]of fs.readFileSync('desk.html','utf8').matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(v,ctx);
function renderCase(c){
 els.query.value=c.q;els.region.value=c.region;els[c.wide?'wide':'literal'].click();
 eq(els.summary.textContent, c.results.length+' '+(c.results.length===1?'result':'results')+' of '+rows.length+' places · '+(c.wide?'Expanded':'Literal')+' · '+c.region);
 eq(els.warning.hidden,c.results.filter(r=>r[4]==='equal').length<2);
 eq(els.literal.attrs['aria-pressed'],String(!c.wide));eq(els.wide.attrs['aria-pressed'],String(c.wide));
 if(!c.results.length){eq(els.results.textContent.startsWith('No matching places'),true);return}
 eq(els.results.children.length,c.results.length);
 for(let j=0;j<c.results.length;j++){
  const r=c.results[j],a=els.results.children[j];eq(a.children[0].children[0].textContent,index[r[0]].name);eq(a.children[0].children[1].textContent.includes(' · '+r[0]),true);
  eq(a.children[1].textContent,r[3]+(r[4]==='all'?'':' · '+r[4]));
 }
}
for(const c of oracle)renderCase(c);
els.clear.click();eq(els.query.value,'');eq(els.region.value,'All');eq(doc.activeElement,els.query);eq(els.results.children.length,18);
els.examples.children[0].click();eq(els.query.value,'Mora');eq(doc.activeElement,els.query);eq(els.warning.hidden,false);
els.literal.click();eq(els.warning.hidden,true);eq(els.results.children.length,1);
console.log(n+' model/DOM-mock assertions passed across '+oracle.length+' cases')
