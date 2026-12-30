(function(root){
'use strict';
const actions=['Hoot','Hop','Bow'],values=[1,2,3,4,5,6,8,9,10,12,15];
const argmax=x=>x.indexOf(Math.max(...x));
function goodBase(b){return Array.isArray(b)&&b.length===3&&b.every(v=>values.includes(v))}
function goodPrefix(p){return Array.isArray(p)&&p.length<=4&&p.every(a=>Number.isInteger(a)&&a>=0&&a<3)}
function reward(b,p,a){return (p.at(-1)===a?Math.floor(b[a]/2):b[a])+(!p.includes(a)?3:0)}
function score(b,p){return p.reduce((s,a,i)=>s+reward(b,p.slice(0,i),a),0)}
function paths(left){if(!left)return [[]];return [0,1,2].flatMap(a=>paths(left-1).map(p=>[a,...p]))}
function exact(b,p){
 if(!goodBase(b)||!goodPrefix(p))throw Error('Invalid input');
 if(p.length===4)return [];
 const initial=score(b,p);
 return [0,1,2].map(a=>Math.max(...paths(3-p.length).map(t=>score(b,[...p,a,...t])-initial)));
}
function greedy(b,p){return [0,1,2].map(a=>reward(b,p,a))}
function twoStep(b,p){return greedy(b,p).map((g,a)=>g+(p.length<3?Math.max(...greedy(b,[...p,a])):0))}
function features(b,p){return [...b.map(v=>v/15),...[0,1,2,3].map(a=>Number((p.at(-1)??3)===a)),...[0,1,2].map(a=>Number(p.includes(a))),(4-p.length)/4]}
function infer(model,b,p){
 const [w,z,u,c]=model.weights,x=features(b,p);
 const h=z.map((v,j)=>Math.max(0,v+x.reduce((s,v,i)=>s+v*w[i][j],0)));
 return c.map((v,j)=>60*(v+h.reduce((s,h,i)=>s+h*u[i][j],0)));
}
function rollout(b,p,policy){
 const initial=score(b,p);let q=p.slice();
 while(q.length<4)q.push(argmax(policy(b,q)));
 return {path:q,added:score(b,q)-initial,total:score(b,q)};
}
function permutations(t){return [...new Map([t,[t[0],t[2],t[1]],[t[1],t[0],t[2]],[t[1],t[2],t[0]],[t[2],t[0],t[1]],[t[2],t[1],t[0]]].map(v=>[v.join(','),v])).values()]}
function vectors(groups){return groups.flatMap(permutations)}
function orchardVectors(){
 const out=new Map();
 for(let a=1;a<=5;a++)for(let b=1;b<=5;b++)for(let c=1;c<=5;c++)if(a+b+c===8){
 for(const w of [[3,2,1],[1,3,2],[2,1,3]]){const v=[a*w[0],b*w[1],c*w[2]];out.set(v.join(','),v)}
 }
 return [...out.values()]
}
const api={actions,values,argmax,goodBase,goodPrefix,reward,score,paths,exact,greedy,twoStep,features,infer,rollout,vectors,orchardVectors};
if(typeof module==='object')module.exports=api;else root.Coach=api;
})(typeof globalThis!=='undefined'?globalThis:this);
