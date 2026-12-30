"use strict";
const $=id=>document.getElementById(id), M=OrderMemory, N=DATA.words.length;
for(const k of ["a","b"])$(k).innerHTML=DATA.words.map((w,i)=>'<option value="'+i+'">'+w+'</option>').join("");
function val(id){return Number($(id).value);}
function state(){return [val("a"),val("b"),val("q")];}
const labels={ordered:"Ordered neural",pooled:"Pooled neural",query:"Query only",last:"Last word + query"};
function render(){
 const [a,b,q]=state(),mode=$("mode").value,seed=val("seed"),neural=mode==="ordered"||mode==="pooled";
 $("seed").disabled=!neural;
 const p=M.predict(DATA,a,b,q,mode,seed), correct=q===0?a:b, pred=M.argmax(p);
 $("phrase").textContent=DATA.words[a]+" · "+DATA.words[b]+" · "+(q===0?"FIRST?":"SECOND?");
 $("split").textContent=M.isHeld(a,b,N)?"Held-out pair · absent from training":"Training pair";
 $("outcome").textContent="Expected "+DATA.words[correct]+"; predicted "+DATA.words[pred]+" ("+(p[pred]*100).toFixed(2)+"%). "+(pred===correct?"Correct.":"Incorrect.");
 $("probs").innerHTML=p.map((v,i)=>'<div class="prob'+(i===correct?' correct':'')+'"><span>'+DATA.words[i]+(i===correct?' ★':'')+'</span><div class="track" aria-hidden="true"><div class="fill" style="width:'+100*v+'%"></div></div><span>'+((100*v).toFixed(2))+'%</span></div>').join("");
 $("explain").textContent=mode==="ordered"?"Separate first and second slots preserve the difference when you swap.":mode==="pooled"?"Swap the animals: every predicted probability stays exactly the same.":mode==="query"?"Only the query marker is visible to this predictor.":"Only the second animal and the query marker are visible.";
 const m=DATA.models.find(m=>m.mode===mode&&m.seed===seed);
 $("curve").innerHTML=m?'<table><thead><tr><th>Step</th><th>Train loss</th><th>Held loss</th><th>Held correct /32</th></tr></thead><tbody>'+m.curve.map(([e,tr,te])=>'<tr><td>'+e+'</td><td>'+tr.loss.toFixed(4)+'</td><td>'+te.loss.toFixed(4)+'</td><td>'+te.correct+'</td></tr>').join("")+'</tbody></table>':"Choose an ordered or pooled neural predictor.";
}
function setPrompt(a,b,q){$("a").value=String(a);$("b").value=String(b);$("q").value=String(q);render();}
function changed(k){let [a,b,q]=state();if(a===b){if(k==="a")b=(a+1)%N;else a=(b+1)%N;}setPrompt(a,b,q);}
for(const k of ["a","b","q","mode","seed"])$(k).addEventListener("change",()=>changed(k));
$("swap").addEventListener("click",()=>{let [a,b,q]=state();setPrompt(b,a,q);});
$("next").addEventListener("click",()=>{let r=state(),i=DATA.test.findIndex(t=>t.every((v,j)=>v===r[j]));setPrompt(...DATA.test[(i+1)%DATA.test.length]);});
function reset(){$("mode").value="ordered";$("seed").value="13";setPrompt(0,1,0);}
$("reset").addEventListener("click",reset);
$("scores").innerHTML=[...DATA.baselines,...DATA.models].map(m=>'<tr><th scope="row">'+(m.name||labels[m.mode]+" · "+m.seed)+'</th><td>'+m.train.correct+'</td><td>'+m.test.correct+'</td><td>'+m.test.first+'</td><td>'+m.test.second+'</td><td>'+m.test.loss.toFixed(4)+'</td></tr>').join("");
reset();
