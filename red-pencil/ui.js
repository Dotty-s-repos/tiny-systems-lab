(()=>{
const $=id=>document.getElementById(id),C=RedPencil;let caseIndex=0,order=[],step=0;
for(let [i,c] of C.cards.entries()){let o=document.createElement('option');o.value=i;o.textContent=c.title;$('case').appendChild(o)}
function reset(mode){let c=C.cards[caseIndex];let base=c.events.map((_,i)=>i);order=mode==='reverse'?base.reverse():mode==='shuf'?c.order.slice():base;step=0;render()}
function load(){caseIndex=Number($('case').value)||0;reset('shuf')}
function make(tag,cls,text){let e=document.createElement(tag);e.className=cls;e.textContent=text;return e}
function render(){
 let c=C.cards[caseIndex],arr=order.map(i=>c.events[i]),prefix=arr.slice(0,step),r=C.reduce(prefix),q=C.naive(prefix);
 $('title').textContent=c.title;$('story').textContent=c.story;$('step').max=order.length;$('step').value=step;$('progress').textContent=step+' / '+order.length+' envelopes received';$('back').disabled=step===0;$('next').disabled=step===order.length;$('all').disabled=step===order.length;
 $('events').replaceChildren();arr.forEach((e,i)=>{$('events').appendChild(make('div','slip '+(i<step?'arrived':'waiting')+(e.op==='withdraw'?' withdraw':''),'#'+(i+1)+' · '+(i<step?'received':'waiting')+' · '+e.id+' · '+(e.op==='add'?e.field+' = '+e.value:'WITHDRAW '+e.target)))});
 $('keeper').replaceChildren();r.slots.forEach(s=>$('keeper').appendChild(make('div','slot '+s.kind,s.field+': '+(s.values.join(' / ')||'(blank)')+' · '+s.kind+(s.ids.length?' · slips '+s.ids.join(', '):''))));
 $('warnings').textContent=[r.collisions.length?'Collided IDs: '+r.collisions.join(', '):'',r.pending.length?'Pending targets: '+r.pending.join(', '):'',r.wrongTarget.length?'Invalid target: '+r.wrongTarget.join(', '):'',r.invalid?'Malformed envelopes: '+r.invalid:''].filter(Boolean).join('\n');
 $('quick').replaceChildren();q.forEach((v,i)=>$('quick').appendChild(make('div','slot',C.fields[i]+': '+v)));
 let same=r.slots.every((s,i)=>(s.values.length===0?'blank':s.values.length===1?s.values[0]:'conflict')===q[i]);$('compare').textContent=same?'The displayed values agree so far.':'The two clerks disagree.';if(step===order.length)$('compare').textContent+=' All arrivals examined.';
}
$('case').addEventListener('change',load);for(let m of ['orig','reverse','shuf'])$(m).addEventListener('click',()=>reset(m));$('step').addEventListener('input',()=>{step=Number($('step').value);render()});$('next').addEventListener('click',()=>{step=Math.min(step+1,order.length);render()});$('back').addEventListener('click',()=>{step=Math.max(step-1,0);render()});$('all').addEventListener('click',()=>{step=order.length;render()});$('case').value='0';load();
})();
