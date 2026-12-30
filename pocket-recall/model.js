'use strict';
// Pocket Recall: a small deterministic conversational notebook.
// It deliberately declines unsupported requests rather than invent a fact.
function initial(){return {events:[],focus:[],listRefs:[],lastAnswer:null}}
const norm=s=>String(s).trim().replace(/\s+/g,' ').toLowerCase();
const clean=s=>String(s).trim().replace(/\s+/g,' ');
const valid=s=>s.length>0&&s.length<=80&&!/[;\n\r]/.test(s);
function active(events){
 const facts=new Map();
 for(const e of events){if(e.op==='set')facts.set(e.key,{key:e.key,label:e.label,value:e.value,revision:e.revision});else if(e.op==='remove')facts.delete(e.key)}
 return facts;
}
function event(state,op,key,label,value){
 const e={op,key,label,value,revision:state.events.length+1};
 return {...state,events:[...state.events,e]};
}
function response(state,text,focus=state.focus,kind='answer'){
 const result={text,kind,focus:[...focus]};
 return {state:{...state,focus:[...focus],lastAnswer:result},result};
}
function list(state,keys,heading='Here are the current facts:'){
 const facts=active(state.events);
 const present=keys.map(k=>facts.get(k)).filter(Boolean);
 if(!present.length)return response({...state,listRefs:[]},'I have no matching facts. Add one with: remember <subject> = <value>.',[],'empty');
 return response({...state,listRefs:present.map(f=>f.key)},heading+'\n'+present.map((f,i)=>`${i+1}. ${f.label} = ${f.value}`).join('\n'),present.map(f=>f.key));
}
function resolve(state,raw){
 const s=norm(raw),facts=active(state.events);
 if(/^#\d+$/.test(s)){let n=Number(s.slice(1));return state.listRefs[n-1]??null}
 if(s==='that'||s==='it'||s==='last'){
  const missing=state.focus.filter(k=>facts.has(k));
  return missing.length===1?missing[0]:null;
 }
 return s;
}
function transact(state,input){
 if(typeof input!=='string'||input.length>500||/[\r\n]/.test(input))return response(state,'Please use one short notebook command.',state.focus,'unsupported');
 const raw=input.trim();let m;
 if(!raw)return response(state,'Try: remember lantern = amber, what is lantern?, summary, change #1 to blue, history lantern.',state.focus,'help');
 if(/^help[?.!]?$/i.test(raw))return response(state,'Commands: remember SUBJECT = VALUE · what is SUBJECT? · summary · find WORD · change SUBJECT or #NUMBER to VALUE · forget SUBJECT · history SUBJECT · undo · repeat.',state.focus,'help');
 if(/^repeat[?.!]?$/i.test(raw))return state.lastAnswer?response(state,state.lastAnswer.text,state.lastAnswer.focus,state.lastAnswer.kind):response(state,'Nothing to repeat yet.',[],'empty');
 if(/^summary[?.!]?$/i.test(raw)||/^what do you remember[?]?$/i.test(raw))return list(state,[...active(state.events).keys()]);
 if(/^undo[?.!]?$/i.test(raw)){
  if(!state.events.length)return response(state,'There is nothing to undo.',[],'empty');
  const before=active(state.events),events=state.events.slice(0,-1),after=active(events);
  const last=state.events.at(-1);const updated=after.get(last.key);
  const text=updated?`Undid the last edit. ${updated.label} = ${updated.value}.`:`Undid the last edit. ${before.get(last.key)?.label??last.label} is no longer remembered.`;
  return response({...state,events},text,updated?[last.key]:[],'edited');
 }
 if((m=raw.match(/^remember\s+(.+?)\s*=\s*(.+)$/i))){
  const label=clean(m[1]),value=clean(m[2]),key=norm(label);
  if(!valid(label)||!valid(value)||/^#\d+$/.test(key)||['it','that','last'].includes(key))return response(state,'Use a specific short subject and value.',state.focus,'unsupported');
  const existing=active(state.events).get(key);
  if(existing&&existing.value===value)return response(state,`Already remembered: ${existing.label} = ${value}.`,[key]);
  if(existing)return response(state,`${existing.label} is already ${existing.value}. Say "change ${existing.label} to ${value}" to replace it.`,[key],'conflict');
  if(state.events.length>=512)return response(state,'The notebook has reached its 512-edit limit. Undo an edit before adding more.',state.focus,'limit');
  return response(event(state,'set',key,label,value),`Remembered: ${label} = ${value}.`,[key],'edited');
 }
 if((m=raw.match(/^(?:change|correct)\s+(.+?)\s+to\s+(.+)$/i))){
  const key=resolve(state,m[1]),value=clean(m[2]),old=active(state.events).get(key);
  if(!key||!old)return response(state,'Which known subject do you mean? Use its name or a numbered fact from the last list.',state.focus,'clarify');
  if(!valid(value))return response(state,'Use a short nonempty value.',state.focus,'unsupported');
  if(old.value===value)return response(state,`Already remembered: ${old.label} = ${value}.`,[key]);
  if(state.events.length>=512)return response(state,'The notebook has reached its edit limit. Undo an edit first.',state.focus,'limit');
  return response(event(state,'set',key,old.label,value),`Changed ${old.label} from ${old.value} to ${value}.`,[key],'edited');
 }
 if((m=raw.match(/^forget\s+(.+?)$/i))){
  const key=resolve(state,m[1]),old=active(state.events).get(key);
  if(!old)return response(state,'I do not know which remembered fact to forget. Use its exact name or a numbered fact.',state.focus,'clarify');
  if(state.events.length>=512)return response(state,'The notebook has reached its edit limit. Undo an edit first.',state.focus,'limit');
  return response(event(state,'remove',key,old.label,null),`Forgot ${old.label}. Undo can restore it.`,[],'edited');
 }
 if((m=raw.match(/^history\s+(.+?)\??$/i))){
  const key=resolve(state,m[1]),events=state.events.filter(e=>e.key===key);
  if(!key||!events.length)return response(state,'No history for that subject.',state.focus,'empty');
  return response(state,events.map(e=>`Revision ${e.revision}: ${e.label} ${e.op==='set'?'= '+e.value:'was forgotten'}`).join('\n'),active(state.events).has(key)?[key]:[]);
 }
 if((m=raw.match(/^find\s+(.+?)\??$/i))){
  const q=norm(m[1]);if(!q)return response(state,'Give a search word.',state.focus,'help');
  const keys=[...active(state.events)].filter(([k,f])=>k.includes(q)||norm(f.value).includes(q)).map(([k])=>k);
  return list(state,keys,`Matches for "${clean(m[1])}":`);
 }
 if((m=raw.match(/^(?:what is|recall)\s+(.+?)\??$/i))){
  const key=resolve(state,m[1]),f=active(state.events).get(key);
  if(f)return response(state,`${f.label} = ${f.value}.`,[key]);
  return response(state,key?`I do not have a current fact for "${clean(m[1])}".`:'Which fact? Use its name or #number from the last list.',state.focus,key?'unknown':'clarify');
 }
 return response(state,'I only know notebook commands, not general questions. Say help to see what I can do.',state.focus,'unsupported');
}
module.exports={initial,active,transact,norm};
