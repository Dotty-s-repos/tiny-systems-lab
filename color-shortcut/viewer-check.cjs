"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const page=fs.readFileSync("compare.html","utf8"),fit=JSON.parse(fs.readFileSync("seed0-fixtures.json","utf8"));
const json=id=>page.match(new RegExp('<script type="application/json" id="'+id+'">([\\s\\S]*?)</script>'))[1];
const script=page.match(/<script>([\s\S]*?)<\/script>/)[1];
const W=JSON.parse(json("weights")),R=JSON.parse(json("report"));
assert.deepEqual(W,JSON.parse(fs.readFileSync("weights.json","utf8")));assert.deepEqual(R,JSON.parse(fs.readFileSync("report.json","utf8")));
let checks=0,err=0;
function eq(a,b){assert.deepEqual(a,b);checks++}
class E{
 constructor(tag){this.tagName=tag;this.textContent="";this.value="";this.children=[];this.dataset={};this.attrs={};this.listeners={}}
 setAttribute(k,v){this.attrs[k]=String(v)}
 replaceChildren(...kids){this.children=kids}
 append(...kids){this.children.push(...kids)}
 addEventListener(k,f){this.listeners[k]=f}
 fire(k){this.listeners[k]()}
}
const ids={};
for(const id of [...page.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]))ids[id]=new E('div');
ids.weights.textContent=json("weights");ids.report.textContent=json("report");ids.shape.value="0";ids.color.value="0";
const cx=vm.createContext({document:{getElementById:id=>ids[id],createElement:t=>new E(t)},Float64Array});
vm.runInContext(script,cx);
const labels=["Horizontal","Vertical"],colors=["Coral","Mint"],key=(g,l,c)=>g.join(",")+"/"+l+"/"+c;
const lookup=new Map(fit.map(x=>[key(x.geometry,x.label,x.color),x]));
for(const row of fit){
 const {geometry:g,label,color}=row,vec=cx.pixels(g,label,color);
 eq(vec.reduce((s,b)=>s+b,0),g[2]*g[3]);
 const display=[];
 for(const c of ["matched","balanced"]){
  const out=cx.predict(W[c],vec),want=row.predictions[c];
  eq(out.label,want.label);
  for(let i=0;i<2;i++){const d=Math.abs(out.probabilities[i]-want.probabilities[i]);assert.ok(d<1e-12);err=Math.max(err,d);checks++;}
 }
 for(const [i,id] of ["x","y","length","thickness"].entries())ids[id].value=String(g[i]);
 ids.shape.value=String(label);ids.color.value=String(color);ids.color.fire("change");
 eq(ids.membership.textContent.startsWith("Held-out geometry"),true);
 for(let side=0;side<2;side++){
  let hue=side===0?color:1-color,other=lookup.get(key(g,label,hue));
  eq(ids["heading"+side].textContent,(side===0?"Current":"Counterfactual")+" · "+colors[hue]);
  const grid=ids["grid"+side],bits=cx.pixels(g,label,hue);
  eq(grid.children.length,144);
  for(let i=0;i<144;i++)eq(grid.children[i].dataset.tone,bits[2*i]?"0":bits[2*i+1]?"1":"empty");
  eq(grid.attrs["aria-label"].startsWith(colors[hue]+" "+labels[label].toLowerCase()+" bar"),true);
  for(const c of ["matched","balanced"]){
   const p=other.predictions[c];eq(ids[c+side].textContent,labels[p.label]+" · "+(p.label===label?"correct":"wrong"));
   eq(ids[c+"Confidence"+side].textContent,"Confidence "+(100*p.probabilities[p.label]).toFixed(4)+"%");
   eq(ids[c+side].className,"label "+(p.label===label?"good":"bad"));
  }
  eq(ids["status"+side].textContent,"True label: "+labels[label]+".");
 }
 eq(ids.outcome.textContent,"Color swap: correlated model changed its prediction; balanced model kept its prediction.");
}
ids.reset.fire("click");eq(ids.color.value,"0");eq(ids.shape.value,"0");
ids.switch.fire("click");eq(ids.color.value,"1");eq(ids.heading0.textContent,"Current · Mint");
ids.next.fire("click");eq(["x","y","length","thickness"].map(id=>Number(ids[id].value)),R.testGeometry[1]);
for(let i=0;i<R.testGeometry.length-1;i++)ids.next.fire("click");
eq(["x","y","length","thickness"].map(id=>Number(ids[id].value)),R.testGeometry[0]);
for(const [i,id] of ["x","y","length","thickness"].entries())ids[id].value=String(R.trainGeometry[0][i]);
ids.x.fire("change");eq(ids.membership.textContent,"Training geometry: not a held-out test.");
eq(ids.aggregate.children.map(t=>t.children.map(c=>c.textContent)),[
 ["Original coloring","540 / 540","540 / 540"],["Swapped colors","0 / 540","540 / 540"],["Both colors","540 / 1080","1080 / 1080"],["Training rows","3240 / 3240","3240 / 3240"],["Color-only switches","540 / 540","0 / 540"]]);
eq(ids.wrongConfidence.textContent,"99.9891%");
console.log(fit.length*2+" independent model/example checks, max probability difference",err);
console.log(checks,"mock DOM and inference assertions, both complete pixel grids, membership, wrap, reset and aggregate");
