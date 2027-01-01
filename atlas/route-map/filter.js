'use strict';
const normalize=text=>String(text).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[’‘]/g,"'");
function matches(row,state){
  const words=normalize(state.query).trim().split(/\s+/).filter(Boolean);
  return (!state.district||row.district===state.district)&&(!state.status||row.status===state.status)&&words.every(word=>normalize(row.text).includes(word));
}
function counts(rows){
 return {total:rows.length,read:rows.filter(r=>r.status==='read').length,solo:rows.filter(r=>r.status==='solo').length,joint:rows.filter(r=>r.status==='joint').length};
}
function mount(doc){
 const $=id=>doc.getElementById(id);
 const groups=[...doc.querySelectorAll('#groups .group')];
 const rows=groups.flatMap(g=>[...g.querySelectorAll('.stop')].map(el=>({el,group:g,district:g.dataset.district,status:el.dataset.status,text:el.textContent+' '+g.dataset.district})));
 const update=()=>{
   const state={query:$('query').value,district:$('district').value,status:$('status').value};
   const visible=rows.filter(r=>matches(r,state));
   for(const r of rows)r.el.hidden=!visible.includes(r);
   for(const g of groups)g.hidden=!visible.some(r=>r.group===g);
   const n=counts(visible);
   $('summary').textContent=n.total+' of '+rows.length+' stops · '+n.read+' observed · '+n.solo+' solo · '+n.joint+' cooperated';
   $('empty').hidden=n.total!==0;
 };
 $('query').addEventListener('input',update);
 for(const id of ['district','status'])$(id).addEventListener('change',update);
 $('reset').addEventListener('click',()=>{for(const id of ['query','district','status'])$(id).value='';update();$('query').focus()});
 $('controls').hidden=false;
 update();
}
if(typeof module!=='undefined')module.exports={matches,counts,mount};
else mount(document);
