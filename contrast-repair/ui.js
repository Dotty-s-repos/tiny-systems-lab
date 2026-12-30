"use strict";
const $=id=>document.getElementById(id),C=ContrastBench,labels=["Panel","Hover","Selected"];
const presets={chat:["#ecebe6",["#201f1c","#393733","#4c493f"],4.5],muted:["#647d87",["#18343e","#254956","#335765"],4.5],mixed:["#707675",["#151f21","#f4efdf","#63675d"],7],edge:["#777777",["#ffffff"],4.5],narrow:["#8ecf8e",["#000000","#fbfbfb"],4.5]};
let previous=[],last=null;
function make(tag,text,cls){let n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function resultLabel(r,g){return r.toFixed(3)+":1 · "+(r>=g?"meets target":"below target")}
function sample(hex,bg,label){const e=make("div",undefined,"sample");e.style.color=hex;e.style.backgroundColor=bg;e.append(make("strong",label+" "+hex),make("span","The library closes at dusk."),make("em","Find the missing note →"));return e}
function render(){
 const count=Number($("count").value),g=Number($("goal").value),fg=$("fg").value,bgs=Array.from({length:count},(_,i)=>$("bg"+i).value);
 for(let i=0;i<3;i++)$("bg"+i).closest("label").hidden=i>=count;
 $("results").style.setProperty("--sample-size",$("sampleSize").value+"px");
 $("reset").disabled=!previous.length;
 let a;try{a=C.exactSearch(fg,bgs,g)}catch(e){last=null;$("finding").textContent=e.message;$("apply").disabled=true;$("alternatives").textContent="";$("results").replaceChildren();$("receipt").value="";return}
 last=a;const {original,best,dark,light,rampBest}=a;
 let summary=original.passes?"All "+count+" surface"+(count===1?"":"s")+" already meet "+g+":1.":best?"Try "+best.color+" (closest RGB code, squared change "+best.distance2+"); every surface meets "+g+":1.":"No opaque sRGB color reaches "+g+":1 on every surface. See individual repairs below; some surfaces may need a different background.";
 $("finding").textContent=summary;$("apply").disabled=!best||original.passes;
 $("alternatives").textContent="Dark ramp: "+(dark?dark.color+" · worst "+dark.worst.toFixed(3)+":1":"no solution")+"; light ramp: "+(light?light.color+" · worst "+light.worst.toFixed(3)+":1":"no solution")+". Best ramp: "+(rampBest?rampBest.color+" · squared change "+rampBest.distance2:"none") +".";
 const receipt=["COLOR CONTRAST RECEIPT","Target: "+g+":1, unrounded", "Original foreground: "+original.fg,"Suggested foreground: "+(best?best.color:"no opaque sRGB code")];
 const rows=bgs.map((bg,i)=>{
  const row=make("article",undefined,"surface"),head=make("div",undefined,"surface-head"),name=make("strong",labels[i]+" "+original.bgs[i]),data=make("div");
  let r=original.ratios[i],individual=best?null:C.exactSearch(original.fg,[original.bgs[i]],g).best,s=best?.ratios[i]??individual?.ratios[0];
  const a=make("span","Original "+resultLabel(r,g),r>=g?"yes":"no");data.append(a);if(typeof s==="number")data.append(make("span"," · "+(best?"Suggested":"Individual")+" "+resultLabel(s,g),s>=g?"yes":"no"));head.append(name,data);
  let samples=make("div",undefined,"samples");samples.append(sample(original.fg,original.bgs[i],"Original"));
  if(best)samples.append(sample(best.color,original.bgs[i],"Suggested"));else if(individual)samples.append(sample(individual.color,original.bgs[i],"Individual repair"));else samples.append(make("p","No opaque sRGB foreground can meet this target on this surface.","sample"));
  row.append(head,samples);receipt.push(labels[i]+" "+original.bgs[i]+": original "+resultLabel(r,g)+(typeof s==="number"?"; "+(best?"suggested "+best.color:"individual "+individual.color)+" "+resultLabel(s,g):""));return row
 });
 $("results").replaceChildren(...rows);receipt.push("Method: full opaque sRGB search, minimizing squared RGB code distance; not a perceptual metric. Ramp comparisons: 256 rounded steps toward black and white.","Opaque solid colors only; not a whole-page accessibility assessment.");$("receipt").value=receipt.join("\n")
}
function preset(k){const [f,b,g]=presets[k];previous=[];$("fg").value=f;b.forEach((v,i)=>$("bg"+i).value=v);$("count").value=String(b.length);$("goal").value=String(g);render()}
for(const b of document.querySelectorAll("[data-preset]"))b.onclick=()=>preset(b.dataset.preset);
for(const id of ["fg","bg0","bg1","bg2","count","goal","sampleSize"])$(id).addEventListener("input",()=>{if(id!=="sampleSize")previous=[];render()});
$("apply").onclick=()=>{if(!last?.best||last.original.passes)return;previous.push($("fg").value);$("fg").value=last.best.color;render();$("reset").focus()};
$("reset").onclick=()=>{if(previous.length){$("fg").value=previous.pop();render();$("apply").focus()}};
render();
