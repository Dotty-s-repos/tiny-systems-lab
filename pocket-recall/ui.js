'use strict';
(() => {
const core=PocketRecall, get=id=>document.getElementById(id);
const el=Object.fromEntries(['conversation','command','form','status','example','help','summary','undo','reset','reset-panel','cancel','confirm','count','focus','facts','references','edits','edit-count'].map(id=>[id,get(id)]));
let state=core.initial(), exampleIndex=0;
const examples=['remember lantern = amber','remember moth = silver','summary','change #2 to lilac','what is it?','history moth','forget moth','undo'];
function row(target,text,cls=''){const item=document.createElement('li');item.textContent=text;item.className=cls;target.append(item)}
function message(role,text){const item=document.createElement('article'),label=document.createElement('strong'),body=document.createElement('span');item.className=role;label.textContent=role==='user'?'You':'Pocket Recall';body.textContent=text;item.append(label,body);el.conversation.append(item);while(el.conversation.children.length>160)el.conversation.firstElementChild.remove();el.conversation.scrollTop=el.conversation.scrollHeight}
function render(){
 const facts=core.active(state.events);
 el.count.textContent='('+facts.size+')';
 const focused=state.focus.filter(k=>facts.has(k));
 el.focus.textContent=focused.length===1?'“it” refers to '+facts.get(focused[0]).label:focused.length>1?'“it” is ambiguous ('+focused.length+' focused facts)':'No single focused fact.';
 el.facts.replaceChildren();el.references.replaceChildren();el.edits.replaceChildren();
 if(!facts.size)row(el.facts,'No remembered facts yet.');
 for(const [k,f] of facts)row(el.facts,f.label+' = '+f.value,focused.includes(k)?'focused':'');
 if(!state.listRefs.length)row(el.references,'No numbered list yet.');
 state.listRefs.forEach((k,i)=>{const f=facts.get(k);row(el.references,'#'+(i+1)+' · '+(f?f.label+' = '+f.value:k+' (not currently remembered)'),f?'':'missing')});
 el['edit-count'].textContent='('+state.events.length+'/512)';
 if(!state.events.length)row(el.edits,'No edits yet.');
 for(const e of [...state.events].reverse())row(el.edits,'Revision '+e.revision+' · '+e.label+(e.op==='set'?' = '+e.value:' forgotten'));
 el.undo.disabled=!state.events.length;
}
function submit(raw){
 if(!raw.trim()){el.status.textContent='Enter a command or try an example.';el.command.focus();return}
 message('user',raw);const outcome=core.transact(state,raw);state=outcome.state;
 message('bot',outcome.result.text);el.status.textContent='Reply: '+outcome.result.kind+'.';
 render();el.command.value='';el.command.focus();
}
el.form.addEventListener('submit',e=>{e.preventDefault();submit(el.command.value)});
el.help.addEventListener('click',()=>submit('help'));el.summary.addEventListener('click',()=>submit('summary'));el.undo.addEventListener('click',()=>submit('undo'));
el.example.addEventListener('click',()=>{el.command.value=examples[exampleIndex++%examples.length];el.command.focus()});
el.reset.addEventListener('click',()=>{el['reset-panel'].hidden=false;el.cancel.focus()});
el.cancel.addEventListener('click',()=>{el['reset-panel'].hidden=true;el.reset.focus()});
el.confirm.addEventListener('click',()=>{state=core.initial();exampleIndex=0;el.conversation.replaceChildren();el['reset-panel'].hidden=true;el.command.value='';el.status.textContent='Session reset.';welcome();render();el.command.focus()});
function welcome(){message('bot','Hello! I’m a local, rule-based notebook. Try “remember lantern = amber” or Help. The example button fills a command without sending it. Recent conversation shows up to 160 messages; the facts and edit list retain the full current notebook.')}
welcome();render();
})();
