const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const html=fs.readFileSync('desk.html','utf8'),data=JSON.parse(html.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/)[1]);
const js=html.match(/<script>([\s\S]*?)<\/script>/)[1];
class El{constructor(){this.children=[];this.value='';this.textContent='';this.dataset={};this.attrs={};this.style={};this.events={}}append(x){this.children.push(x)}replaceChildren(){this.children=[]}setAttribute(k,v){this.attrs[k]=v}addEventListener(k,f){this.events[k]=f}}
const els=Object.fromEntries(['data','mode','seed','order','category','split','train','held','comparison','metrics','bar','counts','samples','sample-note'].map(id=>[id,new El()]));
els.data.textContent=JSON.stringify(data);els.mode.value='random';els.seed.value='13';els.order.value='2';els.category.value='all';
vm.runInNewContext(js,{document:{getElementById:id=>els[id],createElement:()=>new El()}});
let n=0;
function check(a,b){assert.deepEqual(a,b);n++}
for(const run of data.runs)for(const row of run.rows)for(const cat of ['all','copy','held','invalid','empty','truncated']){
  els.mode.value=run.mode;els.seed.value=String(run.seed);els.order.value=String(row.order);els.category.value=cat;
  els.category.events.change();
  check(els.train.textContent,run.train.join(' · '));check(els.held.textContent,run.held.join(' · '));
  check(els.comparison.children.length,7);
  check(els.comparison.children.filter(x=>x.attrs['aria-current']==='true').length,1);
  check(els.comparison.children[row.order].attrs['aria-current'],'true');
  for(let d=0;d<7;d++){
    const rs=data.runs.filter(x=>x.mode===run.mode).map(x=>x.rows[d]), t=els.comparison.children[d].children;
    check(t[0].textContent,String(d));check(t[1].textContent,(rs.reduce((s,x)=>s+x.nll,0)/3).toFixed(4));
    check(t[2].textContent,(100*rs.reduce((s,x)=>s+x.correct,0)/rs.reduce((s,x)=>s+x.denominator,0)).toFixed(1)+'%');
    for(const [i,c] of ['copy','held','invalid','empty','truncated'].entries())check(t[3+i].textContent,String(rs.reduce((s,x)=>s+x.counts[c],0)));
  }
  const expected=row.samples.filter(x=>cat==='all'||x[1]===cat);
  check(els.samples.children.map(x=>x.dataset.cat),expected.map(x=>x[1]));
  check(els.samples.children.length,expected.length);check(els.metrics.textContent.includes(row.nll.toFixed(4)),true);
  check(els.metrics.textContent.includes(row.unique_held+' distinct'),true);
  check(els.bar.children.map(x=>x.style.width),Object.values(row.counts).map(x=>(x/10)+'%'));
}
console.log(n+' actual-inline-script mock UI checks passed');
