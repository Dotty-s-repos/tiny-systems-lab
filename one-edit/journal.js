/* One Edit: deterministic transaction history for small JSON editor states. */
"use strict";
(function(root){
 const copy=x=>JSON.parse(JSON.stringify(x));
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const result=(kind,label=null)=>({kind,label});
 function createJournal(initial,{limit=64}={}){
  if(!Number.isInteger(limit)||limit<1)throw new RangeError("history limit must be positive integer");
  let current=copy(initial),past=[],future=[],active=null;
  const clearFuture=()=>{future=[]};
  function push(entry){past.push(entry);if(past.length>limit)past.shift()}
  const api={
   get state(){return copy(current)},
   get active(){return active?active.label:null},
   get canUndo(){return !active&&past.length>0},
   get canRedo(){return !active&&future.length>0},
   begin(label){
    if(active)return result("busy",active.label);
    if(typeof label!=="string"||!label.trim())throw new TypeError("edit label required");
    active={label,before:copy(current)};return result("began",label);
   },
   preview(next){
    if(!active)return result("no-active");
    const updated=copy(next);current=updated;return result("preview",active.label);
   },
   commit(){
    if(!active)return result("no-active");
    const {label,before}=active;active=null;
    if(equal(current,before))return result("unchanged",label);
    push({label,before,after:copy(current)});clearFuture();return result("committed",label);
   },
   cancel(){
    if(!active)return result("no-active");
    const {before,label}=active;active=null;current=before;return result("cancelled",label);
   },
   apply(label,next){
    if(active)return result("busy",active.label);
    const updated=copy(next);
    api.begin(label);api.preview(updated);return api.commit();
   },
   undo(){
    if(active)return result("busy",active.label);
    if(!past.length)return result("empty-undo");
    const e=past.pop();future.push(e);current=copy(e.before);return result("undid",e.label);
   },
   redo(){
    if(active)return result("busy",active.label);
    if(!future.length)return result("empty-redo");
    const e=future.pop();push(e);current=copy(e.after);return result("redid",e.label);
   },
   reset(next){
    current=copy(next);past=[];future=[];active=null;return result("reset");
   },
   inspect(){return copy({current,past,future,active})}
  };
  return api;
 }
 if(typeof module!=="undefined"&&module.exports)module.exports={createJournal};
 else root.OneEdit={createJournal};
})(typeof window!=="undefined"?window:globalThis);
