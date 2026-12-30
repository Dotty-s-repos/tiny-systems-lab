const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),M=require('./model.js');
const scripts=[...fs.readFileSync(__dirname+'/desk.html','utf8').matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const d=JSON.parse(scripts[0]);const elems={};
for(const id of ['data','metric','split','a','b','scores','explain','mask','detail'])elems[id]={id,value:'',textContent:'',innerHTML:'',handlers:{},addEventListener(k,f){this.handlers[k]=f}};
elems.data.textContent=scripts[0];elems.metric.value='correct';
const ctx=vm.createContext({document:{getElementById:id=>elems[id]}});vm.runInContext(scripts[1],ctx);vm.runInContext(scripts[2],ctx);
let n=0,ck=(a,b)=>{assert.deepEqual(a,b);n++};
for(let metric of ['correct','carry_correct']){elems.metric.value=metric;elems.metric.handlers.change();for(let v of M.aggregate(d.splits.slice(1),metric))ck(elems.explain.textContent.includes(v+'/480'),true);ck((elems.scores.innerHTML.match(/<tr>/g)||[]).length,9)}
for(const s of d.splits){elems.split.value=String(s.seed);for(let k=0;k<100;k++){const a=Math.floor(k/10),b=k%10,r=M.caseReport(s,a,b);elems.a.value=String(a);elems.b.value=String(b);elems.a.handlers.change();ck((elems.mask.innerHTML.match(/class="test/g)||[]).length,32);ck((elems.mask.innerHTML.match(/class="[^"]* sel"/g)||[]).length,1);ck(elems.detail.innerHTML.includes(a+' + '+b+' = '+(a+b)),true);ck(elems.detail.innerHTML.includes(r.held?'Held-out pair':'Training pair'),true);ck((elems.detail.innerHTML.match(/<tr>/g)||[]).length,13)}}
console.log(n+' mock UI checks');
