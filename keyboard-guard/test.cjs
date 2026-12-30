const assert=require('node:assert/strict');
const G=require('./game-keys.js');
let count=0;
const check=(a,b,label)=>{assert.equal(a,b,label);count++}
class El {
  constructor(tagName,role=null,editable=false){this.tagName=tagName;this.role=role;this.isContentEditable=editable;this.events=new Map()}
  getAttribute(name){return name==='role'?this.role:null}
  addEventListener(name,fn){this.events.set(name,fn)}
  removeEventListener(name,fn){assert.equal(this.events.get(name),fn);this.events.delete(name)}
}
const surface=new El('CANVAS'),other=new El('DIV'),button=new El('BUTTON'),input=new El('INPUT');
let runs=0;
const bindings=new Map([['Space',{run(){runs++},repeat:false}],['ArrowLeft',{run(){runs++},repeat:true}],['a',{run(){runs++},repeat:true}]]);
function evt(key,opts={}){
  const e={key,target:surface,cancelable:true,defaultPrevented:false,repeat:false,...opts};
  e.preventDefault=()=>{e.defaultPrevented=true};
  if(opts.path)e.composedPath=()=>opts.path;
  return e;
}
// Cross product: exact target × key × modifiers × repeat. Independent expectation.
let combinations=0;
for(const target of [surface,other,button,input,new El('DIV','button'),new El('DIV',null,true)])
for(const key of [' ','Spacebar','ArrowLeft','ArrowRight','a','A','Tab','Escape','Enter','Process','constructor'])
for(const mod of [{},{ctrlKey:true},{metaKey:true},{altKey:true},{shiftKey:true},{isComposing:true},{keyCode:229},{defaultPrevented:true}])
for(const repeat of [false,true]){
  const r=G.route(evt(key,{target,repeat,...mod}),surface,bindings);
  const expected=target===surface && Object.keys(mod).length===0 && [' ','Spacebar','ArrowLeft','a','A'].includes(key);
  check(!!r,expected,'route target/key/modifier matrix');
  if(expected)check(!!r.run, !repeat || ['ArrowLeft','a','A'].includes(key),'repeat policy');
  combinations++;
}
check(combinations,1056,'matrix size');
for (const t of [button,input,new El('DIV','slider'),new El('DIV','foo button'),new El('DIV',null,true),new El('TEXTAREA'),new El('A'),new El('SUMMARY')]) {
  check(G.isControl(t),true,'control recognition');
  check(G.route(evt(' ',{target:t}),t,bindings),null,'invalid surface');
}
check(G.isControl(surface),false,'canvas');
check(G.route(evt(' ',{target:surface,path:[button,surface]}),surface,bindings),null,'shadow retargeted child');
check(!!G.route(evt(' ',{target:other,path:[surface,other]}),surface,bindings),true,'shadow actual surface');
check(G.route(evt(' ',{target:other,path:[other,surface]}),surface,bindings),null,'ordinary nested child');
let play=0,left=0;
const dispose=G.install(surface,{' ':{run:()=>play++},ArrowLeft:{run:()=>left++,repeat:true}});
const handler=surface.events.get('keydown');
for(const [key,opts,prevented,p,l] of [
 [' ',{},true,1,0],[' ',{repeat:true},true,1,0],
 ['ArrowLeft',{},true,1,1],['ArrowLeft',{repeat:true},true,1,2],
 [' ',{target:button},false,1,2],[' ',{ctrlKey:true},false,1,2],
 [' ',{cancelable:false},false,1,2],['Tab',{},false,1,2],
 [' ',{defaultPrevented:true},true,1,2]
]){
 const e=evt(key,opts);handler(e);
 check(e.defaultPrevented,prevented,'default prevention');
 check(play,p,'play count');check(left,l,'step count');
}
dispose();check(surface.events.size,0,'listener cleanup');
for(const definitions of [{Tab:{run(){}}},{Enter:{run(){}}},{Escape:{run(){}}},{' ':{run(){}},Spacebar:{run(){}}},{a:{run:null}}]){
 assert.throws(()=>G.install(surface,definitions),TypeError);count++;
}
assert.throws(()=>G.install(button,{x:{run(){}}}),TypeError);count++;
console.log(combinations,'combinations;',count,'assertions passed. Mock event model only, not browser-default certification.');
