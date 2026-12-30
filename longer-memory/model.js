(function(root){
"use strict";
function predict(d,s,q,mode,seed){
 const n=d.words.length,max=d.max;
 if(s.length<2||s.length>max||s.some(v=>!Number.isInteger(v)||v<0||v>=n)||![0,1].includes(q))throw Error("Invalid prompt");
 const m=d.models.find(m=>m.mode===mode&&m.seed===seed);
 if(!m)throw Error("Invalid predictor");
 const [a,b,c,e]=m.weights, slots=mode==="boundary"&&q===1?s.slice().reverse():s;
 const active=slots.map((v,i)=>i*n+v).concat(max*n+q);
 const h=b.map((v,j)=>Math.max(0,active.reduce((sum,i)=>sum+a[i][j],v)));
 const log=e.map((v,j)=>h.reduce((sum,x,i)=>sum+x*c[i][j],v));
 const mx=Math.max(...log),ex=log.map(v=>Math.exp(v-mx)),z=ex.reduce((x,y)=>x+y,0);
 return ex.map(v=>v/z);
}
const argmax=p=>p.indexOf(Math.max(...p));
function norm(s,n){return s.map(v=>(v-s[0]+n)%n).join(",");}
function canon(s,n){let a=norm(s,n),b=norm(s.slice().reverse(),n);return a<b?a:b;}
function split(d,s){
 const g=d.groups[String(s.length)], k=canon(s,d.words.length);
 for(const [type,keys] of Object.entries(g))if(keys.some(v=>v.join(",")===k))return type;
 return s.length>4?"other-long":"other-short";
}
const api={predict,argmax,canon,split};if(typeof module!=="undefined")module.exports=api;else root.BoundaryCopy=api;
})(globalThis);
