const vm=require("node:vm"),assert=require("node:assert/strict"),fs=require("node:fs"),DATA=require("./experiment.json"),OrderMemory=require("./model.js");
const els={};
for(const id of ["a","b","q","mode","seed","swap","next","reset","phrase","split","outcome","probs","explain","scores","curve"]){
 els[id]={value:"",textContent:"",innerHTML:"",disabled:false,events:{},addEventListener(k,fn){this.events[k]=fn;}};
}
const doc={getElementById:id=>els[id]};
vm.runInNewContext(fs.readFileSync("ui.js","utf8"),{document:doc,DATA,OrderMemory});
let checks=0;function check(x){assert(x);checks++;}
function click(k){els[k].events.click();}
function change(k,v){els[k].value=String(v);els[k].events.change();}
function state(){return [Number(els.a.value),Number(els.b.value),Number(els.q.value)];}
function verify(){
 let [a,b,q]=state(),p=OrderMemory.predict(DATA,a,b,q,els.mode.value,Number(els.seed.value)),y=q===0?a:b;
 check(a!==b); check(els.outcome.textContent.includes("Expected "+DATA.words[y]+"; predicted "+DATA.words[OrderMemory.argmax(p)]));
 check(els.split.textContent.startsWith(OrderMemory.isHeld(a,b,8)?"Held-out":"Training"));
 check((els.probs.innerHTML.match(/class="prob/g)||[]).length===8);check(els.probs.innerHTML.includes("★"));
}
verify();
for(const m of ["ordered","pooled","query","last"]){
 change("mode",m);check(els.seed.disabled===(m==="query"||m==="last"));
 for(const seed of [13,29,71]){
  change("seed",seed);
  for(let i=0;i<DATA.test.length;i++){click("next");verify();let a=state();click("swap");verify();let b=state();check(a[0]===b[1]&&a[1]===b[0]&&a[2]===b[2]);click("swap");}
 }
}
click("reset");verify();check(els.mode.value==="ordered"&&els.seed.value==="13");
let seen=new Set;
for(let i=0;i<32;i++){click("next");seen.add(state().join(","));verify();}
check(seen.size===32);
change("a",els.b.value);verify();change("b",els.a.value);verify();
console.log(checks+" mock control/render checks passed");
