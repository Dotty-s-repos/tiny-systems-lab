'use strict';
const Spiral=(()=>{
 function forward(p,x,y){
  const h1=p[1].map((b,j)=>Math.tanh(b+x*p[0][0][j]+y*p[0][1][j]));
  const h2=p[3].map((b,j)=>Math.tanh(h1.reduce((s,v,i)=>s+v*p[2][i][j],b)));
  return h2.reduce((s,v,i)=>s+v*p[4][i][0],p[5][0])
 }
 const cls=(p,x,y)=>Number(forward(p,x,y)>=0);
 const pct=(v,n)=>(100*v/n).toFixed(1)+'%';
 function tally(data,r){
  let train=0,test=0,gap=0,outside=0,noisy=0,noisyGap=0,p=r.weights;
  data.trainPoints[r.split].forEach(([x,y,c])=>{train+=Number(cls(p,x,y)===c)});
  data.testPoints.forEach(([x,y,c,g],i)=>{
   const correct=Number(cls(p,x,y)===c),[a,b]=data.noisyPoints[i],j=Number(cls(p,a,b)===c);
   test+=correct;gap+=g?correct:0;outside+=g?0:correct;noisy+=j;noisyGap+=g?j:0
  });return {train,test,gap,outside,noisy,noisyGap}
 }
 function average(data,split,key){let r=data.runs.filter(x=>x.split===split);return r.reduce((s,x)=>s+x[key],0)/r.length}
 return {forward,cls,pct,tally,average}
})();
if(typeof module!=='undefined')module.exports=Spiral;
