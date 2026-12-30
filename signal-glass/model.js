'use strict';
// Visual descriptions are derived from the *current view*, not stale selection
// controls, and not hidden internal state. No DOM dependency.
const sources=['off','amber','teal'], views=['case','cutaway','trace'];
const blank=()=>({source:'off',view:'case',bits:[0,0,0,0]});
const gates=['A','B','C','D'];
const choices=[['C','D'],['C','D'],['E','F'],['E','F']];
function valid(s){
  return s && sources.includes(s.source) && views.includes(s.view) &&
    Array.isArray(s.bits) && s.bits.length===4 && s.bits.every(x=>x===0||x===1);
}
function route(s){
  if(!valid(s)) throw Error('Invalid board');
  if(s.source==='off') return [];
  const first=s.source==='amber'?'A':'B';
  const middle=choices[gates.indexOf(first)][s.bits[gates.indexOf(first)]];
  const last=choices[gates.indexOf(middle)][s.bits[gates.indexOf(middle)]];
  return [first,middle,last];
}
function scene(s){
  const r=route(s);
  const lit=r.length?r[2]:null;
  // Fields not shown in a view are absent, deliberately not read aloud.
  const v={view:s.view,source:s.source,lit};
  if(s.view!=='case') v.route=r;
  if(s.view==='cutaway') v.switches=gates.map((g,i)=>g+'→'+choices[i][s.bits[i]]);
  return v;
}
function describe(v){
  const prefix={case:'Closed case. Internal switches and paths hidden.',
    cutaway:'Cutaway. All four switches visible.',
    trace:'Trace view. Only the illuminated path is shown; inactive switches hidden.'}[v.view];
  let result=prefix+' '+(v.source==='off'?'No input or output lamp is lit.':v.source[0].toUpperCase()+v.source.slice(1)+' input; output '+v.lit+' lit.');
  if(v.route) result+=' '+(v.route.length?'Path '+v.route.join(' → ')+'.':'No active path.');
  if(v.switches) result+=' Switches '+v.switches.join(', ')+'.';
  return result;
}
const actions=[...sources.map(value=>({type:'source',value})),...views.map(value=>({type:'view',value})),...gates.map((_,value)=>({type:'flip',value}))];
function step(s,a){
  if(!valid(s))throw Error('Invalid board');
  const n={source:s.source,view:s.view,bits:[...s.bits]};
  if(a.type==='source' && sources.includes(a.value))n.source=a.value;
  else if(a.type==='view' && views.includes(a.value))n.view=a.value;
  else if(a.type==='flip' && Number.isInteger(a.value) && a.value>=0 && a.value<4)n.bits[a.value]^=1;
  else throw Error('Invalid action');
  return n;
}
function states(){
  return views.flatMap(view=>sources.flatMap(source=>Array.from({length:16},(_,i)=>({view,source,bits:gates.map((_,j)=>(i>>j)&1)}))));
}
const key=s=>JSON.stringify(scene(s));
if(typeof module!=='undefined')module.exports={blank,gates,choices,sources,views,actions,valid,route,scene,describe,step,states,key};
