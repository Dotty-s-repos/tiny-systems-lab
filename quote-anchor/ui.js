"use strict";const $=id=>document.getElementById(id), M=QuoteAnchor;
let anchor=null,result=null,currentRevised=null;
$("demo").innerHTML=DEMOS.map((d,i)=>'<option value="'+i+'">'+d.name+'</option>').join("");
function invalidate() {result=null;currentRevised=null;$("jump").disabled=true;$("matches").replaceChildren();$("status").textContent="Find the passage when ready.";$("note").textContent="";}
function save(a,label){anchor=a;$("quote").textContent=a.quote;$("json").value=JSON.stringify(a,null,2);$("captureStatus").textContent=label;invalidate();}
function capture(){try{let e=$("old");save(M.create(e.value,e.selectionStart,e.selectionEnd),"Selected passage anchored.");}catch(e){$("captureStatus").textContent=e.message+" Previous anchor unchanged.";}}
function jump(v){
 if($("revised").value!==currentRevised){invalidate();$("status").textContent="Revised text changed. Run Find again.";return;}
 let e=$("revised");e.focus();e.setSelectionRange(v.start,v.end);$("note").textContent="Selected candidate at character "+v.position+". Inspect the text before relying on it.";
}
function resolve(){
 invalidate();if(!anchor){$("status").textContent="Capture or load an anchor first.";return;}
 try{currentRevised=$("revised").value;result=M.resolve(currentRevised,anchor);}
 catch(e){$("status").textContent=e.message;return;}
 const r=result;
 $("status").textContent=({unique:"One exact occurrence. Review before treating it as the same passage.",context:"Multiple occurrences; exactly one complete context match. Review it.",ambiguous:"Ambiguous: no unique complete context match. Choose manually.",missing:"No exact occurrence. Revise or capture a new anchor."})[r.status];
 $("note").textContent=r.count+" exact occurrences; "+r.fullCount+" complete context matches."+(r.count>r.results.length?" Showing "+r.results.length+" candidates, including any suggestion.":"");
 $("jump").disabled=!r.suggested;
 for(const c of r.results){
  let div=document.createElement("div");div.className="candidate";
  let h=document.createElement("strong");h.textContent="Character "+c.position+" · context "+c.before+" before / "+c.after+" after"+(c.full?" · complete":"")+(r.suggested?.start===c.start?" · suggested":"");div.append(h);
  let prev=document.createElement("p");prev.textContent=c.preview;div.append(prev);
  let b=document.createElement("button");b.textContent="Select this occurrence";b.setAttribute("aria-label","Select occurrence at character "+c.position);b.addEventListener("click",()=>jump(c));div.append(b);$("matches").append(div);
 }
}
function demo(){
 let d=DEMOS[Number($("demo").value)],e=$("old");e.value=d.original;$("revised").value=d.revised;
 let i=d.original.indexOf(d.quote);e.setSelectionRange(i,i+d.quote.length);save(M.create(d.original,i,i+d.quote.length),"Example anchor captured.");
 $("demoNote").textContent=d.name+" · original selection and revision are editable.";
 resolve();
}
$("capture").addEventListener("click",capture);
$("selectAll").addEventListener("click",()=>{$("old").focus();$("old").select();});
$("import").addEventListener("click",()=>{try{if($("json").value.length>12000)throw Error("Anchor JSON is too large.");save(M.valid(JSON.parse($("json").value)),"JSON anchor loaded.");}catch(e){$("captureStatus").textContent="Invalid anchor JSON. Previous anchor unchanged.";}}); 
$("resolve").addEventListener("click",resolve);
$("jump").addEventListener("click",()=>{if(result?.suggested)jump(result.suggested);});
$("revised").addEventListener("input",invalidate);
$("loadDemo").addEventListener("click",demo);$("demo").addEventListener("change",demo);
$("demo").value="0";demo();
