'use strict';
function linear(x,w,b){return b.map((v,j)=>x.reduce((z,xi,i)=>z+xi*w[i][j],v))}
function softmax(v){let max=Math.max(...v),e=v.map(x=>Math.exp(x-max)),z=e.reduce((a,b)=>a+b,0);return e.map(x=>x/z)}
function infer(w,x){let h=linear(x,w[0],w[1]).map(Math.tanh);return {task:softmax(linear(h,w[2],w[3])),style:softmax(linear(h,w[4],w[5]))}}
function argmax(x){return x.indexOf(Math.max(...x))}
function metrics(w,test){let c={n:0,task:0,style:0,agreeN:0,agreeTask:0,conflictN:0,conflictTask:0,highStyle:0,highStyleWrongTask:0,highCorrectStyleWrongTask:0,meanStyleConfidence:0,meanTaskConfidence:0};
 for(let i=0;i<test.x.length;i++){let p=infer(w,test.x[i]),tc=argmax(p.task)===test.task[i],sc=argmax(p.style)===test.style[i],hc=Math.max(...p.style)>=.95;c.n++;c.task+=tc;c.style+=sc;c[test.agree[i]?'agreeN':'conflictN']++;c[test.agree[i]?'agreeTask':'conflictTask']+=tc;c.highStyle+=hc;c.highStyleWrongTask+=hc&&!tc;c.highCorrectStyleWrongTask+=hc&&sc&&!tc;c.meanStyleConfidence+=Math.max(...p.style);c.meanTaskConfidence+=Math.max(...p.task)}
 c.meanStyleConfidence/=c.n;c.meanTaskConfidence/=c.n;return c}
function counterfactual(x){return x.map((v,i)=>i===2?v-2*Math.sign(v):v)}
if(typeof module==='object')module.exports={linear,softmax,infer,argmax,metrics,counterfactual};
