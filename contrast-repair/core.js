"use strict";
const ContrastBench=(()=>{
 const parse=s=>{if(typeof s!=="string"||!/^#[\da-f]{6}$/i.test(s))throw Error("Use a six-digit hex color, e.g. #204060.");return [1,3,5].map(i=>parseInt(s.slice(i,i+2),16))};
 const hex=a=>"#"+a.map(n=>n.toString(16).padStart(2,"0")).join("");
 const channel=n=>{const x=n/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4};
 const luminance=a=>.2126*channel(a[0])+.7152*channel(a[1])+.0722*channel(a[2]);
 const ratio=(a,b)=>{let x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
 const dist=(a,b)=>a.reduce((s,x,i)=>s+(x-b[i])**2,0);
 const blend=(a,goal,n)=>a.map(x=>Math.round((x*(255-n)+goal*n)/255));
 function measure(fg,bgs,goal){
  if(!Array.isArray(bgs)||!bgs.length||bgs.length>8||!Number.isFinite(goal)||goal<1||goal>21)throw Error("Choose 1–8 backgrounds and a ratio from 1 to 21.");
  let f=parse(fg),bs=bgs.map(parse),ratios=bs.map(b=>ratio(f,b));
  return {fg:hex(f),bgs:bs.map(hex),goal,ratios,worst:Math.min(...ratios),passes:ratios.every(x=>x>=goal)}
 }
 function search(fg,bgs,goal){
  const original=measure(fg,bgs,goal),f=parse(fg),bs=bgs.map(parse);
  const candidate=(end)=>{for(let n=0;n<=255;n++){let a=blend(f,end,n),values=bs.map(b=>ratio(a,b));if(values.every(r=>r>=goal))return {color:hex(a),ratios:values,worst:Math.min(...values),steps:n,distance2:dist(f,a),direction:end?"lighten":"darken"};}return null};
  const dark=candidate(0),light=candidate(255);
  const best=[dark,light].filter(Boolean).sort((a,b)=>a.distance2-b.distance2||a.steps-b.steps||a.direction.localeCompare(b.direction))[0]||null;
  return {original,dark,light,best};
 }
 // For fixed R,G, luminance is strictly increasing with B.
 // Passing blues for any surface are a union of a lower and an upper interval.
 // Intersect these intervals, then choose the integer closest to the original B.
 // Compare across all R,G pairs; squared R,G distance bounds any remaining candidate.
 const table=Array.from({length:256},(_,i)=>channel(i));
 const rTerm=table.map(v=>.2126*v),gTerm=table.map(v=>.7152*v),bTerm=table.map(v=>.0722*v);
 function exactSearch(fg,bgs,goal){
  const result=search(fg,bgs,goal),{original}=result,f=parse(fg),bgL=bgs.map(c=>luminance(parse(c)));
  if(original.passes)return {...result,rampBest:result.best,best:{...result.best,direction:"unchanged"}};
  let winner=result.best?parse(result.best.color):null, bound=result.best?.distance2??Infinity;
  let pairs=0;
  for(let r=0;r<256;r++){
   let rd=(r-f[0])**2;if(rd>bound)continue;
   for(let g=0;g<256;g++){
    let base=rd+(g-f[1])**2;if(base>bound)continue;
    pairs++;
    const rg=rTerm[r]+gTerm[g],l=b=>rg+bTerm[b];
    let intervals=[[0,255]];
    for(const bg of bgL){
     // Binary search on the direct unrounded comparison rather than a rounded ratio
     // or a transformed threshold that could change a boundary in floating point.
     const dark=b=>l(b)<=bg&&(bg+.05)/(l(b)+.05)>=goal;
     const light=b=>l(b)>=bg&&(l(b)+.05)/(bg+.05)>=goal;
     let lo=-1,hi=256;
     while(hi-lo>1){let m=(lo+hi)>>1;if(dark(m))lo=m;else hi=m}
     const lastDark=lo;
     lo=-1;hi=256;
     while(hi-lo>1){let m=(lo+hi)>>1;if(light(m))hi=m;else lo=m}
     const firstLight=hi;
     const next=[];
     for(const [a,b] of intervals){
      if(a<=Math.min(b,lastDark))next.push([a,Math.min(b,lastDark)]);
      if(Math.max(a,firstLight)<=b)next.push([Math.max(a,firstLight),b]);
     }
     intervals=next;
     if(!intervals.length)break;
    }
    for(const [a,b] of intervals){
     let blue=Math.min(b,Math.max(a,f[2])),d=base+(blue-f[2])**2;
     const x=[r,g,blue];
     if(d<bound||d===bound&&(!winner||r<winner[0]||r===winner[0]&&(g<winner[1]||g===winner[1]&&blue<winner[2]))){
      winner=x;bound=d;
     }
    }
   }
  }
  let best=null;
  if(winner){const m=measure(hex(winner),bgs,goal);if(!m.passes)throw Error("Exact candidate failed recheck.");
   best={color:m.fg,ratios:m.ratios,worst:m.worst,distance2:bound,direction:"closest RGB code"};}
  return {...result,rampBest:result.best,best,pairs};
 }
 return {parse,hex,channel,luminance,ratio,dist,blend,measure,search,exactSearch};
})();
if(typeof module!=="undefined")module.exports=ContrastBench;
