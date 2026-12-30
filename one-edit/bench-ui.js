"use strict";
const by=id=>document.getElementById(id);
const initial={r:26,color:"mint",cap:false},journal=OneEdit.createJournal(initial,{limit:12});
const palettes={mint:"#6aab8e",coral:"#d98a79",lilac:"#a99bcf"};
const describe=s=>s.color[0].toUpperCase()+s.color.slice(1)+" · bulk "+s.r+" · "+(s.cap?"cap":"no cap");
const message=r=>({
 began:"Gesture started: "+r.label+".",preview:"Preview only.",committed:"Saved one edit: "+r.label+".",unchanged:"No change; history kept.",
 cancelled:"Cancelled "+r.label+".",undid:"Undid "+r.label+".",redid:"Redid "+r.label+".",
 "empty-undo":"Nothing to undo.","empty-redo":"Nothing to redo.","no-active":"No unfinished edit.","busy":"Finish the current edit first.",reset:"Reset to the original creature and cleared history."
}[r.kind]??r.kind);
function item(e){const li=document.createElement("li");li.textContent=e.label+" — "+describe(e.before)+" → "+describe(e.after);return li}
function render(result=null){
 const s=journal.state,h=journal.inspect();
 by("bulkValue").textContent=String(s.r);by("state").textContent=describe(s);by("creature").setAttribute("aria-label",describe(s));
 by("body").setAttribute("ry",s.r);by("body").setAttribute("rx",s.r+28);
 by("belly").setAttribute("ry",Math.max(6,Math.round(s.r/3)));
 for(const id of ["tail","body","eyeLeft","eyeRight"])by(id).setAttribute("fill",palettes[s.color]);
 by("cap").setAttribute("visibility",s.cap?"visible":"hidden");
 for(const c of Object.keys(palettes))by(c).setAttribute("aria-pressed",String(c===s.color));
 by("capToggle").setAttribute("aria-pressed",String(s.cap));
 by("draft").textContent=h.active?"Uncommitted: "+h.active.label+" (original: "+describe(h.active.before)+").":"No gesture in progress.";
 by("undoCount").textContent="Undo ("+h.past.length+")";by("redoCount").textContent="Redo ("+h.future.length+")";
 by("past").replaceChildren(...h.past.slice().reverse().map(item));by("future").replaceChildren(...h.future.slice().reverse().map(item));
 if(result&&result.kind!=="preview"&&result.kind!=="began")by("status").textContent=message(result);
}
const adapter=OneEditRange.bindRange(by("bulk"),journal,{label:"bulk radius",read:s=>s.r,write:(s,r)=>({...s,r}),notify:render});
function discrete(label,update){adapter.finish();let r=journal.apply(label,update(journal.state));adapter.sync();render(r)}
for(const c of Object.keys(palettes))by(c).addEventListener("click",()=>discrete("color",s=>({...s,color:c})));
by("capToggle").addEventListener("click",()=>discrete("cap",s=>({...s,cap:!s.cap})));
by("undo").addEventListener("click",()=>{adapter.finish();const r=journal.undo();adapter.sync();render(r)});
by("redo").addEventListener("click",()=>{adapter.finish();const r=journal.redo();adapter.sync();render(r)});
by("reset").addEventListener("click",()=>{adapter.cancel();render(journal.reset(initial));adapter.sync()});
render();
