"use strict";
const assert=require("node:assert/strict");
const {createJournal}=require("./journal.js");
const {bindRange}=require("./range-adapter.js");
// Independent timeline/cursor oracle (not two stacks). bounded three retained edits.
class Oracle{
 constructor(){this.states=[0];this.labels=[];this.cursor=0;this.draft=null}
 get value(){return this.draft?this.draft.value:this.states[this.cursor]}
 record(label,value){
  if(value===this.states[this.cursor])return ["unchanged",label];
  this.states=this.states.slice(0,this.cursor+1);this.labels=this.labels.slice(0,this.cursor);
  this.states.push(value);this.labels.push(label);this.cursor++;
  if(this.labels.length>3){this.labels.shift();this.states.shift();this.cursor--}
  return ["committed",label]
 }
 act(a){
  const [kind,value]=a,p=this.draft;
  if(kind==="begin"){if(p)return ["busy",p.label];this.draft={label:"slide",value:this.value};return ["began","slide"]}
  if(kind==="preview"){if(!p)return ["no-active",null];p.value=value;return ["preview",p.label]}
  if(kind==="commit"){if(!p)return ["no-active",null];this.draft=null;return this.record(p.label,p.value)}
  if(kind==="cancel"){if(!p)return ["no-active",null];this.draft=null;return ["cancelled",p.label]}
  if(kind==="reset"){this.states=[value];this.labels=[];this.cursor=0;this.draft=null;return ["reset",null]}
  if(p)return ["busy",p.label]
  if(kind==="apply")return this.record("apply",value)
  if(kind==="undo"){if(this.cursor===0)return ["empty-undo",null];return ["undid",this.labels[--this.cursor]]}
  if(kind==="redo"){if(this.cursor===this.labels.length)return ["empty-redo",null];return ["redid",this.labels[this.cursor++]]}
 }
 normal(){
  return {current:this.value,past:this.labels.slice(0,this.cursor).map((label,i)=>({label,before:this.states[i],after:this.states[i+1]})),
    future:this.labels.slice(this.cursor).map((label,k)=>{const i=this.cursor+k;return {label,before:this.states[i],after:this.states[i+1]}}).reverse(),
    active:this.draft?{label:this.draft.label,before:this.states[this.cursor]}:null};
 }
}
const actions=[["begin"],["preview",0],["preview",1],["preview",2],["commit"],["cancel"],["apply",0],["apply",1],["apply",2],["undo"],["redo"],["reset",0],["reset",1],["reset",2]];
function act(j,a){let [k,v]=a,r;if(k==="begin")r=j.begin("slide");else if(k==="apply")r=j.apply("apply",v);else r=j[k](v);return [r.kind,r.label]}
function replay(path){const j=createJournal(0,{limit:3}),o=new Oracle();for(const a of path){act(j,a);o.act(a)}return [j,o]}
let queue=[[]],seen=new Set([JSON.stringify(new Oracle().normal())]),edges=0,checks=0;
for(let i=0;i<queue.length;i++){
 const path=queue[i];for(const a of actions){
  const [j,o]=replay(path);
  assert.deepEqual(act(j,a),o.act(a));assert.deepEqual(j.inspect(),o.normal());assert.equal(j.canUndo,!o.draft&&o.cursor>0);
  assert.equal(j.canRedo,!o.draft&&o.cursor<o.labels.length);assert.equal(j.state,o.value);checks+=5;edges++;
  const k=JSON.stringify(o.normal());if(!seen.has(k)){seen.add(k);queue.push([...path,a])}
 }
}
console.log("Exhaustive finite state model:",seen.size,"states,",edges,"transitions,",checks,"assertions");
// No reference aliasing: mutation of supplied snapshots and returned states cannot alter history.
const base={r:17,color:"crimson",parts:[1,2]},j=createJournal(base);
base.r=99;assert.equal(j.state.r,17);
const edit=j.state;edit.r=20;j.apply("radius",edit);edit.parts.push(3);assert.deepEqual(j.state.parts,[1,2]);
const snapshot=j.inspect();snapshot.past[0].before.parts.push(4);j.undo();assert.deepEqual(j.state.parts,[1,2]);j.redo();assert.equal(j.state.r,20);
// Mock native events: these are event-contract tests, not actual browser timing tests.
class Target{constructor(){this.listeners={}}addEventListener(k,f){(this.listeners[k]??=[]).push(f)}removeEventListener(k,f){this.listeners[k]=this.listeners[k].filter(v=>v!==f)}emit(k,e={}){for(const f of this.listeners[k]??[])f({preventDefault(){this.prevented=true},...e})}}
const input=new Target(),host=new Target();host.defaultView=new Target();input.ownerDocument=host;input.value="17";
const history=createJournal({r:17,color:"crimson"}),log=[];
const adapter=bindRange(input,history,{label:"bulk radius",read:s=>s.r,write:(s,r)=>({...s,r}),notify:(r,s)=>log.push([r.kind,s.r,s.color])});
const upd=r=>{input.value=String(r);input.emit("input");input.emit("change")};
function val(r,c="crimson"){assert.deepEqual(history.state,{r,color:c});assert.equal(input.value,String(r))}
function undo(){const r=history.undo();adapter.sync();return r.kind}
function redo(){const r=history.redo();adapter.sync();return r.kind}
input.emit("pointerdown",{pointerId:1,button:0,isPrimary:true});upd(18);upd(21);upd(24);
assert.equal(history.canUndo,false);host.emit("pointerup",{pointerId:2});assert.equal(history.active,"bulk radius");host.emit("pointerup",{pointerId:1});val(24);
assert.equal(undo(),"undid");val(17);assert.equal(redo(),"redid");val(24);
input.emit("pointerdown",{pointerId:3,button:0});upd(22);host.emit("pointercancel",{pointerId:3});val(24);
assert.equal(undo(),"undid");val(17);assert.equal(redo(),"redid");val(24);
input.emit("keydown",{key:"ArrowRight"});upd(25);input.emit("keydown",{key:"ArrowRight",repeat:true});upd(26);input.emit("keyup",{key:"ArrowLeft"});assert.equal(history.active,"bulk radius");input.emit("keyup",{key:"ArrowRight"});val(26);
assert.equal(undo(),"undid");val(24);
input.emit("keydown",{key:"ArrowLeft"});upd(23);input.emit("keydown",{key:"Escape"});val(24);assert.equal(redo(),"redid");val(26);
input.emit("keydown",{key:"ArrowLeft"});upd(25);input.emit("blur");val(25);assert.equal(undo(),"undid");val(26);
upd(28);val(28);assert.equal(undo(),"undid");val(26);
input.emit("pointerdown",{pointerId:4,button:0});upd(29);adapter.finish();history.apply("palette",{...history.state,color:"mint"});adapter.sync();val(29,"mint");assert.equal(undo(),"undid");val(29);assert.equal(undo(),"undid");val(26);
input.emit("pointerdown",{pointerId:5,button:0});upd(31);host.defaultView.emit("blur");val(31);
input.emit("pointerdown",{pointerId:6,button:0});upd(32);adapter.dispose();val(31);input.emit("input");assert.equal(history.active,null);
assert.ok(log.some(x=>x[0]==="cancelled")&&log.some(x=>x[0]==="committed"));
console.log("Mock native range contracts: drag, pointer cancellation, keyboard repeat, Escape, blur, direct input, palette ordering, disposal; all passed");
