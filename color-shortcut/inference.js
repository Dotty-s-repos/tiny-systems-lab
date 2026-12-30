"use strict";
function pixels(g,label,color){
 if(!Array.isArray(g)||g.length!==4||!g.every(Number.isInteger)||g[0]<3||g[0]>8||g[1]<3||g[1]>8||g[2]<4||g[2]>6||g[3]<1||g[3]>2||![0,1].includes(label)||![0,1].includes(color))throw new RangeError("Input outside experiment geometry");
 const [x,y,n,t]=g,w=label===0?n:t,h=label===0?t:n,l=x-Math.floor(w/2),top=y-Math.floor(h/2),buf=new Float64Array(288);
 for(let yy=top;yy<top+h;yy++)for(let xx=l;xx<l+w;xx++)buf[(yy*12+xx)*2+color]=1;
 return buf;
}
function predict(params,x){
 const [w,b,v,d]=params,h=Array.from(b);
 for(let i=0;i<x.length;i++)if(x[i])for(let j=0;j<h.length;j++)h[j]+=w[i][j]*x[i];
 const scores=Array.from(d);
 for(let j=0;j<h.length;j++)for(let k=0;k<2;k++)scores[k]+=Math.max(0,h[j])*v[j][k];
 const max=Math.max(...scores),e=scores.map(z=>Math.exp(z-max)),tot=e[0]+e[1],probabilities=e.map(z=>z/tot);
 return {label:probabilities[1]>probabilities[0]?1:0,probabilities};
}
