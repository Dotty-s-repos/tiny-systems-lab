'use strict';
const data=JSON.parse(document.getElementById('data').textContent);
const $=id=>document.getElementById(id);
const categories=['copy','held','invalid','empty','truncated'];
const names={copy:'Training copy',held:'Held out',invalid:'Malformed',empty:'Empty',truncated:'Truncated'};
function node(tag,text){const e=document.createElement(tag);e.textContent=text;return e}
function render(){
  const mode=$('mode').value,seed=Number($('seed').value),order=Number($('order').value),cat=$('category').value;
  const runs=data.runs.filter(r=>r.mode===mode),run=runs.find(r=>r.seed===seed),row=run.rows[order];
  $('split').textContent=mode==='random'?'72 randomly selected words are withheld.':'72 words are withheld by root–tail pair, across all three joining vowels.';
  $('train').textContent=run.train.join(' · ');$('held').textContent=run.held.join(' · ');
  $('comparison').replaceChildren();
  for(let d=0;d<=6;d++){
    const rs=runs.map(r=>r.rows[d]),total=key=>rs.reduce((s,r)=>s+r[key],0),tr=node('tr','');
    if(d===order)tr.setAttribute('aria-current','true');
    const label=node('th',String(d));label.setAttribute('scope','row');tr.append(label);
    [(total('nll')/3).toFixed(4),(100*total('correct')/total('denominator')).toFixed(1)+'%',...categories.map(c=>String(rs.reduce((s,r)=>s+r.counts[c],0)))].forEach(v=>tr.append(node('td',v)));
    $('comparison').append(tr);
  }
  $('metrics').textContent='Loss '+row.nll.toFixed(4)+' nats/character · '+row.correct+'/'+row.denominator+' next characters correct · '+row.contexts+' contexts · '+row.unique_held+' distinct held words generated (of 72).';
  $('bar').replaceChildren();categories.forEach(c=>{const e=node('span','');e.className=c;e.style.width=(row.counts[c]/10)+'%';$('bar').append(e)});
  $('counts').textContent=categories.map(c=>names[c]+': '+row.counts[c]).join(' · ')+' (1,000 samples)';
  const subset=row.samples.filter(s=>cat==='all'||s[1]===cat);$('samples').replaceChildren();
  subset.forEach(([w,c])=>{const li=node('li',(w||'(empty)')+' — '+names[c]);li.dataset.cat=c;$('samples').append(li)});
  $('sample-note').textContent=subset.length+' of the first 40 shown'+(subset.length?'':'; none in this preview')+'. Full counts above include all 1,000.';
}
['mode','seed','order','category'].forEach(id=>$(id).addEventListener('change',render));render();
