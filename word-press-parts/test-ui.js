const a=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),html=fs.readFileSync('desk.html','utf8'),raw=html.match(/id="data">([\s\S]*?)<\/script>/)[1],data=JSON.parse(raw);
class E{constructor(){this.children=[];this.attrs={};this.events={}}append(e){this.children.push(e)}replaceChildren(){this.children=[]}setAttribute(k,v){this.attrs[k]=v}addEventListener(k,v){this.events[k]=v}}
const e=Object.fromEntries(['data','mode','seed','model','filter','summary','stats','grid','samples','count'].map(k=>[k,new E()]));
e.data.textContent=raw;e.mode.value='random';e.seed.value='13';e.model.value='independent';e.filter.value='all';
vm.runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document:{getElementById:k=>e[k],createElement:()=>new E()}});
let n=0;function eq(x,y){a.deepEqual(x,y);n++}
for(const r of data)for(const m of r.models)for(const f of ['all','copy','held']){
 e.mode.value=r.mode;e.seed.value=r.seed.toString();e.model.value=m.kind;e.filter.value=f;e.filter.events.change();
 eq(e.summary.children.length,6);eq(e.summary.children.filter(x=>x.attrs['aria-current']==='true').length,1);
 const runset=data.filter(x=>x.mode===r.mode),i=r.models.indexOf(m),line=e.summary.children[2+i].children;
 eq(line[1].textContent,(runset.reduce((s,x)=>s+x.models[i].nll,0)/3).toFixed(4));eq(line[2].textContent,String(runset.reduce((s,x)=>s+x.models[i].counts.held,0)));
 eq(e.grid.children.length,13);const roots=[...new Set(r.train.map(x=>x.slice(0,3)))].sort(),tails=[...new Set(r.train.map(x=>x.slice(4)))].sort();
 for(let j=0;j<12;j++)for(let k=0;k<8;k++){
  const cell=e.grid.children[j+1].children[k+1],ps=m.prob.filter(x=>x[0].slice(0,3)===roots[j]&&x[0].slice(4)===tails[k]);
  const hold=ps.filter(x=>r.held.includes(x[0])).length;
  eq(cell.textContent,(100*ps.reduce((s,[w,n,d])=>s+n/d,0)).toFixed(3)+'%');eq(cell.children[0].textContent,hold+'/3 held');eq(cell.attrs.class==='missing',hold===3);
 }
 const s=m.samples.filter(x=>f==='all'||f===x[1]);eq(e.samples.children.length,s.length);eq(e.samples.children.map(x=>x.attrs.class),s.map(x=>x[1]));eq(e.stats.textContent.includes((100*m.held_mass).toFixed(2)+'%'),true);
}
console.log(n+' inline mock UI tests passed')
