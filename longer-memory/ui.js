"use strict";
const $=id=>document.getElementById(id), M=BoundaryCopy;
$("words").innerHTML=Array.from({length:6},(_,i)=>'<label id="label'+i+'">Word '+(i+1)+'<select id="w'+i+'">'+DATA.words.map((w,j)=>'<option value="'+j+'">'+w+'</option>').join("")+'</select></label>').join("");
function prompt(){return Array.from({length:Number($("length").value)},(_,i)=>Number($("w"+i).value));}
function q(){return Number($("q").value);}
function setPrompt(s,query){$("length").value=String(s.length);$("q").value=String(query);s.forEach((v,i)=>$("w"+i).value=String(v));render();}
function slots(s,mode,query){let sorted=mode==="boundary"&&query===1?s.slice().reverse():s;return Array.from({length:6},(_,i)=>'<span class="slot'+(i>=4?' blind':'')+'">'+(i+1)+': '+(i<sorted.length?DATA.words[sorted[i]]:'—')+(i>=4?' (untrained)':'')+'</span>').join("");}
function render(){
 const s=prompt(),query=q(),seed=Number($("seed").value),y=query?s[s.length-1]:s[0];
 for(let i=0;i<6;i++)$("label"+i).hidden=i>=s.length;
 $("phrase").textContent=s.map(v=>DATA.words[v]).join(" · ")+" · "+(query?"LAST?":"FIRST?");
 $("tag").textContent=({train:"Training group",held:"Recorded held-out short group",long:"Recorded length-extrapolation group","other-long":"Other long group · not in measured test set","other-short":"Other short group · not in measured test set"})[M.split(DATA,s)];
 let desc=[];
 for(const [mode,suffix] of [["absolute","A"],["boundary","B"]]){
  const p=M.predict(DATA,s,query,mode,seed),best=M.argmax(p);
  $("slots"+suffix).innerHTML=slots(s,mode,query);
  $("prediction"+suffix).textContent="Predicted "+DATA.words[best]+" ("+(100*p[best]).toFixed(2)+"%). "+(best===y?"Correct.":"Incorrect.");
  $("probs"+suffix).innerHTML=p.map((v,i)=>'<div class="prob'+(i===y?' correct':'')+'"><span>'+DATA.words[i]+(i===y?' ★':'')+'</span><div class="track" aria-hidden="true"><div class="fill" style="width:'+100*v+'%"></div></div><span>'+(100*v).toFixed(2)+'%</span></div>').join("");
  desc.push(DATA.words[best]);
 }
 $("answer").textContent="Expected "+DATA.words[y]+". Absolute predicts "+desc[0]+"; query-aligned predicts "+desc[1]+".";
}
function next(kind){const s=prompt(),query=q(),rows=DATA.rows[kind],ix=rows.findIndex(([r,t])=>t===query&&r.join(",")===s.join(","));setPrompt(...rows[(ix+1)%rows.length]);}
$("next").addEventListener("click",()=>next("long"));$("short").addEventListener("click",()=>next("held"));
$("cycle").addEventListener("click",()=>{let s=prompt();s[s.length-1]=(s[s.length-1]+1)%DATA.words.length;setPrompt(s,q());});
$("swap").addEventListener("click",()=>setPrompt(prompt().reverse(),q()));
function reset(){$("seed").value="13";setPrompt([0,1,2,3,4,5],1);}
$("reset").addEventListener("click",reset);
for(const id of ["length","q","seed",...Array.from({length:6},(_,i)=>"w"+i)])$(id).addEventListener("change",render);
$("metrics").innerHTML=DATA.models.map(m=>{let [a,b]=[0,1].map(q=>Object.values(m.scores.long.lengths).reduce((sum,x)=>sum+x[q][0],0));return '<tr><th scope="row">'+(m.mode==="absolute"?"Absolute":"Query-aligned")+' · '+m.seed+'</th><td>'+m.scores.train.correct+'</td><td>'+m.scores.held.correct+'</td><td>'+a+'</td><td>'+b+'</td><td>'+m.scores.long.correct+'</td></tr>'}).join("");
reset();
