const assert=require('node:assert/strict'),M=require('./model.js'),d=require('./results.json');
let n=0,ck=(a,b)=>{assert.deepEqual(a,b);n++};
const sm=(s,metric)=>[0,3,6,9].map(i=>s.runs.slice(i,i+3).reduce((acc,r)=>acc+s.testIndices.filter(k=>{let sum=Math.floor(k/10)+k%10,v=r.prediction[k];return metric==='correct'?v===sum:(v>=10)===(sum>=10)}).length,0));
for(const s of d.splits){for(const metric of ['correct','carry_correct'])ck(M.summary(s,metric),sm(s,metric));for(let k=0;k<100;k++){let a=Math.floor(k/10),b=k%10,rep=M.caseReport(s,a,b);ck(rep.target,a+b);ck(rep.held,s.testIndices.includes(k));ck(rep.predictions.map(r=>r.value),s.runs.map(r=>r.prediction[k]));ck(rep.predictions.map(r=>r.reverse),s.runs.map(r=>r.prediction[b*10+a]));}}
for(const metric of ['correct','carry_correct'])for(const splits of [d.splits,d.splits.slice(1)])ck(M.aggregate(splits,metric),[0,1,2,3].map(i=>splits.reduce((a,s)=>a+sm(s,metric)[i],0)));
ck(M.aggregate(d.splits.slice(1),'correct'),[0,124,1,160]);ck(M.aggregate(d.splits.slice(1),'carry_correct'),[373,436,395,435]);
console.log(n+' JS split, prediction and aggregate checks');
