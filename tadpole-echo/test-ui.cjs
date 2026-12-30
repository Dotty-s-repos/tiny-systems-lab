const fs=require("fs"),vm=require("vm"),assert=require("node:assert/strict");
const html=fs.readFileSync("listen.html","utf8"),data=html.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/)[1];
const ids=new Map();class Node{
 constructor(t){this.tag=t;this.children=[];this.style={};this.handlers={};this.value="";this.disabled=false;this.txt=""}
 append(...n){this.children.push(...n)}replaceChildren(...n){this.children=n;this.txt=""}
 get textContent(){return this.txt+this.children.map(n=>n.textContent).join("")}set textContent(t){this.txt=t;this.children=[]}
 focus(){document.activeElement=this}addEventListener(t,f){this.handlers[t]=f}
}
for(const id of ["data","mode","n0","n1","n2","miss1","miss2","held","playModel","playTarget","stop","membership","score","result","audioStatus","probs","history","metrics","downloads"])ids.set(id,new Node("div"));
const $=id=>ids.get(id);$("data").textContent=data;
const calls=[],all=[];
class Audio{
 constructor(){this.currentTime=5;this.destination={};this.resume=async()=>{}}
 async decodeAudioData(raw){assert(raw.byteLength>1000);return {duration:1.5}}
 createBufferSource(){const s={connect(){},start(...a){calls.push(a)},stop(){s.stopped=true}};all.push(s);return s}
}
let timers=new Map(),tid=0;
const document={getElementById:$,createElement:t=>new Node(t)};
const context={document,window:{AudioContext:Audio},atob,TextDecoder,setTimeout:f=>{timers.set(++tid,f);return tid},clearTimeout:i=>timers.delete(i),console};
vm.runInNewContext(fs.readFileSync("inference.js","utf8")+"\n"+fs.readFileSync("ui.js","utf8"),context);
assert.match($("result").textContent,/2 of 3/);assert.match($("membership").textContent,/Held-out/);assert.match($("score").textContent,/Expected E4/);
assert.equal($("probs").children.length,3);assert.equal($("metrics").children.length,3);
$("miss2").onclick();assert.match($("result").textContent,/2 of 3/);assert.match($("score").textContent,/Expected G4/);
$("mode").value="1";$("mode").handlers.change();assert.match($("result").textContent,/All three/);
$("held").onclick();assert.match($("membership").textContent,/Held-out/);
$("miss1").onclick();
(async()=>{
 await $("playModel").onclick();assert.equal(calls.length,6);assert.equal(calls[5][1],.75);assert.equal(calls[0][1],.5);assert.equal($("stop").disabled,false);
 $("stop").focus();$("stop").onclick();assert.equal(document.activeElement,$("playModel"));assert(all.every(s=>s.stopped));assert.equal($("stop").disabled,true);
 await $("playTarget").onclick();assert.equal(calls[11][1],.5);assert.equal(calls[9][0]-calls[6][0]>1.19,true);
 $("mode").focus();for(const f of timers.values())f();assert.equal(document.activeElement,$("mode"));assert.match($("audioStatus").textContent,/Playback complete/);assert.equal($("stop").disabled,true);
 assert.equal($("downloads").children.length,8);
 console.log("Mock UI: known misses, held membership, rules, note probabilities, playback offsets and stop/finish, all 8 downloads.")
})().catch(e=>{console.error(e);process.exit(1)})
