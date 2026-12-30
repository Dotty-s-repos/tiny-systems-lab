"use strict";
const $=id=>document.getElementById(id), w=RuleWorkshop.create();
let receipt=null, selected="B1", message="Ready. Preview a rule before applying it.", warning=false, proposedMode="";
const name=(x,y)=>"abcdefgh"[x]+(8-y);
const coord=p=>name(p.x,p.y);
const list=ms=>ms.length?ms.map(m=>coord(m)+(m.capture?" (capture)":"")).join(", "):"None";
const sentence=r=>r.piece[0].toUpperCase()+r.piece.slice(1)+" · "+r.mode+" "+r.distance+" "+r.direction;
function say(m,wr=false){message=m;warning=wr;}
function invalidate(m){receipt=null;say(m);render();}
function preview(){
 proposedMode=$("mode").value;
 receipt=w.preview($("rule").value,proposedMode);
 if(receipt.status==="rejected"){say(receipt.reason,true);render();return;}
 selected=receipt.changes[0].piece.id;
 $("piece").value=selected;
 const prefix=receipt.fallback?"Unsupported as written. Separate alternative previewed, not applied. ":"Previewed, not applied. ";
 say(prefix+(receipt.status==="unchanged"?"Already the active rule. No change to apply.":"Review the changes, then choose Apply."),receipt.fallback);
 render();
}
function apply(){
 if(!receipt||$("rule").value!==receipt.requested||$("mode").value!==proposedMode){invalidate("Preview invalidated. Preview the current input first.");return;}
 const result=w.commit(receipt);
 if(!result.ok){say(result.reason,true);receipt=null;render();return;}
 const kind=receipt.fallback?"Applied the separate alternative (not the requested unsupported rule).":"Applied the previewed rule.";
 receipt=null;say(kind);render();
 // Apply disables itself after success; return to a stable action.
 $("preview").focus();
}
function undo(){
 const r=w.undo();if(!r.ok)return;
 receipt=null;say("Undid the last rule change. Previous preview invalidated.");render();
 if($("undo").disabled)$("preview").focus();
}
function reset(){w.reset();receipt=null;say("Default rules restored. Undo history and previous preview cleared.");render();}
function renderBoard(s){
 const p=s.pieces.find(q=>q.id===selected);
 const actual=RulePreview.moves(s.rules[p.type],p.x,p.y,p.side,s.board);
 const change=receipt?.changes?.find(c=>c.piece.id===selected);
 const cells=new Map(s.pieces.map(q=>[q.y*8+q.x,q]));
 const marks=new Map;
 const mark=(arr,k)=>arr.forEach(m=>marks.set(m.y*8+m.x,{kind:k,capture:m.capture}));
 if(change){mark(change.unchanged,"kept");mark(change.added,"added");mark(change.removed,"removed");}
 else mark(actual,"active");
 let html="";
 for(let y=0;y<8;y++){
  html+='<tr><th scope="row">'+(8-y)+'</th>';
  for(let x=0;x<8;x++){
   const k=y*8+x,q=cells.get(k),m=marks.get(k),origin=q?.id===selected;
   const classes=[(x+y)%2?"light":"",origin?"org":m?.kind||""].filter(Boolean).join(" ");
   const sym=m?.kind==="added"?"+":m?.kind==="removed"?"−":m?"=":"";
   const description=[name(x,y),q?(q.side+" "+q.type+" "+q.id):"empty",origin?"selected piece":m?(m.kind==="kept"?"retained":m.kind)+ (m.capture?" capture":" destination"):""].filter(Boolean).join(", ");
   html+='<td class="'+classes+'" aria-label="'+description+'">'+(q?q.id:"")+(sym?'<small>'+sym+(m.capture?"C":"")+'</small>':origin?'<small>●</small>':'')+'</td>';
  }html+="</tr>";
 }
 $("squares").innerHTML=html;
 $("caption").textContent=p.side+" "+p.type+" "+p.id+" on "+coord(p)+(change?" — proposed changes":" — active destinations");
 $("shown").textContent=change?"Added: "+list(change.added)+". Removed: "+list(change.removed)+". Retained: "+list(change.unchanged)+".":"Active: "+list(actual)+".";
}
function render(){
 const s=w.view(),ready=receipt?.status==="ready";
 $("status").textContent=message;$("status").className="status"+(warning?" warn":"");
 $("revision").textContent="Revision "+s.revision+" · "+s.historyCount+" undoable "+(s.historyCount===1?"edit":"edits");
 $("config").innerHTML=Object.values(s.rules).map(r=>"<li>"+sentence(r)+"</li>").join("");
 $("undo").disabled=!s.historyCount;$("apply").disabled=!ready;
 $("proposal").hidden=!receipt?.changes;
 if(receipt?.changes){
  $("requested").textContent=receipt.requested;$("effective").textContent=receipt.effective;$("interpretation").textContent=receipt.description;
  $("fallback").hidden=!receipt.fallback;$("fallback").textContent=receipt.fallback?receipt.reason+" This alternative is unrelated to the unsupported sentence.":"";
  $("diff").innerHTML=receipt.changes.map(c=>'<h3>'+c.piece.side+" "+c.piece.type+" "+c.piece.id+" · "+coord(c.piece)+'</h3><ul><li>Added: '+list(c.added)+'</li><li>Removed: '+list(c.removed)+'</li><li>Retained: '+list(c.unchanged)+'</li></ul>').join("");
 }else{
  ["requested","effective","interpretation","fallback"].forEach(id=>$(id).textContent="");$("diff").innerHTML="";
 }
 renderBoard(s);
}
$("piece").innerHTML=w.view().pieces.map(p=>'<option value="'+p.id+'">'+p.side+" "+p.type+" "+p.id+" ("+coord(p)+')</option>').join("");
$("piece").value=selected;
$("piece").addEventListener("change",e=>{selected=e.target.value;renderBoard(w.view())});
$("rule").addEventListener("input",()=>invalidate("Draft changed. Preview again before applying."));
$("rule").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();preview();}});
$("mode").addEventListener("change",()=>invalidate("Handling mode changed. Preview again before applying."));
$("preview").addEventListener("click",preview);$("apply").addEventListener("click",apply);
$("undo").addEventListener("click",undo);$("reset").addEventListener("click",reset);
$("frog").addEventListener("click",()=>{$("rule").value=RuleWorkshop.alternate;preview();});
$("invalid").addEventListener("click",()=>{$("rule").value="Bishops may only move to prime-numbered ranks";preview();});
render();
