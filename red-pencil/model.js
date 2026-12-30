const RedPencil=(()=>{
const fields=['ink','drawer'];
const allowed={ink:['moss','coral','violet'],drawer:['A','B','C']};
const add=(id,field,value)=>({id,op:'add',field,value});
const cut=(id,target)=>({id,op:'withdraw',target});
const cards=[
 {title:'A second envelope',story:'One ink record was copied; a red pencil withdrew the original numbered record. Copies share its number.',events:[add('a','ink','moss'),add('b','drawer','A'),cut('c','a'),add('d','ink','coral'),add('a','ink','moss')],order:[0,1,2,3,4]},
 {title:'Before the envelope',story:'The withdrawal reaches the desk before the record it names. It must still be remembered.',events:[add('a','drawer','B'),cut('b','a'),add('c','drawer','C'),add('d','ink','violet')],order:[1,2,3,0]},
 {title:'Two slips, same color',story:'Two independent numbered slips have the same ink. Withdrawing one is not withdrawing the other.',events:[add('a','ink','moss'),add('b','ink','moss'),add('c','drawer','B'),cut('d','a')],order:[0,1,2,3]},
 {title:'The disputed tray',story:'Two distinct active slips disagree about the drawer. A later arrival cannot silently choose the answer.',events:[add('a','drawer','A'),add('b','drawer','C'),add('c','ink','violet'),add('d','drawer','A')],order:[0,1,2,3]},
 {title:'One number, two originals',story:'Two different payloads have the same record number. Reject that number instead of picking whichever arrived first.',events:[add('a','ink','moss'),add('a','ink','violet'),add('b','drawer','B'),add('c','ink','coral'),cut('d','z')],order:[1,2,0,3,4]}
];
function key(e){return e.op==='add'?'add:'+e.field+':'+e.value:'withdraw:'+e.target}
function valid(e){
 if(!e||typeof e.id!=='string'||!(/^[a-z][a-z0-9]{0,7}$/).test(e.id))return false;
 return e.op==='add'?fields.includes(e.field)&&allowed[e.field].includes(e.value):e.op==='withdraw'&&typeof e.target==='string'&&/^[a-z][a-z0-9]{0,7}$/.test(e.target);
}
function reduce(events){
 let by=new Map(),invalid=0;
 for(let e of events){if(!valid(e)){invalid++;continue;}if(!by.has(e.id))by.set(e.id,new Map());let variants=by.get(e.id);variants.set(key(e),e);}
 let collisions=[],additions=[],withdrawals=[];
 for(let [id,variants] of by){if(variants.size!==1){collisions.push(id);continue;}let e=variants.values().next().value;(e.op==='add'?additions:withdrawals).push(e);}
 const active=additions.filter(e=>!withdrawals.some(w=>w.target===e.id)).sort((a,b)=>a.id.localeCompare(b.id));
 let pending=[],wrongTarget=[];
 for(let w of withdrawals){if(!by.has(w.target))pending.push(w.target);else if(!additions.some(e=>e.id===w.target))wrongTarget.push(w.target);}
 let slots=fields.map(field=>{let evidence=active.filter(e=>e.field===field),values=[...new Set(evidence.map(e=>e.value))].sort();return {field,ids:evidence.map(e=>e.id),values,kind:values.length===0?'blank':values.length===1?'one':'conflict'}});
 return {slots,collisions:collisions.sort(),pending:[...new Set(pending)].sort(),wrongTarget:[...new Set(wrongTarget)].sort(),invalid};
}
// Deliberately naive alternative: event arrival overwrites the value for the field;
// a withdrawal only removes a visible exact-ID slip. It loses tombstones.
function naive(events){
 const slots={ink:null,drawer:null};
 for(let e of events){if(!valid(e))continue;if(e.op==='add')slots[e.field]=e;else for(let f of fields)if(slots[f]?.id===e.target)slots[f]=null;}
 return fields.map(f=>slots[f]?.value||'blank');
}
return {fields,cards,reduce,naive,valid,key};
})();
if(typeof module!=='undefined')module.exports=RedPencil;
