(function(root){
'use strict';
const sign=x=>x>1e-10?1:x< -1e-10?-1:0;
function predict(m,c,mask=0,mode='observe'){
 if(!Number.isInteger(mask)||mask<0||mask>7||!['observe','zero','oracle'].includes(mode))throw Error('Invalid experiment');
 const v=c.votes.map((x,i)=>(mask&(1<<i))?0:x),shortcut=mode==='zero'?0:mode==='oracle'?c.target:c.shortcut;
 const input=[...v,shortcut,1],terms=input.map((x,i)=>x*m.weights[i]);
 const logit=terms.reduce((a,b)=>a+b,0),p=1/(1+Math.exp(-logit));
 return {input,terms,logit,p,pred:sign(logit)};
}
function stats(m,cases,mask=0,mode='observe'){
 const groups={all:{correct:0,wrong:0,tie:0,n:0},aligned:{correct:0,wrong:0,tie:0,n:0},conflict:{correct:0,wrong:0,tie:0,n:0}};
 for(const c of cases){
  const v=predict(m,c,mask,mode),result=v.pred===0?'tie':v.pred===c.target?'correct':'wrong';
  for(const k of ['all',c.shortcut===c.target?'aligned':'conflict']){groups[k].n++;groups[k][result]++;}
 }
 return groups;
}
const api={predict,stats};if(typeof module==='object')module.exports=api;else root.Vote=api;
})(globalThis);
