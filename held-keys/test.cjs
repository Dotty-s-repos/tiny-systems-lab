const assert=require('node:assert/strict');
const H=require('./held-keys.js');
class Target {
  constructor(tag='DIV'){this.tagName=tag;this.events=new Map()}
  getAttribute(){return null}
  addEventListener(n,f,c){let a=this.events.get(n)||[];a.push([f,c]);this.events.set(n,a)}
  removeEventListener(n,f,c){const a=this.events.get(n)||[];const i=a.findIndex(x=>x[0]===f&&x[1]===c);assert(i>=0);a.splice(i,1);if(!a.length)this.events.delete(n)}
  fire(n,e={}){for(const [f] of this.events.get(n)||[])f(e);return e}
}
const checks={n:0};
function eq(a,b){assert.deepEqual(a,b);checks.n++}
function setup(){
 const win=new Target,doc=new Target,surface=new Target('CANVAS'),button=new Target('BUTTON');
 doc.defaultView=win;doc.hidden=false;surface.ownerDocument=doc;button.ownerDocument=doc;
 const h=H.install(surface,{KeyW:'up',ArrowUp:'up',ArrowLeft:'left',ArrowRight:'right',Space:'jump'});
 const down=(code,more={})=>surface.fire('keydown',{code,target:surface,cancelable:true,
   preventDefault(){this.defaultPrevented=true},...more});
 const up=(code,more={})=>win.fire('keyup',{code,target:button,...more});
 return {win,doc,surface,button,h,down,up}
}
{
 const {win,doc,surface,button,h,down,up}=setup();
 eq(down('KeyW').defaultPrevented,true);eq(h.snapshot(),['up']);
 down('ArrowUp');up('KeyW',{shiftKey:true,key:'W'});eq(h.snapshot(),['up']);
 up('ArrowUp',{defaultPrevented:true});eq(h.snapshot(),[]);
 down('ArrowLeft');down('ArrowRight');eq(h.snapshot(),['left','right']);
 const copy=h.snapshot();copy.length=0;eq(h.snapshot(),['left','right']);
 surface.fire('blur');eq(h.snapshot(),[]);
 down('ArrowLeft',{repeat:true});eq(h.snapshot(),[]);
 down('ArrowLeft');win.fire('blur');eq(h.snapshot(),[]);
 down('Space');doc.hidden=true;doc.fire('visibilitychange');eq(h.snapshot(),[]);
 eq(down('Space').defaultPrevented,undefined);
 doc.hidden=false;doc.fire('visibilitychange');down('Space',{repeat:true});eq(h.snapshot(),[]);
 down('Space');h.setEnabled(false);eq(h.snapshot(),[]);
 eq(down('KeyW').defaultPrevented,undefined);
 h.setEnabled(true);down('KeyW',{repeat:true});eq(h.snapshot(),[]);
 down('KeyW');win.fire('pagehide');eq(h.snapshot(),[]);
 for(const opt of [{target:button},{target:surface,composedPath:()=>[button,surface]},
   {ctrlKey:true},{shiftKey:true},{altKey:true},{metaKey:true},{isComposing:true},
   {keyCode:229},{defaultPrevented:true},{cancelable:false}]){down('Space',opt);eq(h.snapshot(),[])}
 eq(down('Tab').defaultPrevented,undefined);
 down('Space');h.dispose();eq(h.snapshot(),[]);h.dispose();h.setEnabled(true);
 eq(down('Space').defaultPrevented,undefined);eq([surface.events.size,win.events.size,doc.events.size],[0,0,0]);
}
for(const bad of [{Tab:'x'},{Enter:'x'},{KeyW:''},{KeyW:3}]){
 const {surface}=setup();assert.throws(()=>H.install(surface,bad),TypeError);checks.n++
}
// Exhaust all 8^5 short traces against independent reference bitmask.
// W and Up both represent one action; repeats never set a bit.
const ops=['W','U','w','u','repeat','blur','pause','resume'];
let traces=0;
for(let n=0;n<8**5;n++){
 const {h,down,up,win}=setup();
 let state=0,enabled=true,i=n;
 for(let j=0;j<5;j++,i=Math.floor(i/8)){
  const op=ops[i%8];
  if(op==='W'){down('KeyW');if(enabled)state|=1}
  if(op==='U'){down('ArrowUp');if(enabled)state|=2}
  if(op==='w'){up('KeyW');state&=~1}
  if(op==='u'){up('ArrowUp');state&=~2}
  if(op==='repeat')down('KeyW',{repeat:true})
  if(op==='blur'){win.fire('blur');state=0}
  if(op==='pause'){h.setEnabled(false);state=0;enabled=false}
  if(op==='resume'){h.setEnabled(true);enabled=true}
  eq(h.isDown('up'),state!==0)
 }
 h.dispose();traces++;
}
console.log(traces+' traces; '+checks.n+' checks passed; mock event model, not native-browser certification.');
