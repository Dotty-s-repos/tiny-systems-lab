const Court=(()=>{
'use strict';
const fields=['author','custodian','publisher','permission'];
const values={author:['Ivy','Moss','Pip','none','?'],custodian:['Ivy','Moss','Pip','none','?'],publisher:['Ivy','Moss','Pip','none','?'],permission:['workshop','public','denied','none','?']};
const status=['missing','uncertain','exact','wrong','conflict'];
const cases=[
 {title:'The borrowed lantern',story:'Ivy designed the lantern. Moss keeps it in her drawer. Ivy alone may display it at the workshop.',truth:['Ivy','Moss','Ivy','workshop'],draft:'author=Ivy\ncustodian=Moss\npublisher=Ivy\npermission=workshop'},
 {title:'The borrowed signature',story:'Pip sketched the ferry. Ivy stores the sketch. Pip alone approved public display.',truth:['Pip','Ivy','Pip','public'],draft:'author=Ivy\ncustodian=Pip\npublisher=Ivy\npermission=public'},
 {title:'No permit is not a blank permit',story:'Moss designed the stamp and Pip holds it. No one has publication authority; external display was explicitly denied.',truth:['Moss','Pip','none','denied'],draft:'author=Moss\ncustodian=Pip\npermission=?'},
 {title:'Two copies disagree',story:'Ivy drew the pond map; Pip keeps it. Ivy approves workshop display only. The second copy of the receipt disagrees.',truth:['Ivy','Pip','Ivy','workshop'],draft:'author=Ivy\ncustodian=Pip\npublisher=Ivy\npermission=workshop\npermission=public'},
 {title:'Nothing in the drawer',story:'Pip made a paper badge and keeps no physical copy: there is no custodian. Moss may publish it publicly.',truth:['Pip','none','Moss','public'],draft:'author=Pip\ncustodian=none\npublisher=Moss\npermission=public\npublisher=Moss'}
];
function parse(source){
 const items=fields.map(()=>[]),errors=[];
 String(source).split(/\r?\n/).forEach((line,i)=>{
  if(!line.trim())return;
  let match=line.match(/^\s*([a-z]+)\s*=\s*([A-Za-z?]+)\s*$/);
  if(!match||!fields.includes(match[1])||!values[match[1]].includes(match[2])) {errors.push({line:i+1,text:line});return;}
  items[fields.indexOf(match[1])].push(match[2]);
 });
 return {items,errors};
}
function classify(list,expected){
 const set=new Set(list);
 if(set.size===0)return 'missing';
 if(set.size>1)return 'conflict';
 if(set.has('?'))return 'uncertain';
 return set.has(expected)?'exact':'wrong';
}
function review(source,truth){
 const {items,errors}=parse(source);
 const slots=items.map((list,i)=>({field:fields[i],expected:truth[i],observed:[...new Set(list)],state:classify(list,truth[i]),duplicates:list.length-new Set(list).size}));
 return {slots,errors,present:slots.filter(s=>s.state!=='missing').length,exact:slots.filter(s=>s.state==='exact').length,clean:errors.length===0&&slots.every(s=>s.state==='exact')};
}
return {fields,values,status,cases,parse,classify,review};
})();
if(typeof module!=='undefined')module.exports=Court;
