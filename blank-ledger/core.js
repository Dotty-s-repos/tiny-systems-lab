'use strict';
const states=['pending','withheld','na'];
function valid(value){return (Number.isSafeInteger(value)&&value>=0&&value<=5)||states.includes(value)}
function numeric(v){return Number.isSafeInteger(v)}
function summarize(values){
 if(!Array.isArray(values)||!values.length||values.some(v=>!valid(v)))throw Error('Invalid cell');
 let recorded=0,known=0,zero=0,pending=0,withheld=0,na=0;
 for(const v of values)if(numeric(v)){known++;recorded+=v;if(v===0)zero++}else if(v==='pending')pending++;else if(v==='withheld')withheld++;else na++;
 const applicable=values.length-na,complete=pending+withheld===0;
 return {recorded,known,zero,pending,withheld,na,applicable,complete,total:complete?recorded:null};
}
function compare(a,b){
 if(!Array.isArray(a)||!Array.isArray(b)||a.length!==b.length)throw Error('Different rows');
 const left=summarize(a),right=summarize(b);let shared=0,first=0,second=0;
 const sameScope=a.every((v,i)=>(v==='na')===(b[i]==='na'));
 for(let i=0;i<a.length;i++)if(numeric(a[i])&&numeric(b[i])){shared++;first+=a[i];second+=b[i]}
 return {left,right,sameScope,paired:{rows:shared,first,second,change:shared?second-first:null},allChange:sameScope&&left.complete&&right.complete?right.total-left.total:null};
}
if(typeof module!=='undefined')module.exports={valid,summarize,compare};
