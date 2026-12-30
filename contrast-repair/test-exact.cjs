"use strict";
const C=require("./core"),assert=require("node:assert/strict"),{performance}=require("node:perf_hooks");
const chan=Array.from({length:256},(_,v)=>v/255<=.04045?v/255/12.92:Math.pow((v/255+.055)/1.055,2.4));
const lum=([r,g,b])=>.2126*chan[r]+.7152*chan[g]+.0722*chan[b];
// Exhaustive independent oracle; visits every opaque sRGB code, not binary search.
function brute(fg,bgs,goal){
 const f=C.parse(fg),bg=bgs.map(x=>lum(C.parse(x)));let best=null,d=Infinity;
 for(let r=0;r<256;r++)for(let g=0;g<256;g++)for(let b=0;b<256;b++){
  const L=.2126*chan[r]+.7152*chan[g]+.0722*chan[b];
  if(!bg.every(y=>(Math.max(L,y)+.05)/(Math.min(L,y)+.05)>=goal))continue;
  const q=(r-f[0])**2+(g-f[1])**2+(b-f[2])**2;
  if(q<d){d=q;best=C.hex([r,g,b])}
 }
 return {color:best,d};
}
const cases=[
 ["#8ecf8e",["#000000","#fbfbfb"],4.5],
 ["#777777",["#ffffff"],4.5],["#647d87",["#18343e","#254956","#335765"],4.5],
 ["#707675",["#151f21","#f4efdf","#63675d"],7],["#ffffff",["#000000","#ffffff"],4.5],
 ["#ff001d",["#ffe994"],7],["#1269a7",["#ffffff","#000000"],4.5],
 ["#123456",["#abcdef"],3],["#123456",["#ffffff"],21],
 ["#a19030",["#222222","#eeeeee"],3],["#aa7755",["#787878"],4.5],
 ["#0f9faa",["#114522","#fabdeb"],4.5],["#bd75d7",["#1e0059","#ffffd6"],3]
];
let totals={cases:0,colors:0,improved:0,rampMiss:0,impossible:0,ms:0};
for(const [f,b,g] of cases){
 const t=performance.now(),o=C.exactSearch(f,b,g);totals.ms+=performance.now()-t;
 const expected=brute(f,b,g);assert.equal(o.best?.color??null,expected.color);assert.equal(o.best?.distance2??Infinity,expected.d);
 if(o.best&&(!o.rampBest||o.best.distance2<o.rampBest.distance2))totals.improved++;
 if(o.best&&!o.rampBest)totals.rampMiss++;
 if(!o.best)totals.impossible++;
 totals.cases++;totals.colors+=16777216;
 console.log(f,b.join(","),g,"ramp",o.rampBest?.color??"none","exact",o.best?.color??"none",o.best?.distance2??"-");
}
console.log(JSON.stringify(totals));
