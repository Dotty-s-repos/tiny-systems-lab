const assert=require('assert/strict'),M=require('./model.js'),O=require('./oracle.json');
let count=0;function eq(a,b){assert.deepEqual(a,b);count++}
eq(M.states().length,144);eq(M.actions.length,10);eq(O.transitions.length,1440);
const sceneToText=new Map(),textToScene=new Map(),classByView={},countChanges={},countSame={},noops={};
for(const {state,facts} of O.states){
  eq(M.scene(state),facts);
  const k=M.key(state),t=M.describe(facts);
  eq(M.describe(M.scene(state)),t);
  if(sceneToText.has(k))eq(sceneToText.get(k),t);
  if(textToScene.has(t))eq(textToScene.get(t),k);
  sceneToText.set(k,t);textToScene.set(t,k);
  (classByView[state.view]??=new Set()).add(k);
  eq(t.includes('Switches '),state.view==='cutaway');
  eq(t.includes('Path ')||t.includes('No active path.'),state.view!=='case');
  eq(M.route(state),state.source==='off'?[]:state.view==='case'?M.scene({...state,view:'trace'}).route:facts.route);
}
for(const [s,a,n,f] of O.transitions){
  const prev=JSON.stringify(s);
  const actual=M.step(s,a);
  eq(actual,n);eq(M.scene(actual),f);eq(JSON.stringify(s),prev);
  const changed=M.key(s)!==M.key(actual);
  // Every changed visible scene MUST have a changed description, and every
  // unchanged visible scene MUST keep its description.
  eq(M.describe(M.scene(s))!==M.describe(M.scene(actual)),changed);
  const bucket=changed?countChanges:countSame;bucket[s.view]=(bucket[s.view]||0)+1;
  noops[s.view]=(noops[s.view]||0)+(JSON.stringify(s)===JSON.stringify(actual)?1:0);
}
eq(Object.fromEntries(Object.entries(classByView).map(([k,v])=>[k,v.size])),O.report.view_classes);
eq(countChanges,O.report.visible_changes);eq(countSame,O.report.visible_unchanged);eq(noops,O.report.state_noop);
for(let i=0;i<144;i++)for(let j=0;j<144;j++){
  const x=O.states[i].state,y=O.states[j].state;
  eq(M.key(x)===M.key(y),M.describe(M.scene(x))===M.describe(M.scene(y)));
}
assert.throws(()=>M.step(M.blank(),{type:'flip',value:4}));count++;
assert.throws(()=>M.scene({...M.blank(),bits:[0,0,0,9]}));count++;
console.log(count.toLocaleString('en-US')+' assertions passed; '+textToScene.size+' distinct view-specific descriptions');
console.log(O.report);
