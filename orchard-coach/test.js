const assert=require('node:assert/strict'),C=require('./coach'),models=require('./models'),r=require('./results'),split=require('./split');
let checks=0;const eq=(a,b)=>{assert.deepEqual(a,b);checks++};const near=(a,b)=>{assert(Math.abs(a-b)<1e-9,[a,b]);checks++};
const group=v=>v.slice().sort((a,b)=>a-b).join(',');
const training=new Set(split.train_groups.map(group)),test=new Set(split.test_groups.map(group)),orchard=new Set(split.orchard_groups.map(group));
for(const t of test)eq(training.has(t),false);
for(const t of orchard){eq(training.has(t),false);eq(test.has(t),false)}
eq(models.map(m=>m.seed),r.runs.map(m=>m.seed));
for(const m of models)eq(m.weights.flat(Infinity).length,483);
const prefixes=[...Array(4).keys()].flatMap(n=>C.paths(n));
const sets={synthetic_holdout:C.vectors(split.test_groups),orchard_holdout:C.orchardVectors()};
const audits={};
for(const [key,vectors] of Object.entries(sets)){
 eq(vectors.length,key==='orchard_holdout'?54:245);eq(new Set(vectors.map(v=>v.join(','))).size,vectors.length);
 let policies=[['greedy',C.greedy,r.baselines[key].greedy,r.baselines[key].greedy_rollout],['two_step',C.twoStep,r.baselines[key].two_step,r.baselines[key].two_step_rollout],...models.map((m,i)=>['seed'+m.seed,(b,p)=>C.infer(m,b,p),r.runs[i][key],r.runs[i][key+'_rollout']])];
 audits[key]={};
 const stats=Object.fromEntries(policies.map(([n])=>[n,{good:0,loss:0,worst:0,full:0,fullLoss:0,fullWorst:0}]));
 for(const b of vectors){
  for(const p of prefixes){
   const q=C.exact(b,p),max=Math.max(...q);
   for(const [name,policy] of policies){
    const s=stats[name],estimate=policy(b,p);
    eq(estimate.length,3);assert(estimate.every(Number.isFinite));checks++;
    const loss=max-q[C.argmax(estimate)];
    s.good+=Number(loss===0);s.loss+=loss;s.worst=Math.max(s.worst,loss);
   }
  }
  for(const [name,policy] of policies){
   let s=stats[name],run=C.rollout(b,[],policy),loss=Math.max(...C.exact(b,[]))-run.total;
   s.full+=Number(loss===0);s.fullLoss+=loss;s.fullWorst=Math.max(s.fullWorst,loss);
  }
 }
 for(const [name,_,expected,full] of policies){
  const s=stats[name],n=vectors.length*prefixes.length;
  eq(n,expected.n);eq(s.good,expected.optimal);near(s.loss/n,expected.mean_regret);eq(s.worst,expected.worst_regret);
  eq(s.full,full.optimal);near(s.fullLoss/vectors.length,full.mean_regret);eq(s.fullWorst,full.worst_regret);
 }
 audits[key]=stats;
}
console.log(checks+' independent JS checks passed',JSON.stringify(audits));
