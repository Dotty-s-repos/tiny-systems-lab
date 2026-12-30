'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),core=require('./model.js');
let checks=0;
function eq(a,b){assert.deepEqual(a,b);checks++}
class Element{
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.textContent='';this.className='';this.value='';this.hidden=false;this.disabled=false;this.listeners={};this.scrollTop=0;this.parent=null}
 append(...items){for(let x of items){x.parent=this;this.children.push(x)}}
 replaceChildren(...items){this.children=[];this.append(...items)}
 get firstElementChild(){return this.children[0]}
 get lastElementChild(){return this.children.at(-1)}
 get scrollHeight(){return this.children.length*20}
 remove(){this.parent.children.splice(this.parent.children.indexOf(this),1)}
 addEventListener(k,fn){this.listeners[k]=fn}
 focus(){document.activeElement=this}
 trigger(k){let prevented=false;this.listeners[k]({preventDefault(){prevented=true}});return prevented}
 click(){if(!this.disabled)this.trigger('click')}
}
const html=fs.readFileSync('index.html','utf8');
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);eq(ids.length,new Set(ids).size);
const elements=Object.fromEntries(ids.map(id=>[id,new Element()]));
const document={getElementById:id=>elements[id],createElement:tag=>new Element(tag),activeElement:null};
elements['reset-panel'].hidden=true;
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);eq(scripts.length,2);eq(scripts[0].includes(fs.readFileSync('model.js','utf8')),true);eq(scripts[1].includes(fs.readFileSync('ui.js','utf8')),true);
const context=vm.createContext({document});scripts.forEach(s=>vm.runInContext(s,context));
let ref=core.initial();
const e=elements, textRows=x=>x.children.map(c=>c.textContent);
function compare(){
 const facts=core.active(ref.events), focus=ref.focus.filter(k=>facts.has(k));
 eq(textRows(e.facts),facts.size?[...facts.values()].map(f=>f.label+' = '+f.value):['No remembered facts yet.']);
 eq(textRows(e.references),ref.listRefs.length?ref.listRefs.map((k,i)=>'#'+(i+1)+' · '+(facts.has(k)?facts.get(k).label+' = '+facts.get(k).value:k+' (not currently remembered)')):['No numbered list yet.']);
 eq(e.count.textContent,'('+facts.size+')');
 eq(e['edit-count'].textContent,'('+ref.events.length+'/512)');
 eq(e.undo.disabled,ref.events.length===0);
 eq(e.facts.children.filter(c=>c.className==='focused').length,focus.length);
 eq(textRows(e.edits),ref.events.length?[...ref.events].reverse().map(x=>'Revision '+x.revision+' · '+x.label+(x.op==='set'?' = '+x.value:' forgotten')):['No edits yet.']);
 eq(e.focus.textContent,focus.length===1?'“it” refers to '+facts.get(focus[0]).label:focus.length>1?'“it” is ambiguous ('+focus.length+' focused facts)':'No single focused fact.');
}
function command(raw,button){
 const before=e.conversation.children.length;
 if(button)e[button].click();else{e.command.value=raw;eq(e.form.trigger('submit'),true)}
 const r=core.transact(ref,raw);ref=r.state;
 eq(e.conversation.children.length,Math.min(160,before+2));
 eq(e.conversation.children.at(-2).children[1].textContent,raw);
 eq(e.conversation.children.at(-1).children[1].textContent,r.result.text);
 eq(e.status.textContent,'Reply: '+r.result.kind+'.');eq(e.command.value,'');eq(document.activeElement,e.command);compare();
}
compare();eq(e.conversation.children.length,1);e.command.value='   ';eq(e.form.trigger('submit'),true);eq(e.conversation.children.length,1);
e.example.click();eq(e.command.value,'remember lantern = amber');eq(e.conversation.children.length,1);command(e.command.value);
e.example.click();eq(e.command.value,'remember moth = silver');command(e.command.value);
command('summary','summary');command('what is lantern?');command('change #2 to lilac');command('what is it?');command('history moth');command('forget #2');command('what is #2?');command('undo','undo');command('what is #2?');command('remember moth = red');command('help','help');
command('remember markup = <img src=x><b>Hello</b>');eq(e.facts.children.at(-1).textContent,'markup = <img src=x><b>Hello</b>');
e.reset.click();eq(e['reset-panel'].hidden,false);eq(document.activeElement,e.cancel);e.cancel.click();eq(e['reset-panel'].hidden,true);eq(document.activeElement,e.reset);compare();
for(let i=0;i<230;i++){
 const k='note'+(i%11),v='value '+i;
 command(core.active(ref.events).has(k)?'change '+k+' to '+v:'remember '+k+' = '+v);
 if(i%13===0)command('summary');
 if(i%19===0)command('forget '+k);
 if(i%23===0)command('undo','undo');
 if(i%17===0)command('find value');
}
eq(e.conversation.children.length,160);
e.reset.click();e.confirm.click();ref=core.initial();compare();eq(e.conversation.children.length,1);eq(e['reset-panel'].hidden,true);eq(e.status.textContent,'Session reset.');eq(document.activeElement,e.command);
e.example.click();eq(e.command.value,'remember lantern = amber');eq(e.conversation.children.length,1);
console.log(checks+' exact inline-script DOM-mock assertions, including form submission, numbered references, reset cancel/confirm, example fill, 160-message bound, text payloads and 230 generated edit sequences.');
