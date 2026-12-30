"use strict";
const EchoModel=(()=>{
 const names=["C4","D4","E4","G4","A4","C5"];
 const modes=["Copy","Reverse","Mirror"];
 const noteLabels=["C4","D4","E4","G4","A4","C5"];
 function target(mode,notes){check(mode,notes);const [a,b,c]=notes;return [[a,b,c],[c,b,a],[5-a,5-b,5-c]][mode]}
 function check(mode,notes){if(!Number.isInteger(mode)||mode<0||mode>2||!Array.isArray(notes)||notes.length!==3||notes.some(n=>!Number.isInteger(n)||n<0||n>5))throw Error("Choose one rule and three note indices 0–5.")}
 function predict(weights,mode,notes){
  check(mode,notes);let h=Array(48).fill(0),results=[];
  const tokens=[6+mode,...notes,9,10,11];
  for(let t=0;t<tokens.length;t++){
   const token=tokens[t],next=[];
   for(let j=0;j<48;j++){let sum=weights.E[token][j]+weights.b[j];for(let k=0;k<48;k++)sum+=h[k]*weights.R[k][j];next.push(Math.tanh(sum))}
   h=next;
   if(t>=4){
    let logits=Array.from({length:6},(_,j)=>{let s=weights.c[j];for(let k=0;k<48;k++)s+=h[k]*weights.O[k][j];return s});
    const max=Math.max(...logits),e=logits.map(x=>Math.exp(x-max)),den=e.reduce((a,b)=>a+b,0);
    let probs=e.map(x=>x/den),pred=logits.indexOf(max);
    results.push({note:pred,probs});
   }
  }
  return results;
 }
 return {predict,target,names,modes,noteLabels};
})();
if(typeof module!=="undefined")module.exports=EchoModel;
