(function(root){
"use strict";
const CTX=24, MAX=200000, QUOTE=1000, DISPLAY=40;
function inspect(s){if(typeof s!=="string"||s.length>MAX)throw Error("Text must be at most 200,000 UTF-16 code units.");let chars=Array.from(s),offsets=[0];for(const ch of chars)offsets.push(offsets.at(-1)+ch.length);return {s,chars,offsets,map:new Map(offsets.map((v,i)=>[v,i]))};}
function create(text,start,end){
 let d=inspect(text),a=d.map.get(start),b=d.map.get(end);
 if(a===undefined||b===undefined||b<=a||b-a>QUOTE||!text.slice(start,end).trim())throw Error("Select 1–1,000 nonblank Unicode characters without splitting a character.");
 return {version:1,quote:d.chars.slice(a,b).join(""),before:d.chars.slice(Math.max(0,a-CTX),a).join(""),after:d.chars.slice(b,b+CTX).join(""),startBoundary:a<CTX,endBoundary:d.chars.length-b<CTX};
}
function valid(a){
 if(!a||a.version!==1||typeof a.quote!=="string"||!a.quote.trim()||Array.from(a.quote).length>QUOTE||typeof a.before!=="string"||Array.from(a.before).length>CTX||typeof a.after!=="string"||Array.from(a.after).length>CTX||typeof a.startBoundary!=="boolean"||typeof a.endBoundary!=="boolean")throw Error("Invalid version-1 anchor.");
 if(a.startBoundary!==(Array.from(a.before).length<CTX)||a.endBoundary!==(Array.from(a.after).length<CTX))throw Error("Anchor boundary flags do not match context lengths.");
 return {version:1,quote:a.quote,before:a.before,after:a.after,startBoundary:a.startBoundary,endBoundary:a.endBoundary};
}
function resolve(text,anchor){
 const a=valid(anchor),d=inspect(text),pre=Array.from(a.before),post=Array.from(a.after);
 let results=[],count=0,fullCount=0,only=null,fullMatch=null;
 for(let j=text.indexOf(a.quote);j>=0;j=text.indexOf(a.quote,j+1)){
  let i=d.map.get(j),end=j+a.quote.length,k=d.map.get(end);
  if(i===undefined||k===undefined)continue;
  let left=0,right=0;
  while(left<pre.length&&i-left>0&&pre[pre.length-1-left]===d.chars[i-1-left])left++;
  while(right<post.length&&k+right<d.chars.length&&post[right]===d.chars[k+right])right++;
  let full=left===pre.length&&right===post.length&&(!a.startBoundary||i===pre.length)&&(!a.endBoundary||d.chars.length-k===post.length);
  let item={start:j,end,position:i,before:left,after:right,full,preview:d.chars.slice(Math.max(0,i-25),Math.min(d.chars.length,k+25)).join("")};
  count++;only=item;if(full){fullCount++;fullMatch=item;}
  if(results.length<DISPLAY)results.push(item);
 }
 const status=count===0?"missing":count===1?"unique":fullCount===1?"context":"ambiguous";
 const suggested=status==="unique"?only:status==="context"?fullMatch:null;
 if(suggested&&!results.some(r=>r.start===suggested.start)){results[results.length-1]=suggested;}
 return {status,count,fullCount,results,suggested};
}
const api={create,valid,resolve,CTX,MAX,QUOTE,DISPLAY};if(typeof module!=="undefined")module.exports=api;else root.QuoteAnchor=api;
})(globalThis);
