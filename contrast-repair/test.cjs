"use strict";
const C=require('./core'),assert=require('node:assert/strict');
const black=[0,0,0],white=[255,255,255];assert.equal(C.ratio(black,white),21);assert.equal(C.ratio(black,black),1);
assert.ok(C.ratio([119,119,119],white)<4.5);assert.ok(C.ratio([118,118,118],white)>4.5);
const refChan=n=>n/255<=.04045?n/(255*12.92):((n/255+.055)/1.055)**2.4;
const refLum=a=>a.map(refChan).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0);
const refRatio=(a,b)=>(Math.max(refLum(a),refLum(b))+.05)/(Math.min(refLum(a),refLum(b))+.05);
let grayscale=0;for(let i=0;i<256;i++)for(let j=0;j<256;j++){const a=[i,i,i],b=[j,j,j];assert.ok(Math.abs(C.ratio(a,b)-refRatio(a,b))<1e-12);grayscale++;}
let seed=4203;function u8(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>24}function color(){return [u8(),u8(),u8()]}
let samples=0,impossible=0,passed=0,repaired=0,checked=0;
for(let i=0;i<1000;i++){
 const f=color(),bgs=Array.from({length:1+i%4},color),threshold=[3,4.5,7][i%3],out=C.search(C.hex(f),bgs.map(C.hex),threshold);
 let candidates=[];
 for(const end of [0,255]){
  const viable=[];
  for(let k=0;k<256;k++){
   // Independent interpolation written as source + signed delta.
   const x=f.map(v=>Math.floor(v+(end-v)*k/255+.5));const ratios=bgs.map(b=>refRatio(x,b));checked++;
   if(ratios.every(r=>r>=threshold))viable.push({x,k,d:x.reduce((s,v,j)=>s+(v-f[j])**2,0)});
  }
  const expected=viable[0],actual=end?out.light:out.dark;
  assert.equal(Boolean(actual),Boolean(expected));
  if(expected){assert.equal(actual.color,C.hex(expected.x));assert.equal(actual.steps,expected.k);assert.ok(actual.ratios.every(x=>x>=threshold));candidates.push(expected)}
 }
 if(!candidates.length){assert.equal(out.best,null);impossible++}
 else{
  let min=Math.min(...candidates.map(x=>x.d));assert.equal(out.best.distance2,min);
  if(out.original.passes){assert.equal(min,0);passed++}else repaired++;
 }
 samples++;
}
assert.equal(C.search("#777777",["#000000","#ffffff"],7).best,null);
assert.equal(C.search("#777777",["#ffffff"],4.5).best.color,"#767676");
for(let x of ["#ffff","blue","#12345x",null])assert.throws(()=>C.parse(x));
for(let x of [0,22,NaN,Infinity])assert.throws(()=>C.measure("#000000",["#ffffff"],x));
let chat=C.measure("#ecebe6",["#201f1c"],4.5).worst;
console.log(JSON.stringify({grayscale,samples,checked,impossible,passed,repaired,chatDark:chat}));
