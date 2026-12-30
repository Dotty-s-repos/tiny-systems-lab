const assert=require('node:assert/strict'),M=require('./model.js'),d=require('./results.json');
let n=0,check=(a,b)=>{assert.deepEqual(a,b);n++};
check(d.trainIndices.length,68);check(d.testIndices.length,32);check(new Set([...d.trainIndices,...d.testIndices]).size,100);
for(let i=0;i<100;i++){let a=Math.floor(i/10),b=i%10;check(d.orderedPairs[i],[a,b]);check(d.testIndices.includes(i),d.testIndices.includes(b*10+a));check(M.caseStatus(d,a,b),d.testIndices.includes(i)?'Held-out pair':'Training pair');check(M.encode(a,b,'onehot').reduce((s,v)=>s+v,0),2);check(M.encode(a,b,'thermometer').reduce((s,v)=>s+v,0),a+b)}
for(const r of d.runs){check(r.weights.flat(Infinity).length,1299);for(let i=0;i<100;i++)check(M.infer(r,Math.floor(i/10),i%10),r.prediction[i]);for(const [indices,stats] of [[d.trainIndices,r.train],[d.testIndices,r.heldout],[d.testIndices.filter(i=>Math.floor(i/10)+i%10>=10),r.heldoutCarry],[d.testIndices.filter(i=>Math.floor(i/10)+i%10<10),r.heldoutNoCarry]]){const got=M.score(r,indices);check([got.exact,got.carry,got.n],[stats.correct,stats.carry_correct,stats.n])}}
check(d.runs.length,12);
console.log(n+' independent JS inference, split and aggregate checks passed');
