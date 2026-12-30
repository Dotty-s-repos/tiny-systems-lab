(function(root){
"use strict";
function features(a,b,q,n,mode){
 const x=new Array(2*n+2).fill(0);
 if(mode==="ordered") {x[a]=1;x[n+b]=1;}
 else {x[a]+=.5;x[b]+=.5;x[n+a]+=.5;x[n+b]+=.5;}
 x[2*n+q]=1;return x;
}
function predict(data,a,b,q,name,seed){
 const n=data.words.length;
 if(![a,b,q].every(Number.isInteger)||a<0||a>=n||b<0||b>=n||a===b||q<0||q>1)throw Error("Invalid pair or query");
 if(name==="query"||name==="last"){
  const c=Array(n).fill(1);
  for(const [l,r,t] of data.train)if(t===q&&(name==="query"||r===b))c[t===0?l:r]++;
  const total=c.reduce((s,e)=>s+e,0);return c.map(v=>v/total);
 }
 const m=data.models.find(m=>m.mode===name&&m.seed===seed);
 if(!m)throw Error("Unknown model");
 const [w1,b1,w2,b2]=m.weights;
 const x=features(a,b,q,n,name);
 const h=b1.map((v,j)=>Math.max(0,v+x.reduce((s,e,i)=>s+e*w1[i][j],0)));
 const logits=b2.map((v,j)=>v+h.reduce((s,e,i)=>s+e*w2[i][j],0));
 const mx=Math.max(...logits), exp=logits.map(v=>Math.exp(v-mx)), sum=exp.reduce((s,e)=>s+e,0);
 return exp.map(v=>v/sum);
}
function argmax(p){return p.indexOf(Math.max(...p));}
function isHeld(a,b,n){const d=(a-b+n)%n;return d===1||d===n-1;}
const api={predict,argmax,isHeld}; if(typeof module!=="undefined")module.exports=api;else root.OrderMemory=api;
})(globalThis);
