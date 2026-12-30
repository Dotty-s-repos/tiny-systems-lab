const assert=require("node:assert/strict"), fs=require("node:fs"), M=require("./model.js"), d=require("./experiment.json");
let checks=0;
function check(v,m){assert(v,m);checks++;}
const n=d.words.length, key=r=>r.join(","), trainKeys=new Set(d.train.map(key)), testKeys=new Set(d.test.map(key));
check(trainKeys.size===80&&testKeys.size===32);
for(let a=0;a<n;a++)for(let b=0;b<n;b++)if(a!==b)for(let q=0;q<2;q++){
 const k=key([a,b,q]);check(trainKeys.has(k)!==testKeys.has(k));
 check(testKeys.has(k)===M.isHeld(a,b,n));
 check(testKeys.has(k)===testKeys.has(key([b,a,q])));
}
for(const model of [...d.models,...d.baselines]){
 const mode=model.mode||(model.n===1?"query":"last");
 for(const split of ["train","test"]){
  let correct=0,first=0,second=0,loss=0;
  for(let i=0;i<d[split].length;i++){
   const [a,b,q]=d[split][i], y=q===0?a:b;
   const p=M.predict(d,a,b,q,mode,model.seed);
   check(p.length===n);check(Math.abs(p.reduce((s,v)=>s+v,0)-1)<1e-12);
   check(p.every(v=>v>0&&v<=1));
   if(model.mode)for(let j=0;j<n;j++)check(Math.abs(p[j]-model[split+"Prob"][i][j])<1e-11);
   if(mode==="pooled")check(JSON.stringify(p)===JSON.stringify(M.predict(d,b,a,q,mode,model.seed)));
   loss-=Math.log(p[y]);
   if(M.argmax(p)===y){correct++;if(q===0)first++;else second++;}
  }
  check(correct===model[split].correct);
  check(first===model[split].first&&second===model[split].second);
  check(Math.abs(loss/d[split].length-model[split].loss)<1e-11);
  if(mode==="pooled")check(correct===d[split].length/2);
 }
}
for(const bad of [[0,0,0],[-1,0,0],[0,8,0],[0,1,2],[0,1,.5]])assert.throws(()=>M.predict(d,...bad,"ordered",13));
console.log(checks+" independent split/forward/probability/metric checks passed; invalid prompts rejected");
