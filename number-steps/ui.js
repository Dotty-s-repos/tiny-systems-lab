(()=>{
const d=JSON.parse(document.getElementById('data').textContent),M=NumberSteps;
const $=id=>document.getElementById(id);
const mode=$('mode'),objective=$('objective'),seed=$('seed'),a=$('a'),b=$('b');
const opts=Array.from({length:10},(_,i)=>'<option>'+i+'</option>').join('');
a.innerHTML=opts;b.innerHTML=opts;a.value='3';b.value='7';
const label=(m,o)=>(m==='onehot'?'One-hot':'Thermometer')+' · '+(o==='categorical'?'Categorical':'Ordinal');
$('summaries').innerHTML=['onehot','thermometer'].flatMap(m=>['categorical','ordinal'].map(o=>{
 const runs=d.runs.filter(r=>r.mode===m&&r.objective===o);
 const sum=k=>runs.reduce((s,r)=>s+r.heldout[k],0);
 return '<article class="card"><h3>'+label(m,o)+'</h3><div class="big">'+sum('correct')+' / 96</div><div>exact held-out predictions</div><div class="fine">Carry classification: '+sum('carry_correct')+' / 96<br>Training: 204 / 204</div></article>';
})).join('');
function render(){
 const run=d.runs.find(r=>r.mode===mode.value&&r.objective===objective.value&&r.seed===Number(seed.value));
 if(!run)throw Error('Unknown model');
 const x=Number(a.value),y=Number(b.value),pred=M.infer(run,x,y),rev=M.infer(run,y,x),target=x+y,correct=pred===target;
 $('case').innerHTML='<div class="tag">'+M.caseStatus(d,x,y)+'</div><div class="eq">'+x+' + '+y+' = '+target+'</div><p>Model: <strong>'+pred+'</strong> · '+(correct?'exact':'wrong by '+Math.abs(pred-target))+'<br>Reverse order: '+rev+' · '+(pred===rev?'same prediction':'different prediction')+'<br>Carry classification: '+((pred>=10)===(target>=10)?'correct':'incorrect')+'</p>';
 $('model-score').textContent='Training: '+run.train.correct+' / '+run.train.n+' exact. Held out: '+run.heldout.correct+' / '+run.heldout.n+' exact; '+run.heldout.carry_correct+' / '+run.heldout.n+' carry classifications correct.';
 let matrix='<thead><tr><th scope="col">a / b</th>'+Array.from({length:10},(_,i)=>'<th scope="col">'+i+'</th>').join('')+'</tr></thead><tbody>';
 for(let r=0;r<10;r++){matrix+='<tr><th scope="row">'+r+'</th>';for(let c=0;c<10;c++){
  const v=M.infer(run,r,c),ok=v===r+c,hold=d.testIndices.includes(r*10+c);
  matrix+='<td class="'+(ok?'good':'bad')+(hold?' hold':'')+(r===x&&c===y?' sel':'')+'" aria-label="'+r+' plus '+c+', predicted '+v+', '+(ok?'exact':'wrong; correct '+(r+c))+', '+(hold?'held out':'training')+'">'+v+(ok?'':'×')+'</td>';
 }matrix+='</tr>'}matrix+='</tbody>';$('matrix').innerHTML=matrix;
}
[mode,objective,seed,a,b].forEach(e=>e.addEventListener('change',render));render();
})();
