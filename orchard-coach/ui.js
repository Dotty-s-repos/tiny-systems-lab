(()=>{
'use strict';
const C=Coach,$=id=>document.getElementById(id);
let b=[15,4,1],p=[];
const label=['Greedy immediate','Two-step lookahead',...MODELS.map(x=>'Learned seed '+x.seed),'Exact search'];
const policies=[C.greedy,C.twoStep,...MODELS.map(m=>(b,p)=>C.infer(m,b,p)),C.exact];
const groups=(g)=>new Set(g.map(v=>v.join(',')));
const train=groups(SPLIT.train_groups),test=groups(SPLIT.test_groups),orch=groups(SPLIT.orchard_groups),actual=new Set(C.orchardVectors().map(v=>v.join(',')));
function tableRows(){
 const r=RESULTS,sa=r.baselines.synthetic_holdout,oa=r.baselines.orchard_holdout;
 const rows=[
  [label[0],sa.greedy_rollout,oa.greedy_rollout,oa.greedy],
  [label[1],sa.two_step_rollout,oa.two_step_rollout,oa.two_step],
  ...r.runs.map((x,i)=>[label[i+2],x.synthetic_holdout_rollout,x.orchard_holdout_rollout,x.orchard_holdout]),
  [label[5],{optimal:245,n:245},{optimal:54,n:54,mean_regret:0},{optimal:2160,n:2160}]
 ];
 $('summary').innerHTML=rows.map(([name,s,o,a])=>'<tr><th scope="row">'+name+'</th><td>'+s.optimal+'/'+s.n+'</td><td>'+o.optimal+'/'+o.n+'</td><td>'+a.optimal+'/'+a.n+'</td><td>'+o.mean_regret.toFixed(2)+'</td></tr>').join('');
}
const say=s=>{$('status').textContent=s};
function render(){
 for(let i=0;i<3;i++){$('base'+i).value=String(b[i]);$('a'+i).disabled=p.length===4}
 const key=b.slice().sort((a,b)=>a-b).join(',');
 $('split').textContent=actual.has(b.join(','))?'Actual Orchard holdout':orch.has(key)?'Reserved Orchard family (non-game permutation)':test.has(key)?'Synthetic holdout':train.has(key)?'Training family':'Outside recorded splits';
 $('prefix').textContent=p.length?p.map(a=>C.actions[a]).join(' → '):'No gestures yet';
 $('score').textContent=C.score(b,p)+' points earned · '+(4-p.length)+(p.length===3?' gesture left':' gestures left');
 $('undo').disabled=!p.length;$('clear').disabled=!p.length;
 const q=C.exact(b,p),full=C.score(b,p)+(q.length?Math.max(...q):0);
 $('reference').textContent=p.length===4?'Phrase complete. Final score '+full+'. Undo or clear to explore more.':'Best attainable total from this prefix: '+full+' points.';
 const estimates=p.length<4?MODELS.map(m=>C.infer(m,b,p)):[];
 $('choices').innerHTML=p.length<4?[0,1,2].map(a=>'<tr'+(q[a]===Math.max(...q)?' class="highlight"':'')+'><th scope="row">'+C.actions[a]+'</th><td>'+C.reward(b,p,a)+'</td><td><b>'+q[a]+'</b>'+(q[a]===Math.max(...q)?' best':'')+'</td>'+estimates.map(e=>'<td>'+e[a].toFixed(2)+(C.argmax(e)===a?' ★':'')+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="6">No remaining gesture.</td></tr>';
 $('rollouts').innerHTML=policies.map((policy,i)=>{
 const run=C.rollout(b,p,policy),loss=full-run.total;
 return '<tr><th scope="row">'+label[i]+'<span class="seq">'+(run.path.slice(p.length).map(a=>C.actions[a]).join(' → ')||'—')+'</span></th><td>'+run.total+'</td><td'+(loss?' class="loss"':'')+'>'+loss+'</td></tr>';
 }).join('');
}
for(let i=0;i<3;i++){
 $('base'+i).innerHTML=C.values.map(v=>'<option value="'+v+'">'+v+'</option>').join('');
 $('base'+i).addEventListener('change',()=>{const v=Number($('base'+i).value);if(C.values.includes(v)){b[i]=v;render();say('New value case.')}});
 $('a'+i).addEventListener('click',()=>{if(p.length===4)return;p.push(i);render();say(C.actions[i]+' recorded.');if(p.length===4)$('undo').focus()});
}
for(const [id,v] of [['greedycase',[15,4,1]],['shortcase',[3,3,12]],['seedcase',[15,2,2]]]){
 $(id).addEventListener('click',()=>{b=v.slice();p=[];render();say('Example loaded. Prefix cleared.')});
}
$('undo').addEventListener('click',()=>{p.pop();render();say('Removed last gesture.');if(!p.length)$('a0').focus()});
$('clear').addEventListener('click',()=>{p=[];render();say('Prefix cleared.');$('a0').focus()});
tableRows();render();
})();
