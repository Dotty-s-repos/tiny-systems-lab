(function(root){
function encode(a,b,mode){
 if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>9||b>9)throw Error("Digits must be 0–9");
 if(mode==="onehot")return Array.from({length:20},(_,i)=>i===a||i===b+10?1:0);
 if(mode==="thermometer")return Array.from({length:20},(_,i)=>i<10?+(i<a):+(i-10<b));
 throw Error("Unknown encoding");
}
function dense(x,w,b,activation){return b.map((v,j)=>activation(x.reduce((s,q,i)=>s+q*w[i][j],v)))}
function infer(run,a,b){
 const x=encode(a,b,run.mode),[w1,b1,w2,b2]=run.weights;
 const h=dense(x,w1,b1,Math.tanh),logits=dense(h,w2,b2,v=>v);
 return run.objective==="categorical"?logits.indexOf(Math.max(...logits)):logits.filter(v=>v>=0).length;
}
function score(run,indices){
 let exact=0,carry=0,abs=0;
 for(const idx of indices){const a=Math.floor(idx/10),b=idx%10,v=infer(run,a,b);exact+=+(v===a+b);carry+=+((v>=10)===(a+b>=10));abs+=Math.abs(v-a-b)}
 return {exact,carry,abs,n:indices.length};
}
function caseStatus(data,a,b){return data.testIndices.includes(a*10+b)?"Held-out pair":"Training pair"}
const api={encode,dense,infer,score,caseStatus};
if(typeof module!=="undefined")module.exports=api;else root.NumberSteps=api;
})(typeof globalThis!=="undefined"?globalThis:this);
