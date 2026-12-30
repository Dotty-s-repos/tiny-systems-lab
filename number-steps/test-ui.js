const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/desk.html','utf8'),scripts=[...html.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
assert.equal(scripts.length,3);
const d=JSON.parse(scripts[0]);const elems={};
for(const id of ['data','summaries','case','model-score','matrix','mode','objective','seed','a','b'])elems[id]={id,value:'',textContent:'',innerHTML:'',handlers:{},addEventListener(s,f){this.handlers[s]=f;}};
elems.data.textContent=scripts[0];elems.mode.value='onehot';elems.objective.value='categorical';elems.seed.value='13';
const ctx=vm.createContext({document:{getElementById(id){return elems[id]}}});
vm.runInContext(scripts[1],ctx);vm.runInContext(scripts[2],ctx);
let n=0;const ck=(a,b)=>{assert.deepEqual(a,b);n++};
ck((elems.summaries.innerHTML.match(/<article/g)||[]).length,4);
function inspect(r,a,b){
 const k=a*10+b,expected=r.prediction[k],e=elems.case.innerHTML;
 ck(e.includes('<strong>'+expected+'</strong>'),true);ck(e.includes(a+' + '+b+' = '+(a+b)),true);
 ck(e.includes(d.testIndices.includes(k)?'Held-out pair':'Training pair'),true);
 ck(e.includes('Reverse order: '+r.prediction[b*10+a]),true);
 ck((elems.matrix.innerHTML.match(/<td /g)||[]).length,100);
 ck((elems.matrix.innerHTML.match(/class="[^"]* hold[^"]*"/g)||[]).length,32);
 ck((elems.matrix.innerHTML.match(/class="[^"]* sel"/g)||[]).length,1);
 ck(elems['model-score'].textContent.includes('Held out: '+r.heldout.correct+' / 32 exact'),true);
}
for(const r of d.runs){
 elems.mode.value=r.mode;elems.objective.value=r.objective;elems.seed.value=String(r.seed);
 for(const [a,b] of [[3,7],[7,3],[0,0],[9,9]]){
  elems.a.value=String(a);elems.b.value=String(b);elems.b.handlers.change();inspect(r,a,b)
 }
}
for(let i=0;i<100;i++){
 elems.a.value=String(Math.floor(i/10));elems.b.value=String(i%10);elems.a.handlers.change();
 inspect(d.runs.at(-1),Math.floor(i/10),i%10);
}
console.log(n+' mock UI evidence checks passed (not Chrome).');
