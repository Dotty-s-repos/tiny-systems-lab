const by=id=>document.getElementById(id);
const W=JSON.parse(by("weights").textContent),R=JSON.parse(by("report").textContent);
const labels=["Horizontal","Vertical"],colors=["Coral","Mint"],train=new Set(R.trainGeometry.map(g=>g.join(","))),test=new Set(R.testGeometry.map(g=>g.join(",")));
const geometry=()=>["x","y","length","thickness"].map(id=>Number(by(id).value));
const setGeometry=g=>["x","y","length","thickness"].forEach((id,i)=>{by(id).value=String(g[i])});
const pct=n=>(100*n).toFixed(4)+"%";
function el(tag,text){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e}
for(let side=0;side<2;side++){
 const cells=Array.from({length:144},()=>{let s=el("span");s.className="pixel";s.setAttribute("aria-hidden","true");return s});by("grid"+side).replaceChildren(...cells);
}
function readPred(name,side,vals,label){
 const p=predict(W[name],vals),out=by(name+side),conf=by(name+"Confidence"+side);
 out.textContent=labels[p.label]+(p.label===label?" · correct":" · wrong");
 out.className="label "+(p.label===label?"good":"bad");conf.textContent="Confidence "+pct(p.probabilities[p.label]);return p.label;
}
function render(){
 const g=geometry(),label=Number(by("shape").value),c=Number(by("color").value),key=g.join(",");
 by("membership").textContent=test.has(key)?"Held-out geometry: neither model saw this geometry during training.":train.has(key)?"Training geometry: not a held-out test.":"Outside the recorded split.";
 const predictions=[];
 for(let side=0;side<2;side++){
  const hue=side===0?c:1-c,vals=pixels(g,label,hue),grid=by("grid"+side);
  by("heading"+side).textContent=(side===0?"Current":"Counterfactual")+" · "+colors[hue];
  grid.setAttribute("aria-label",colors[hue]+" "+labels[label].toLowerCase()+" bar, center "+g[0]+", "+g[1]+", length "+g[2]+", thickness "+g[3]);
  [...grid.children].forEach((cell,i)=>{cell.dataset.tone=vals[2*i]?"0":vals[2*i+1]?"1":"empty"});
  predictions.push({matched:readPred("matched",side,vals,label),balanced:readPred("balanced",side,vals,label)});
  by("status"+side).textContent="True label: "+labels[label]+".";
 }
 const a=predictions[0],b=predictions[1];
 by("outcome").textContent="Color swap: correlated model "+(a.matched===b.matched?"kept":"changed")+" its prediction; balanced model "+(a.balanced===b.balanced?"kept":"changed")+" its prediction.";
}
for(const id of ["x","y","length","thickness","shape","color"])by(id).addEventListener("change",render);
by("switch").addEventListener("click",()=>{by("color").value=String(1-Number(by("color").value));render()});
by("next").addEventListener("click",()=>{const i=R.testGeometry.findIndex(g=>g.join(",")===geometry().join(","));setGeometry(R.testGeometry[(i+1)%R.testGeometry.length]);render()});
by("reset").addEventListener("click",()=>{setGeometry(R.testGeometry[0]);by("shape").value="0";by("color").value="0";render()});
const names=[["Original coloring","single-match"],["Swapped colors","flipped"],["Both colors","balanced"],["Training rows","training"]];
const rows=names.map(([name,key])=>{
 let tr=el("tr");let h=el("th",name);h.scope="row";tr.append(h,...["matched","balanced"].map(c=>{const r=R.aggregate[c][key];return el("td",r.correct+" / "+r.n)}));return tr;
});
let tr=el("tr"),h=el("th","Color-only switches");h.scope="row";tr.append(h,...["matched","balanced"].map(c=>{const a=R.aggregate[c],r=a.colorSwitchLabel0,s=a.colorSwitchLabel1;return el("td",(r.changed+s.changed)+" / "+(r.n+s.n))}));rows.push(tr);
by("aggregate").replaceChildren(...rows);by("wrongConfidence").textContent=pct(R.aggregate.matched.flipped.meanConfidence);
setGeometry(R.testGeometry[0]);render();
