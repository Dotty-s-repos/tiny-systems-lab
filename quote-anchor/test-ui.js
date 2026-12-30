const vm=require("node:vm"),fs=require("node:fs"),assert=require("node:assert/strict"),QuoteAnchor=require("./model"),DEMOS=require("./demos.json");
let checks=0;const check=x=>{assert(x);checks++;};let els={},doc={activeElement:null,getElementById:k=>els[k],createElement:tag=>make(tag)};
function make(tag){return {tag,children:[],attrs:{},events:{},value:"",innerHTML:"",textContent:"",selectionStart:0,selectionEnd:0,disabled:false,setAttribute(k,v){this.attrs[k]=v;},append(e){this.children.push(e);},replaceChildren(){this.children=[];},addEventListener(k,f){this.events[k]=f;},focus(){doc.activeElement=this;},setSelectionRange(a,b){this.selectionStart=a;this.selectionEnd=b;},select(){this.setSelectionRange(0,this.value.length);}};}
for(const id of ["old","revised","demo","loadDemo","demoNote","capture","selectAll","captureStatus","quote","json","import","resolve","jump","status","matches","note"])els[id]=make(id);
vm.runInNewContext(fs.readFileSync("ui.js","utf8"),{document:doc,QuoteAnchor,DEMOS});
const click=id=>els[id].events.click(),change=(id,v)=>{els[id].value=String(v);els[id].events.change();};
for(let i=0;i<DEMOS.length;i++){
 change("demo",i);let d=DEMOS[i],a=JSON.parse(els.json.value),r=QuoteAnchor.resolve(d.revised,a);
 check(els.quote.textContent===d.quote);check(els.matches.children.length===r.results.length);check(els.jump.disabled===!r.suggested);
 for(let j=0;j<r.results.length;j++){els.matches.children[j].children[2].events.click();let e=els.revised;check(e.value.slice(e.selectionStart,e.selectionEnd)===d.quote);check(doc.activeElement===e);}
 if(r.suggested){click("jump");check(els.revised.selectionStart===r.suggested.start);}
 els.revised.value="Changed text";els.revised.events.input();check(els.matches.children.length===0&&els.jump.disabled);click("resolve");check(els.status.textContent.startsWith("No exact"));
}
let original="🌿 <frog> & snail";els.old.value=original;els.revised.value="prefix "+original;click("selectAll");check(els.old.selectionEnd===original.length);click("capture");check(els.quote.textContent===original);click("resolve");click("jump");check(els.revised.value.slice(els.revised.selectionStart,els.revised.selectionEnd)===original);
let saved=els.json.value;els.json.value="{bad";click("import");check(els.captureStatus.textContent.includes("Previous anchor unchanged"));check(els.quote.textContent===original);els.json.value=saved;click("import");click("resolve");check(!els.jump.disabled);
els.old.setSelectionRange(1,2);click("capture");check(els.captureStatus.textContent.includes("Previous anchor unchanged"));check(els.quote.textContent===original);
console.log(checks+" mock UI checks, all six examples, JSON, Unicode, stale review and literal text");
