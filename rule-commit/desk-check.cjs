const fs=require("fs"),vm=require("vm"),assert=require("assert/strict");
const W=require("./workshop.js");
const html=fs.readFileSync("desk.html","utf8"),scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
assert.equal(scripts[0],fs.readFileSync("rule-preview.js","utf8"));assert.equal(scripts[1],fs.readFileSync("workshop.js","utf8"));assert.equal(scripts[2],fs.readFileSync("desk-ui.js","utf8"));assert(!/<(?:script|link|img)[^>]+(?:src|href)=/i.test(html));
class E{
 constructor(){this.value="";this.disabled=false;this.hidden=false;this.textContent="";this.innerHTML="";this.className="";this.listeners={};}
 addEventListener(k,f){this.listeners[k]=f;}
 focus(){doc.activeElement=this;}
 fire(k,arg={}){if(k==="click"&&this.disabled)return;this.listeners[k]?.({target:this,preventDefault(){},...arg})}
}
const elements=new Map,doc={getElementById(id){if(!elements.has(id))elements.set(id,new E);return elements.get(id)}};
const el=id=>doc.getElementById(id);
el("mode").value="strict";el("rule").value="Bishops can only move exactly two squares diagonally";
const context=vm.createContext({document:doc});scripts.forEach(s=>vm.runInContext(s,context));
const read=expr=>JSON.parse(vm.runInContext("JSON.stringify("+expr+")",context));
const click=id=>el(id).fire("click"),input=s=>{el("rule").value=s;el("rule").fire("input")},mode=m=>{el("mode").value=m;el("mode").fire("change")},piece=p=>{el("piece").value=p;el("piece").fire("change")};
let checks=0,boards=0;
const eq=(a,b)=>{checks++;assert.deepEqual(a,b)},ok=x=>{checks++;assert.ok(x)};
const coord=m=>"abcdefgh"[m.x]+(8-m.y),list=ms=>ms.length?ms.map(m=>coord(m)+(m.capture?" (capture)":"")).join(", "):"None";
const initial=read("w.view()");
eq(el("apply").disabled,true);eq(el("undo").disabled,true);eq(el("proposal").hidden,true);eq(el("revision").textContent,"Revision 0 · 0 undoable edits");
function checkBoard(change){
 boards++;
 eq(el("shown").textContent,"Added: "+list(change.added)+". Removed: "+list(change.removed)+". Retained: "+list(change.unchanged)+".");
 const table=el("squares").innerHTML;
 eq((table.match(/<td /g)||[]).length,64);
 for(const [kind,arr] of [["added",change.added],["removed",change.removed],["kept",change.unchanged]]){
  eq((table.match(new RegExp('class="(?:light )?'+kind+'"','g'))||[]).length,arr.length);
  for(const m of arr){
   const cells=[...table.matchAll(/<td class="([^"]*)" aria-label="([^"]*)">([\s\S]*?)<\/td>/g)];
   const cell=cells.find(v=>v[2].startsWith(coord(m)+","));
   ok(cell);ok(cell[1].split(" ").includes(kind));
   ok(cell[2].includes((kind==="kept"?"retained":kind)+(m.capture?" capture":" destination")));
   const glyph=kind==="added"?"+":kind==="removed"?"−":"=";
   ok(cell[3].includes("<small>"+glyph+(m.capture?"C":"")+"</small>"));
  }
 }
}
const texts=['Bishops','Frogs','Rooks'].flatMap(k=>['move','jump'].flatMap(m=>['diagonally','orthogonally'].flatMap(dir=>Array.from({length:7},(_,j)=>k+' can only '+m+' exactly '+(j+1)+' square'+(j?'s':'')+' '+dir))));
for(const text of texts){
 click("reset");const prior=read("w.view()"),ind=W.create().preview(text);
 input(text);eq(el("apply").disabled,true);click("preview");eq(read("w.view()"),prior);
 eq(el("requested").textContent,text);eq(el("effective").textContent,text);eq(el("proposal").hidden,false);
 eq(el("apply").disabled,ind.status!=="ready");eq(el("fallback").hidden,true);
 for(const c of ind.changes){piece(c.piece.id);checkBoard(c)}
 // Unaffected piece shows only current geometry, not the proposed diff.
 piece(ind.after.piece==="bishop"?"F1":"B1");ok(el("shown").textContent.startsWith("Active: "));
 if(ind.status==="ready"){
  click("apply");eq(read("w.view().rules")[ind.after.piece],ind.after);eq(read("w.view().board"),prior.board);eq(el("proposal").hidden,true);eq(el("apply").disabled,true);eq(doc.activeElement,el("preview"));click("undo");eq(read("w.view().rules"),prior.rules);eq(el("undo").disabled,true);
 }else{eq(read("w.view()"),prior);ok(el("status").textContent.includes("Already the active rule"));}
}
click("reset");const invalid="Bishops may only move to prime-numbered ranks";
click("invalid");eq(el("rule").value,invalid);eq(el("proposal").hidden,true);eq(el("apply").disabled,true);ok(el("status").textContent.includes("Unsupported"));
mode("suggest");click("preview");eq(el("requested").textContent,invalid);eq(el("effective").textContent,W.alternate);eq(el("fallback").hidden,false);ok(el("fallback").textContent.includes("unrelated"));
eq(read("w.view().rules"),initial.rules);click("apply");ok(el("status").textContent.includes("separate alternative"));eq(read("w.view().rules.frog.distance"),3);eq(el("proposal").hidden,true);
click("preview");eq(el("apply").disabled,true);ok(el("status").textContent.includes("Already the active rule"));
click("undo");eq(read("w.view().rules"),initial.rules);eq(el("apply").disabled,true);
click("frog");eq(el("effective").textContent,W.alternate);eq(el("fallback").hidden,true);mode("strict");eq(el("proposal").hidden,true);eq(el("apply").disabled,true);
click("frog");input("Frogs can only jump exactly four squares orthogonally");eq(el("apply").disabled,true);eq(el("proposal").hidden,true);
el("rule").fire("keydown",{key:"Enter"});eq(el("apply").disabled,false);eq(read("w.view().rules"),initial.rules);
click("reset");eq(el("apply").disabled,true);eq(el("proposal").hidden,true);
mode("suggest");input("<img src=x onerror=alert(1)>");click("preview");eq(el("requested").textContent,"<img src=x onerror=alert(1)>");ok(!el("diff").innerHTML.includes("<img"));eq(el("effective").textContent,W.alternate);
console.log({checks,boards,supported:texts.length});
