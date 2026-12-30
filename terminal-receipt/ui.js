'use strict';
(()=>{const M=ReceiptModel,$=id=>document.getElementById(id),st={custom:null,preset:0,width:12};
const set=(id,t)=>$(id).textContent=t;
const current=()=>[...M.presets[st.preset].rows,...(st.custom?[st.custom]:[])];
function render(){
 let rows;try{rows=current().map(([k,v])=>M.format(k,v,st.width))}catch(e){set('status',e.message);return false}
 set('naive',rows.map(x=>x.naive).join('\n'));set('correct',rows.map(x=>x.correct).join('\n'));
 const bad=rows.filter(x=>x.unitDivider!==x.cellDivider).length;
 set('summary',bad+' of '+rows.length+' naive rows miss the model column; all '+rows.length+' cell-padded rows reach '+st.width+'.');
 $('rows').replaceChildren();for(const x of rows){let tr=document.createElement('tr');let values=[x.label,x.labelMeasure.units,x.labelMeasure.glyphs,x.labelMeasure.cells,x.unitDivider,x.cellDivider];values.forEach((v,i)=>{let td=document.createElement(i===0?'th':'td');if(i===0)td.setAttribute('scope','row');else td.className='number';if(i===4)td.className+=' '+(x.unitDivider===x.cellDivider?'fixed':'problem');td.textContent=String(v);tr.appendChild(td)});$('rows').appendChild(tr)}
 $('json').value=JSON.stringify({model:'curated-cells-v1',width:st.width,rows},null,2);$('remove').disabled=!st.custom;return true
}
function change(patch,ok){const prev={...st};Object.assign(st,patch);if(render()){set('status',ok);return true}Object.assign(st,prev);$('preset').value=String(st.preset);$('width').value=String(st.width);return false}
 M.presets.forEach((p,i)=>{let o=document.createElement('option');o.value=String(i);o.textContent=p.name;$('preset').appendChild(o)});
 $('preset').addEventListener('change',()=>change({preset:Number($('preset').value)},'Desk changed.'));
 $('width').addEventListener('change',()=>change({width:$('width').value===''?NaN:Number($('width').value)},'Column width changed.'));
 $('custom').addEventListener('submit',e=>{e.preventDefault();change({custom:[$('label').value,$('value').value]},'Custom row applied.')});
 $('remove').addEventListener('click',()=>change({custom:null},'Custom row removed.'));
 render();
})();
