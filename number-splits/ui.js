(()=>{
const $=id=>document.getElementById(id),d=JSON.parse($('data').textContent),M=NumberSplits;
const fmt=(v,n)=>'<td><span style="--p:'+(100*v/n).toFixed(2)+'%">'+v+' / '+n+'</span></td>';
const header='<thead><tr><th scope="col">Split</th><th scope="col">One-hot<br>categorical</th><th scope="col">One-hot<br>ordinal</th><th scope="col">Thermometer<br>categorical</th><th scope="col">Thermometer<br>ordinal</th></tr></thead>';
$('split').innerHTML=d.splits.map(s=>'<option>'+s.seed+'</option>').join('');$('split').value='827';
for(let id of ['a','b'])$(id).innerHTML=Array.from({length:10},(_,i)=>'<option>'+i+'</option>').join('');
$('a').value='3';$('b').value='7';
function scores(){
 const metric=$('metric').value,newSplits=d.splits.slice(1);
 const row=(label,vals,n)=>'<tr><th scope="row">'+label+'</th>'+vals.map(v=>fmt(v,n)).join('')+'</tr>';
 const agg=M.aggregate(newSplits,metric);
 $('scores').innerHTML=header+'<tbody>'+d.splits.map((s,i)=>row(s.seed+(i?'':' (original)'),M.summary(s,metric),96)).join('')+row('Five new splits',agg,480)+row('All six (descriptive)',M.aggregate(d.splits,metric),576)+'</tbody>';
 $('explain').textContent='Five new splits: '+agg.map((n,i)=>M.conditions[i].join(' / ')+' '+n+'/480').join('; ')+'.';
}
function detail(){
 const s=d.splits.find(s=>s.seed===+$('split').value),a=+$('a').value,b=+$('b').value,rep=M.caseReport(s,a,b);
 let grid='<thead><tr><th scope="col">a/b</th>'+Array.from({length:10},(_,i)=>'<th scope="col">'+i+'</th>').join('')+'</tr></thead><tbody>';
 for(let i=0;i<10;i++){grid+='<tr><th scope="row">'+i+'</th>';for(let j=0;j<10;j++){const held=s.testIndices.includes(i*10+j);grid+='<td class="'+(held?'test':'train')+(i===a&&j===b?' sel':'')+'" aria-label="'+i+' plus '+j+', '+(held?'held out':'training')+'">'+(held?'H':'T')+'</td>'}grid+='</tr>'}
 $('mask').innerHTML=grid+'</tbody>';
 $('detail').innerHTML='<div class="tag">'+(rep.held?'Held-out pair':'Training pair')+'</div><h2>'+a+' + '+b+' = '+rep.target+'</h2><div class="scroll"><table aria-label="Saved model predictions"><thead><tr><th scope="col">Model</th><th scope="col">Prediction</th><th scope="col">Reverse</th></tr></thead><tbody>'+rep.predictions.map(r=>'<tr><th scope="row">'+r.mode+' '+r.objective+' · '+r.seed+'</th><td class="'+(r.value===rep.target?'em':'')+'">'+r.value+(r.value!==rep.target?' ×':'')+'</td><td>'+r.reverse+(r.reverse!==rep.target?' ×':'')+'</td></tr>').join('')+'</tbody></table></div>';
}
$('metric').addEventListener('change',scores);['split','a','b'].forEach(id=>$(id).addEventListener('change',detail));scores();detail();
})();
