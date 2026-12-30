const $=id=>document.getElementById(id);
function element(tag,text,cls){let e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e}
let theme=null,result=null,previous=null;
function render(){
 result=analyze(theme);
 $('summary').textContent=result.rows.filter(r=>r.pass).length+' / '+result.rows.length+' checks meet their specified goal.';
 $('rows').replaceChildren();
 for(let r of result.rows){
  let row=element('article','','row'),left=element('div','','facts');
  left.append(element('strong',r.label),element('span',r.role+' → '+r.ink+' on '+r.bg));
  let sample=element('div','Sample button label','sample');sample.style.color=theme.palette[r.ink];sample.style.backgroundColor=theme.palette[r.bg];
  let pass=element('div',(r.pass?'Pass':'Fail')+' · '+r.ratio.toFixed(3)+':1 (goal '+r.goal+':1)',r.pass?'good':'bad');
  row.append(left,sample,pass);$('rows').append(row)
 }
 $('solution').textContent=result.feasible?result.count+' passing palette assignments; '+result.minimumCount+' use the minimum '+result.minChanges+' changed role(s). Recommended worst ratio/goal: '+result.bestMargin.toFixed(4)+'.':'No passing assignment using this fixed palette and these shared roles. Expand the palette or split the conflicting role; no change has been made.';
 $('roles').replaceChildren();
 result.roles.forEach(r=>{
  let t=element('div','','role');t.append(element('strong',r.role+': '),element('span','current '+r.current+'; passing '+(r.choices.map(c=>c.ink).join(', ')||'none')+(result.feasible?'; recommended '+result.repair[r.role]:'')));$('roles').append(t)
 });
 $('apply').disabled=!result.feasible||!result.minChanges;
 $('undo').disabled=!previous;
 $('input').value=JSON.stringify(theme,null,2);$('output').value=$('input').value;
}
function loadTheme(d,description){validate(d);theme=JSON.parse(JSON.stringify(d));previous=null;$('intro').textContent=description;render()}
presets.forEach(p=>{let b=element('button',p.name);b.type='button';b.addEventListener('click',()=>loadTheme(p.theme,p.description));$('presets').append(b)});
$('load').addEventListener('click',()=>{try{loadTheme(JSON.parse($('input').value),'Custom theme.');}catch(e){$('summary').textContent='Invalid theme: '+e.message+' Previous valid theme is unchanged.'}});
$('apply').addEventListener('click',()=>{if(!result.feasible||!result.minChanges)return;previous=JSON.parse(JSON.stringify(theme));theme.roles={...result.repair};render();$('undo').focus()});
$('undo').addEventListener('click',()=>{if(!previous)return;theme=previous;previous=null;render();$('apply').focus()});
loadTheme(presets[0].theme,presets[0].description);
