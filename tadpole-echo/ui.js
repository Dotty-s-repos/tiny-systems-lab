"use strict";
const D=JSON.parse(document.getElementById("data").textContent),C=EchoModel,$=id=>document.getElementById(id),notes=C.names;
for(const n of ["weights","report","audit"])D[n]=JSON.parse(new TextDecoder().decode(bytes64(D[n+"File"])));
let current,mode,motif,heldIndex=-1,ctx,bankPromise,sources=[],finishTimer=0,generation=0,playButton=null;
const heldKeys=new Set(D.report.held.map(a=>a.join(",")));
function el(tag,text,cls){let n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function setInput(m,n){$("mode").value=String(m);n.forEach((x,i)=>$("n"+i).value=String(x));render()}
function stopAudio(silent=false){const restore=document.activeElement===$("stop");generation++;for(const s of sources){try{s.stop()}catch(_){}}sources=[];clearTimeout(finishTimer);$("stop").disabled=true;if(restore&&playButton)playButton.focus();if(!silent)$("audioStatus").textContent="Stopped.";playButton=null;}
function notePad(n,kind,sub){let e=el("div",undefined,"pad"+(kind?" "+kind:""));e.append(el("strong",notes[n]));if(sub)e.append(el("small",sub));return e}
function render(){
 stopAudio(true);$("audioStatus").textContent="Ready to hear this call.";
 mode=Number($("mode").value);motif=[0,1,2].map(i=>Number($("n"+i).value));
 current=C.predict(D.weights,mode,motif);const target=C.target(mode,motif),got=current.map(p=>p.note);
 let matches=got.filter((n,i)=>n===target[i]).length;
 $("membership").textContent=heldKeys.has(motif.join(","))?"Held-out motif: not seen in training.":"Training motif: included among the 162 training motifs.";
 const children=[el("span","Call","tag"),...motif.map(n=>notePad(n)),el("span","Tadpole","tag"),...got.map((n,i)=>notePad(n,n===target[i]?"correct":"wrong",n===target[i]?"Correct":"Expected "+notes[target[i]])),el("span","Rule","tag"),...target.map(n=>notePad(n))];
 $("score").replaceChildren(...children);$("result").textContent=matches===3?"All three notes match.":matches+" of 3 notes match. The rule says "+target.map(n=>notes[n]).join(" · ")+".";
 const columns=current.map((p,i)=>{const col=el("div",undefined,"probcol");col.append(el("strong","Reply "+(i+1)+" · "+notes[p.note]));p.probs.forEach((q,j)=>{const r=el("div",undefined,"barline"),m=el("div",undefined,"meter"),bar=el("i");bar.style.width=(q*100)+"%";m.append(bar);r.append(el("span",notes[j]),m,el("span",(q*100).toFixed(1)+"%"));col.append(r)});return col});
 $("probs").replaceChildren(...columns);
}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function bytes64(s){const bin=atob(s),raw=new Uint8Array(bin.length);for(let i=0;i<raw.length;i++)raw[i]=bin.charCodeAt(i);return raw}
async function hear(which){
 stopAudio(true);const token=generation;playButton=$(which==="model"?"playModel":"playTarget");
 $("stop").disabled=false;$("audioStatus").textContent="Preparing six-note sample bank…";
 const response=which==="model"?current.map(p=>p.note):C.target(mode,motif);
 const sequence=[...motif,...response],starts=[0,.30,.60,1.20,1.50,1.80];
 try{
  ctx??=new (window.AudioContext||window.webkitAudioContext)();
  await ctx.resume();
  if(!bankPromise){const raw=bytes64(D.audio);bankPromise=ctx.decodeAudioData(raw.buffer).catch(e=>{bankPromise=null;throw e})}
  const bank=await bankPromise;if(token!==generation)return;
  if(Math.abs(bank.duration-1.5)>.003)throw Error("Sample length mismatch");
  const t=ctx.currentTime+.06;sequence.forEach((n,i)=>{const s=ctx.createBufferSource();sources.push(s);s.buffer=bank;s.connect(ctx.destination);s.start(t+starts[i],n*.25,.25)});
  $("audioStatus").textContent="Playing call, then "+(which==="model"?"the trained model.":"the exact rule.");
  finishTimer=setTimeout(()=>{if(token!==generation)return;sources=[];const restore=document.activeElement===$("stop");$("stop").disabled=true;if(restore&&playButton)playButton.focus();playButton=null;$("audioStatus").textContent="Playback complete."},2200);
 }catch(e){if(token===generation){stopAudio(true);$("audioStatus").textContent="Audio unavailable: "+e.message}}
}
for(let i=0;i<3;i++){const s=$("n"+i);notes.forEach((n,j)=>{const o=el("option",n);o.value=String(j);s.append(o)});s.addEventListener("change",render)}
$("mode").addEventListener("change",render);
$("miss1").onclick=()=>setInput(0,[2,4,2]);$("miss2").onclick=()=>setInput(0,[2,3,3]);
$("held").onclick=()=>{heldIndex=(heldIndex+1)%D.report.held.length;setInput(mode,D.report.held[heldIndex])};
$("playModel").onclick=()=>hear("model");$("playTarget").onclick=()=>hear("target");$("stop").onclick=()=>stopAudio();
const fixed=D.report.history.at(-1).held,rows=[{seed:D.report.seed,final:fixed},...D.audit.other_seeds];
function tr(arr){const t=el("tr");arr.forEach(x=>t.append(el("td",String(x))));return t}
for(const r of rows)$("metrics").append(tr([r.seed,Math.round(r.final.exact*162)+"/162",Math.round(r.final.note*486)+"/486"]));
for(const h of D.report.history)$("history").append(tr([h.epoch,Math.round(h.train.exact*486)+"/486",Math.round(h.held.exact*162)+"/162",h.held.loss.toFixed(4)]));
for(const a of D.files){const b=el("a",a.label,"download");b.href="data:application/octet-stream;base64,"+(a.base64||D[a.ref]);b.download=a.name;$("downloads").append(b)}
setInput(0,[2,4,2]);
