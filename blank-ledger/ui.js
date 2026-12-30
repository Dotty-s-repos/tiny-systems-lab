'use strict';
const $=id=>document.getElementById(id),presets=JSON.parse($('preset-data').textContent);
let ix=0,aa,bb,choice=-1;
function el(tag,text){const e=document.createElement(tag);e.textContent=text;return e}
function load(i){ix=i;aa=presets[ix].a.slice();bb=presets[ix].b.slice();choice=-1;$('feedback').textContent='';render()}
function label(v){return v==='pending'?'Pending':v==='withheld'?'Withheld':v==='na'?'Not applicable':String(v)}
function render(){
 const p=presets[ix],r=compare(aa,bb),changed=aa.some((v,i)=>v!==p.a[i])||bb.some((v,i)=>v!==p.b[i]);
 $('presets').replaceChildren();presets.forEach((x,i)=>{const b=el('button',x.title);b.setAttribute('aria-current',String(i===ix));b.addEventListener('click',()=>{load(i);$('presets').children[i].focus()});$('presets').append(b)});
 $('scope').textContent=changed?'Edited example; original question disabled.':'Original example. Try editing any cell to see what changes.';
 $('ledger').replaceChildren();p.rows.forEach((name,i)=>{const tr=el('tr',''),th=el('th',name);th.setAttribute('scope','row');tr.append(th);[aa,bb].forEach((arr,j)=>{const td=el('td',''),sel=el('select','');sel.setAttribute('aria-label',name+' day '+(j+1));for(const v of [0,1,2,3,4,5,'pending','withheld','na']){const opt=el('option',label(v));opt.value=String(v);sel.append(opt)}
 sel.value=String(arr[i]);sel.addEventListener('change',()=>{arr[i]=/^\d$/.test(sel.value)?Number(sel.value):sel.value;choice=-1;$('feedback').textContent='';render();$('ledger').children[i].children[j+1].children[0].focus()});td.append(sel);tr.append(td)});$('ledger').append(tr)});
 for(const [tag,d] of [['left',r.left],['right',r.right]]){
  $(tag+'-total').textContent=(d.complete?'Complete total: ':'Recorded subtotal: ')+d.recorded;
  $(tag+'-info').textContent=d.known+'/'+d.applicable+' applicable recorded · '+d.zero+' measured zero · '+d.pending+' pending · '+d.withheld+' withheld · '+d.na+' N/A.';
 }
 $('paired').textContent=r.paired.rows?r.paired.first+' → '+r.paired.second:'No shared observed rows';
 $('paired-info').textContent=r.paired.rows+' rows with measured values on both days.'+(r.paired.change===null?' No paired comparison.':' Recorded change: '+(r.paired.change>0?'+':'')+r.paired.change+'.');
 $('warning').textContent=r.allChange!==null?'Complete same-scope change: '+(r.allChange>0?'+':'')+r.allChange+'.':!r.sameScope?'Different applicable rows; no full like-for-like change.':'Incomplete totals; no full change can be stated.';
 $('wrong').textContent='Treating all missing cells as zero would show '+r.left.recorded+' → '+r.right.recorded+' with apparent change '+(r.right.recorded-r.left.recorded)+'. '+(r.allChange===null?'This comparison is not justified as a full like-for-like change.':'Here both records genuinely are complete on the same scope, so that arithmetic is supported.');
 $('question').textContent=p.question;$('answers').replaceChildren(el('legend','Choose a conclusion'));
 p.choices.forEach((s,i)=>{const label=el('label',''),input=el('input','');input.type='radio';input.name='answer';input.value=String(i);input.disabled=changed;input.checked=choice===i;input.addEventListener('change',()=>{choice=i;$('feedback').textContent=''});label.append(input);label.append(el('span',' '+s));$('answers').append(label)});
 $('check').disabled=changed;
}
$('check').addEventListener('click',()=>{if(choice<0){$('feedback').textContent='Choose a conclusion first.';return}const p=presets[ix];$('feedback').textContent=choice===p.correct?'Correct. '+p.explain:'Not quite. '+p.explain});
$('reset').addEventListener('click',()=>load(ix));load(0);
