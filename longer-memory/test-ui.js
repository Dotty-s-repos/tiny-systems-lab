const vm=require("node:vm"),assert=require("node:assert/strict"),fs=require("node:fs"),DATA=require("./experiment.json"),BoundaryCopy=require("./model.js");
const els={};
for(const k of ["length","q","seed","words","next","short","cycle","swap","reset","phrase","tag","answer","slotsA","slotsB","predictionA","predictionB","probsA","probsB","metrics",...Array.from({length:6},(_,i)=>"w"+i),...Array.from({length:6},(_,i)=>"label"+i)])els[k]={value:"0",hidden:false,textContent:"",innerHTML:"",events:{},addEventListener(k,f){this.events[k]=f;}};
vm.runInNewContext(fs.readFileSync("ui.js","utf8"),{document:{getElementById:k=>els[k]},DATA,BoundaryCopy});
let checks=0;const check=(v)=>{assert(v);checks++};
const click=k=>els[k].events.click(),change=(k,v)=>{els[k].value=String(v);els[k].events.change();};
const s=()=>Array.from({length:Number(els.length.value)},(_,i)=>Number(els["w"+i].value));
function verify(){
 const r=s(),q=Number(els.q.value),seed=Number(els.seed.value),y=q?r.at(-1):r[0];
 check(els.answer.textContent.startsWith("Expected "+DATA.words[y]));
 for(let i=0;i<6;i++)check(els["label"+i].hidden===(i>=r.length));
 for(const [m,k] of [["absolute","A"],["boundary","B"]]){
  const p=BoundaryCopy.predict(DATA,r,q,m,seed);check(els["prediction"+k].textContent.includes(DATA.words[BoundaryCopy.argmax(p)]));
  check((els["probs"+k].innerHTML.match(/class="prob/g)||[]).length===8);
  check((els["slots"+k].innerHTML.match(/class="slot/g)||[]).length===6);
 }
}
verify();
for(let seed of [13,29,71]){
 change("seed",seed);
 for(let l=2;l<=6;l++){
  change("length",l);
  for(let q of [0,1]){
   change("q",q);verify();const before=s();
   click("cycle");verify();check(s().at(-1)===(before.at(-1)+1)%8);
   if(l>=5)check(BoundaryCopy.predict(DATA,before,q,"absolute",seed).every((v,i)=>v===BoundaryCopy.predict(DATA,s(),q,"absolute",seed)[i]));
   const z=s();click("swap");verify();check(s().join(",")===z.reverse().join(","));
  }
 }
}
for(let kind of ["short","next"]){for(let i=0;i<20;i++){click(kind);verify();check(els.tag.textContent.startsWith("Recorded"));}}
click("reset");verify();check(s().join(",")==="0,1,2,3,4,5");
console.log(checks+" mock UI checks");
