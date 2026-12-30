const assert=require("node:assert/strict"),d=require("./experiment.json"),M=require("./model.js");
let checks=0;const check=(v)=>{assert(v);checks++};
const seen=new Set;
for(const [kind,rows] of Object.entries(d.rows)){
 for(const [s,q] of rows){
  const k=s.join(",")+"/"+q;check(!seen.has(k));seen.add(k);
  check(M.split(d,s)===kind);check(M.split(d,s.slice().reverse())===kind);
  for(let i=0;i<8;i++)check(M.split(d,s.map(x=>(x+i)%8))===kind);
 }
}
check(d.rows.train.length===1968&&d.rows.held.length===400&&d.rows.long.length===1520);
for(const m of d.models){
 check(m.weights[0].slice(32,48).every(r=>r.every(x=>x===0)));
 for(const [kind,rows] of Object.entries(d.rows)){
  let count=0,loss=0,by={};
  for(const [s,q] of rows){
   const y=q?s.at(-1):s[0], p=M.predict(d,s,q,m.mode,m.seed),c=M.argmax(p)===y,l=-Math.log(p[y]);
   check(p.length===8&&p.every(v=>v>0&&v<=1));check(Math.abs(p.reduce((a,b)=>a+b,0)-1)<1e-12);
   count+=Number(c);loss+=l;
   by[s.length]??=[[0,0,0],[0,0,0]];
   by[s.length][q][0]+=Number(c);by[s.length][q][1]++;by[s.length][q][2]+=l;
   if(kind==="long"&&m.mode==="absolute"){
    const t=s.slice();t[t.length-1]=(t.at(-1)+1)%8;
    check(JSON.stringify(M.predict(d,t,q,m.mode,m.seed))===JSON.stringify(p));
   }
  }
  const v=m.scores[kind];check(count===v.correct);check(rows.length===v.total);check(Math.abs(loss/rows.length-v.loss)<1e-11);
  for(const [l,qs] of Object.entries(by))for(let q=0;q<2;q++){check(qs[q][0]===v.lengths[l][q][0]&&qs[q][1]===v.lengths[l][q][1]);check(Math.abs(qs[q][2]/qs[q][1]-v.lengths[l][q][2])<1e-11);}
 }
}
console.log(checks+" independent JS split, probability, metric and invisible-slot invariance checks");
