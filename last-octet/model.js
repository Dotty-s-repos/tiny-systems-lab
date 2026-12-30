'use strict';
const Octet=(()=>{
 const names=['boundary','one left','two left','three left','E0 second','ED second','F0 second','F4 second','invalid'];
 function next(s,b){
  if(!Number.isInteger(b)||b<0||b>255)return 8;
  if(s===0){if(b<128)return 0;if(b>=194&&b<=223)return 1;if(b===224)return 4;if(b===237)return 5;if(b>=225&&b<=239)return 2;if(b===240)return 6;if(b===244)return 7;if(b>=241&&b<=243)return 3;return 8}
  if(s===4)return b>=160&&b<=191?1:8;
  if(s===5)return b>=128&&b<=159?1:8;
  if(s===6)return b>=144&&b<=191?2:8;
  if(s===7)return b>=128&&b<=143?2:8;
  if(s>=1&&s<=3)return b>=128&&b<=191?s-1:8;
  return 8;
 }
 function scan(bytes){let state=0,last=0,error=-1;for(let i=0;i<bytes.length;i++){state=next(state,bytes[i]);if(state===8){error=i;break}if(state===0)last=i+1}return {state,last,error}}
 function allowed(s){return Array.from({length:256},(_,b)=>b).filter(b=>next(s,b)!==8)}
 const memo=new Map([[0,1],[8,0]]);function ways(s){if(memo.has(s))return memo.get(s);let v=allowed(s).reduce((sum,b)=>sum+ways(next(s,b)),0);memo.set(s,v);return v}
 // Precompute pending-state counts via direct transition products, not recursion at UI time.
 const counts=[1,64,4096,262144,2048,2048,196608,65536,0];
 const hex=b=>b.toString(16).toUpperCase().padStart(2,'0');
 function format(bytes){return bytes.map(hex).join(' ')}
 function parse(raw){let t=raw.trim();if(!t)return [];let a=t.split(/\s+/);if(a.some(x=>!/^[0-9a-fA-F]{2}$/.test(x)))throw Error('Write complete two-digit hexadecimal bytes, separated by spaces.');if(a.length>256)throw Error('This desk accepts at most 256 bytes.');return a.map(x=>parseInt(x,16))}
 function label(s){return names[s]}
 return {next,scan,allowed,counts,ways,hex,format,parse,label}
})();
if(typeof module!=='undefined')module.exports=Octet;
