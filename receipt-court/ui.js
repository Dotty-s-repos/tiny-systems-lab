(()=>{
const $=id=>document.getElementById(id);let current=0;
for(const [i,c] of Court.cases.entries()){const option=document.createElement('option');option.value=i;option.textContent=c.title;$('case').appendChild(option);}
function invalidate(){$('result').hidden=true;$('notice').textContent='Receipt changed. Judge again for a fresh verdict.';}
function load(){current=Number($('case').value)||0;let c=Court.cases[current];$('title').textContent=c.title;$('story').textContent=c.story;$('draft').value=c.draft;invalidate();}
function judge(){
 let v=Court.review($('draft').value,Court.cases[current].truth);
 $('present').textContent=v.present+'/4';$('exact').textContent=v.exact+'/4';
 $('slots').replaceChildren();
 for(let s of v.slots){const card=document.createElement('div');card.className='slot '+s.state;const heading=document.createElement('strong');heading.textContent=s.field+' — '+s.state.toUpperCase();const line=document.createElement('div');line.textContent='Observed: '+(s.observed.join(', ')||'(omitted)')+' · source: '+s.expected+(s.duplicates?' · '+s.duplicates+' duplicate(s) ignored':'');card.append(heading,line);$('slots').appendChild(card);}
 $('errors').textContent=v.errors.length?'Invalid line(s): '+v.errors.map(e=>e.line).join(', ')+'. Check spelling and allowed values.':'';
 $('result').hidden=false;
 $('notice').textContent=v.clean?'All four bindings agree with the fictional source.':v.present+' of 4 slots named; '+v.exact+' of 4 exact. '+(v.errors.length?'Syntax errors remain.':'Check the differences below.');
}
$('case').addEventListener('change',load);$('draft').addEventListener('input',invalidate);$('check').addEventListener('click',judge);$('reset').addEventListener('click',load);$('clear').addEventListener('click',()=>{$('draft').value='';invalidate();});
$('case').value='0';load();
})();
