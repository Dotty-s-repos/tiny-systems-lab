"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const page=fs.readFileSync("bench.html","utf8"),script=page.match(/<script>([\s\S]*?)<\/script>/)[1];
assert.ok(script.includes(fs.readFileSync("journal.js","utf8")));assert.ok(script.includes(fs.readFileSync("range-adapter.js","utf8")));
class E{
 constructor(tag){this.tag=tag;this.textContent="";this.value="";this.children=[];this.attrs={};this.listeners={}}
 addEventListener(k,f){(this.listeners[k]??=[]).push(f)}
 removeEventListener(k,f){this.listeners[k]=this.listeners[k].filter(x=>x!==f)}
 emit(k,e={}){for(const f of this.listeners[k]??[])f({preventDefault(){},...e})}
 setAttribute(k,v){this.attrs[k]=String(v)}
 replaceChildren(...children){this.children=children}
}
let ids={};for(let [,id] of page.matchAll(/\bid="([^"]+)"/g))ids[id]=new E("div");
const doc=new E("doc");doc.getElementById=id=>ids[id];doc.createElement=tag=>new E(tag);
doc.defaultView=new E("window");ids.bulk.ownerDocument=doc;const win=doc.defaultView;
const cx=vm.createContext({document:doc,window:win,OneEdit:undefined,OneEditRange:undefined});
Object.defineProperties(cx,{OneEdit:{get:()=>win.OneEdit,configurable:true},OneEditRange:{get:()=>win.OneEditRange,configurable:true}});
vm.runInContext(script,cx);
let count=0;function eq(a,b){assert.deepEqual(a,b);count++}
function verify(r,color,cap,undo,redo){
 const name=color[0].toUpperCase()+color.slice(1)+" · bulk "+r+" · "+(cap?"cap":"no cap");
 eq(ids.state.textContent,name);eq(ids.creature.attrs["aria-label"],name);
 eq(ids.bulk.value,String(r));eq(ids.bulkValue.textContent,String(r));eq(ids.body.attrs.ry,String(r));
 const palette={mint:"#6aab8e",coral:"#d98a79",lilac:"#a99bcf"};
 for(let id of ["body","tail","eyeLeft","eyeRight"])eq(ids[id].attrs.fill,palette[color]);
 for(let c of Object.keys(palette))eq(ids[c].attrs["aria-pressed"],String(c===color));
 eq(ids.cap.attrs.visibility,cap?"visible":"hidden");eq(ids.capToggle.attrs["aria-pressed"],String(cap));
 eq(ids.undoCount.textContent,"Undo ("+undo+")");eq(ids.redoCount.textContent,"Redo ("+redo+")");
 eq(ids.past.children.length,undo);eq(ids.future.children.length,redo);
}
const click=id=>ids[id].emit("click");
const inp=r=>{ids.bulk.value=String(r);ids.bulk.emit("input");ids.bulk.emit("change")};
verify(26,"mint",false,0,0);click("undo");eq(ids.status.textContent,"Nothing to undo.");
click("redo");eq(ids.status.textContent,"Nothing to redo.");
click("coral");verify(26,"coral",false,1,0);
ids.bulk.emit("pointerdown",{pointerId:1,button:0});inp(30);verify(30,"coral",false,1,0);eq(ids.draft.textContent.startsWith("Uncommitted"),true);
inp(32);doc.emit("pointerup",{pointerId:1});verify(32,"coral",false,2,0);eq(ids.status.textContent,"Saved one edit: bulk radius.");
eq(ids.past.children[0].textContent,"bulk radius — Coral · bulk 26 · no cap → Coral · bulk 32 · no cap");
click("undo");verify(26,"coral",false,1,1);click("undo");verify(26,"mint",false,0,2);
click("redo");verify(26,"coral",false,1,1);click("redo");verify(32,"coral",false,2,0);
click("capToggle");verify(32,"coral",true,3,0);
click("undo");verify(32,"coral",false,2,1);
ids.bulk.emit("pointerdown",{pointerId:2,button:0});inp(31);inp(32);doc.emit("pointerup",{pointerId:2});verify(32,"coral",false,2,1);eq(ids.status.textContent,"No change; history kept.");
ids.bulk.emit("keydown",{key:"ArrowLeft"});inp(31);ids.bulk.emit("keydown",{key:"ArrowLeft",repeat:true});inp(30);ids.bulk.emit("keydown",{key:"Escape"});verify(32,"coral",false,2,1);eq(ids.status.textContent,"Cancelled bulk radius.");
click("redo");verify(32,"coral",true,3,0);
ids.bulk.emit("keydown",{key:"ArrowLeft"});inp(31);ids.bulk.emit("keyup",{key:"ArrowLeft"});verify(31,"coral",true,4,0);
click("undo");verify(32,"coral",true,3,1);click("lilac");verify(32,"lilac",true,4,0);click("redo");eq(ids.status.textContent,"Nothing to redo.");
click("reset");verify(26,"mint",false,0,0);eq(ids.status.textContent,"Reset to the original creature and cleared history.");
// Direct input/change and release outside the element.
inp(21);verify(21,"mint",false,1,0);ids.bulk.emit("pointerdown",{pointerId:3,button:0});inp(35);doc.emit("pointercancel",{pointerId:3});verify(21,"mint",false,1,0);
click("undo");verify(26,"mint",false,0,1);
console.log(count,"exact-page mock checks; independent slider/color/cap, history, cancel, reset and no-op/branch semantics");
