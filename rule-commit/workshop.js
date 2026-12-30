(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./rule-preview.js'));
 else root.RuleWorkshop=factory(root.RulePreview);
})(globalThis,function(R){
"use strict";
const freeze=v=>{if(v&&typeof v==="object"&&!Object.isFrozen(v)){Object.values(v).forEach(freeze);Object.freeze(v)}return v};
const clone=v=>JSON.parse(JSON.stringify(v));
const pieces=freeze([
 {id:"B1",type:"bishop",side:"white",x:1,y:5},
 {id:"B2",type:"bishop",side:"black",x:4,y:2},
 {id:"F1",type:"frog",side:"white",x:3,y:5},
 {id:"F2",type:"frog",side:"black",x:2,y:2},
 {id:"R1",type:"rook",side:"white",x:6,y:6},
 {id:"R2",type:"rook",side:"black",x:6,y:3}
]);
const board=Array(64).fill(null);
pieces.forEach(p=>board[p.y*8+p.x]=p.side);
freeze(board);
const initial=freeze({
 bishop:R.parse("Bishops can only move exactly two squares diagonally").rule,
 frog:R.parse("Frogs can only jump exactly two squares orthogonally").rule,
 rook:R.parse("Rooks can only move exactly three squares orthogonally").rule
});
const alternate="Frogs can only jump exactly three squares orthogonally";
const moveKey=m=>m.y*8+m.x;
function diff(oldRule,newRule){
 return pieces.filter(p=>p.type===newRule.piece).map(p=>{
  const before=R.moves(oldRule,p.x,p.y,p.side,board),after=R.moves(newRule,p.x,p.y,p.side,board);
  const oldKeys=new Set(before.map(moveKey)),newKeys=new Set(after.map(moveKey));
  return {piece:p,before,after,added:after.filter(m=>!oldKeys.has(moveKey(m))),removed:before.filter(m=>!newKeys.has(moveKey(m))),unchanged:after.filter(m=>oldKeys.has(moveKey(m)))};
 });
}
function create(){
 let rules=clone(initial),revision=0,history=[],issued=new WeakSet();
 const view=()=>freeze({revision,rules:clone(rules),historyCount:history.length,board:board.slice(),pieces:clone(pieces)});
 function preview(text,mode="strict"){
  if(typeof text!=="string"||text.length>512||!["strict","suggest"].includes(mode))return freeze({status:"rejected",reason:"Invalid request. Nothing changed."});
  let parsed=R.parse(text),effective=text,fallback=false;
  let reason=parsed.ok?"":parsed.reason;
  if(parsed.ok&&!Object.hasOwn(rules,parsed.rule.piece)){reason="No pieces of this type are present. Nothing changed.";parsed={ok:false}}
  if(!parsed.ok){
   if(mode==="strict")return freeze({status:"rejected",reason,requested:text,revision});
   parsed=R.parse(alternate);effective=alternate;fallback=true;
  }
  const kind=parsed.rule.piece,before=rules[kind],after=parsed.rule;
  const noop=JSON.stringify(before)===JSON.stringify(after);
  const receipt=freeze({status:noop?"unchanged":"ready",requested:text,effective,fallback,reason:fallback?reason:"",revision,
   before:clone(before),after:clone(after),description:parsed.description,changes:diff(before,after)});
  issued.add(receipt);return receipt;
 }
 function commit(receipt){
  if(!receipt||typeof receipt!=="object"||!issued.has(receipt))return {ok:false,reason:"Preview this request in the current workshop first."};
  if(receipt.revision!==revision)return {ok:false,reason:"Preview is stale. Preview again."};
  if(receipt.status!=="ready")return {ok:false,reason:"No rule change to apply."};
  history.push(clone(rules));rules[receipt.after.piece]=clone(receipt.after);revision++;
  return {ok:true,view:view()};
 }
 function undo(){
  if(!history.length)return {ok:false,reason:"Nothing to undo."};
  rules=history.pop();revision++;return {ok:true,view:view()};
 }
 function reset(){rules=clone(initial);history=[];revision++;return view()}
 return {view,preview,commit,undo,reset};
}
return {create,pieces,initial,alternate};
});
