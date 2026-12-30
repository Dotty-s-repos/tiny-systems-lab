/* Bind one native range input to a JSON editor's transaction history.
   Own gestures by source; do not create a new undo entry on every pointer input.
   Call finish before unrelated palette/part edits. */
"use strict";
(function(root){
 const KEYS=new Set(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","PageUp","PageDown","Home","End"]);
 function bindRange(input,journal,{label,read,write,notify=()=>{}}){
  let source=null,key=null,pointer=null;
  const listeners=[];
  function on(target,name,fn){target.addEventListener(name,fn);listeners.push([target,name,fn])}
  const update=(res)=>notify(res,journal.state);
  const sync=()=>{input.value=String(read(journal.state))};
  function begin(kind){
   if(source)return source===kind;
   const r=journal.begin(label);
   if(r.kind!=="began"){update(r);sync();return false}
   source=kind;return true;
  }
  function preview(){
   if(!source&&!begin("direct"))return;
   update(journal.preview(write(journal.state,Number(input.value))));
  }
  function close(cancel=false){
   if(!source)return {kind:"no-active",label:null};
   source=null;key=null;pointer=null;
   let r=cancel?journal.cancel():journal.commit();sync();update(r);return r;
  }
  on(input,"pointerdown",e=>{
   if(e.isPrimary===false||e.button!==0||source)return;
   if(begin("pointer"))pointer=e.pointerId;
  });
  on(input,"input",preview);
  on(input,"change",()=>{if(source==="direct")close();});
  // Native key repeat belongs to the held-key transaction. A different key closes the old one.
  on(input,"keydown",e=>{
   if(e.key==="Escape"&&source){e.preventDefault();close(true);return}
   if(!KEYS.has(e.key)||source==="pointer")return;
   if(source==="keyboard"&&key!==e.key)close();
   if(begin("keyboard"))key=e.key;
  });
  on(input,"keyup",e=>{if(source==="keyboard"&&e.key===key)close()});
  // Use the owning document (not only element) so release outside range is observed.
  const host=input.ownerDocument;
  on(host,"pointerup",e=>{if(source==="pointer"&&e.pointerId===pointer)close()});
  on(host,"pointercancel",e=>{if(source==="pointer"&&e.pointerId===pointer)close(true)});
  on(input,"blur",()=>close());
  if(host.defaultView)on(host.defaultView,"blur",()=>close());
  sync();
  return {finish:()=>close(),cancel:()=>close(true),sync,
   dispose(){close(true);for(const [target,name,fn] of listeners)target.removeEventListener(name,fn)}};
 }
 if(typeof module!=="undefined"&&module.exports)module.exports={bindRange};
 else root.OneEditRange={bindRange};
})(typeof window!=="undefined"?window:globalThis);
