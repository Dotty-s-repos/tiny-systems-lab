const assert=require('node:assert/strict'),W=require('./workshop.js');
let checks=0,comparisons=0;
const eq=(a,b)=>{checks++;assert.deepEqual(a,b)},ok=x=>{checks++;assert.ok(x)};
function oracle(rule,p,board){
 const out=[];
 for(let n=0;n<64;n++){
  const x=n%8,y=Math.floor(n/8),a=x-p.x,b=y-p.y,d=rule.distance;
  const good=rule.direction==="diagonally"?Math.abs(a)===d&&Math.abs(b)===d:
    Math.abs(a)+Math.abs(b)===d&&(a===0||b===0);
  if(!good||board[n]===p.side)continue;
  if(rule.mode==="move"&&board.some((v,i)=>{
   const u=i%8-p.x,w=Math.floor(i/8)-p.y,dot=u*a+w*b;
   return v&&u*b===w*a&&dot>0&&dot<a*a+b*b;
  }))continue;
  out.push({x,y,capture:board[n]!==null});
 }
 return out;
}
function verifyReceipt(s,r){
 for(const change of r.changes){
  const b=oracle(r.before,change.piece,s.board),a=oracle(r.after,change.piece,s.board),inSet=(m,set)=>set.some(n=>n.x===m.x&&n.y===m.y);
  eq(change.before,b);eq(change.after,a);eq(change.added,a.filter(m=>!inSet(m,b)));eq(change.removed,b.filter(m=>!inSet(m,a)));eq(change.unchanged,a.filter(m=>inSet(m,b)));comparisons++;
 }
}
const kinds=['Bishops','Frogs','Rooks'];
const texts=kinds.flatMap(k=>['move','jump'].flatMap(m=>['diagonally','orthogonally'].flatMap(dir=>Array.from({length:7},(_,j)=>k+' can only '+m+' exactly '+(j+1)+' square'+(j?'s':'')+' '+dir))));
let workshop=W.create(),original=workshop.view();
for(const text of texts){
 const prior=workshop.view(),r=workshop.preview(text);eq(workshop.view(),prior);eq(r.fallback,false);verifyReceipt(prior,r);
 if(r.status==="unchanged"){eq(workshop.commit(r).ok,false);eq(workshop.view(),prior);continue}
 const res=workshop.commit(r);eq(res.ok,true);eq(res.view.revision,prior.revision+1);eq(res.view.board,prior.board);eq(res.view.rules[r.after.piece],r.after);eq(res.view.historyCount,1);eq(workshop.commit(r).ok,false);
 const after=workshop.undo();eq(after.ok,true);eq(after.view.revision,prior.revision+2);eq(after.view.rules,prior.rules);eq(after.view.board,prior.board);eq(after.view.historyCount,0);eq(workshop.commit(r).ok,false);
}
const invalid=["Bishops may only move to prime-numbered ranks","Pawns can only move exactly two squares diagonally","frogs jump","", "Frogs can only jump exactly 2 square diagonally","Frogs can only jump exactly 7 squares orthogonally except at night"];
for(const text of invalid){
 const prior=workshop.view(),reject=workshop.preview(text);eq(reject.status,"rejected");eq(workshop.commit(reject).ok,false);eq(workshop.view(),prior);
 const alternative=workshop.preview(text,"suggest");eq(alternative.fallback,true);eq(alternative.requested,text);eq(alternative.effective,W.alternate);verifyReceipt(prior,alternative);eq(workshop.view(),prior);
 const other=W.create();eq(other.commit(alternative).ok,false);eq(workshop.commit({...alternative}).ok,false);
 const done=workshop.commit(alternative);eq(done.ok,true);eq(done.view.rules.frog,alternative.after);eq(done.view.board,prior.board);eq(workshop.preview(text,"suggest").status,"unchanged");eq(workshop.undo().view.rules,prior.rules);
}
eq(workshop.preview("x".repeat(513),"suggest").status,"rejected");
eq(workshop.preview("hello","invalid").status,"rejected");
const a=workshop.preview(texts[0]),b=workshop.preview(texts[1]);
eq(workshop.commit(a).ok,true);eq(workshop.commit(b).ok,false);eq(workshop.undo().ok,true);
let stale=workshop.preview(texts[0]);workshop.reset();eq(workshop.commit(stale).ok,false);
eq(workshop.undo().ok,false);
ok(Object.isFrozen(workshop.view().rules.bishop));ok(Object.isFrozen(workshop.preview(texts[0]).changes[0].before));
eq(workshop.view().rules,original.rules);
// Exercise multiple accumulated edits, then unwind in exact reverse order.
const saved=[];
for(const text of texts){
 const before=workshop.view(),r=workshop.preview(text);verifyReceipt(before,r);
 if(r.status==="ready"){saved.push(before);eq(workshop.commit(r).ok,true)}
}
eq(workshop.view().historyCount,saved.length);
while(saved.length){const old=saved.pop(),u=workshop.undo().view;eq(u.rules,old.rules);eq(u.board,old.board);eq(u.historyCount,old.historyCount)}
eq(workshop.view().rules,original.rules);eq(workshop.view().board,original.board);
console.log({checks,comparisons,texts:texts.length,invalid:invalid.length});
