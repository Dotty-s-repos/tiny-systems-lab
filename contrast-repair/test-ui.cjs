const vm=require("vm"),fs=require("fs"),assert=require("node:assert/strict");
const ids=new Map(),presets=[],doc={activeElement:null};
class N{constructor(tag){this.tag=tag;this.children=[];this.style={setProperty:(k,v)=>this.style[k]=v};this.dataset={};this.listeners={};this.value="";this.disabled=false;this.hidden=false;this.label={hidden:false};this._text=""}
 append(...items){this.children.push(...items)}replaceChildren(...items){this.children=items;this._text=""}set textContent(x){this._text=x;this.children=[]}get textContent(){return this._text+this.children.map(x=>x.textContent).join("")}closest(){return this.label}addEventListener(t,cb){this.listeners[t]=cb}focus(){if(!this.disabled)doc.activeElement=this}}
doc.createElement=t=>new N(t);doc.getElementById=id=>ids.get(id);doc.querySelectorAll=()=>presets;
for(let id of ["fg","bg0","bg1","bg2","count","goal","sampleSize","reset","results","finding","apply","alternatives","receipt"]){const e=new N("div");e.id=id;ids.set(id,e)}
for(const k of ["chat","muted","mixed","edge","narrow"]){let b=new N("button");b.dataset.preset=k;presets.push(b)}
const $=id=>ids.get(id);for(const [id,val] of Object.entries({fg:"#ecebe6",bg0:"#201f1c",bg1:"#393733",bg2:"#4c493f",count:"3",goal:"4.5",sampleSize:"16"}))$(id).value=val;
vm.runInNewContext(fs.readFileSync("core.js","utf8")+"\n"+fs.readFileSync("ui.js","utf8"),{document:doc});
assert.match($("finding").textContent,/already meet/);assert.equal($("results").children.length,3);assert.equal($("apply").disabled,true);
presets.find(e=>e.dataset.preset==="edge").onclick();assert.match($("finding").textContent,/#777677/);
assert.equal($("results").children.length,1);assert.equal($("bg1").label.hidden,true);assert.equal($("apply").disabled,false);
const orig=$("fg").value;$("apply").onclick();assert.equal($("fg").value,"#777677");assert.equal(doc.activeElement.id,"reset");assert.equal($("apply").disabled,true);assert.equal($("reset").disabled,false);$("reset").onclick();assert.equal($("fg").value,orig);assert.equal(doc.activeElement.id,"apply");
presets.find(e=>e.dataset.preset==="mixed").onclick();assert.match($("finding").textContent,/No opaque sRGB/);assert.equal($("apply").disabled,true);assert.match($("receipt").value,/individual #/);assert.match($("results").textContent,/Individual repair/);
presets.find(e=>e.dataset.preset==="muted").onclick();assert.match($("finding").textContent,/Try #/);assert.equal($("results").children.length,3);
$("fg").value="blue";$("fg").listeners.input();assert.match($("finding").textContent,/six-digit/);assert.equal($("results").children.length,0);assert.equal($("receipt").value,"");$("fg").value="#647d87";$("fg").listeners.input();assert.match($("finding").textContent,/Try #/);
$("count").value="2";$("count").listeners.input();assert.equal($("results").children.length,2);assert.equal($("bg2").label.hidden,true);
$("sampleSize").value="32";$("sampleSize").listeners.input();assert.equal($("results").style["--sample-size"],"32px");
presets.find(e=>e.dataset.preset==="narrow").onclick();assert.match($("finding").textContent,/#737383/);assert.match($("alternatives").textContent,/Best ramp: none/);assert.equal($("apply").disabled,false);
$("apply").onclick();assert.match($("finding").textContent,/already meet/);assert.equal($("fg").value,"#737383");$("reset").onclick();assert.equal($("fg").value,"#8ecf8e");
console.log("UI mock verified preset, hidden fields, repair/undo focus, invalid/recovered input, ratio receipts and sample size");
