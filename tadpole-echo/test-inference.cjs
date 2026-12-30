const assert=require('node:assert/strict'),C=require('./inference'),w=require('./weights.json'),oracle=require('./oracle.json'),report=require('./report.json'),audit=require('./audit.json');
let maxError=0,all=0,held=0,correct=0,heldCorrect=0;
const list=new Set(report.held.map(x=>x.join(',')));
for(const x of oracle){
 const o=C.predict(w,x.mode,x.notes);
 assert.deepEqual(C.target(x.mode,x.notes),x.target);
 for(let i=0;i<3;i++)for(let n=0;n<6;n++){let d=Math.abs(o[i].probs[n]-x.probs[i][n]);maxError=Math.max(maxError,d);assert(d<1e-12)}
 const actual=o.map(v=>v.note),right=actual.every((v,i)=>v===x.target[i]);
 all++;if(right)correct++;if(list.has(x.notes.join(','))){held++;if(right)heldCorrect++}
}
assert.equal(all,648);assert.equal(held,162);assert.equal(heldCorrect,160);assert.equal(correct,646);
for(const bad of [[-1,[0,0,0]],[0,[6,0,0]],[1,[1,2]],["copy",[1,2,3]]])assert.throws(()=>C.predict(w,...bad));
console.log({all,correct,held,heldCorrect,maxError});
