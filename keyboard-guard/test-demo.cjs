const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'demo.html'),'utf8');
const [moduleJS,demoJS]=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
assert.equal(moduleJS,fs.readFileSync(path.join(__dirname,'game-keys.js'),'utf8'));
let focus=null;
class Node {
  constructor(name){this.tagName=name;this.isContentEditable=false;this.textContent='';this.handlers={};this.style={values:{},setProperty(k,v){this.values[k]=v}}}
  addEventListener(type,cb){this.handlers[type]=cb}
  removeEventListener(type){delete this.handlers[type]}
  getAttribute(){return null}
  focus(){focus=this}
  click(){this.handlers.click?.()}
}
const nodes={field:new Node('DIV'),start:new Node('BUTTON'),undo:new Node('BUTTON'),reset:new Node('BUTTON'),status:new Node('OUTPUT'),notes:new Node('INPUT')};
const context=vm.createContext({document:{getElementById:id=>nodes[id]}});
vm.runInContext(moduleJS,context);vm.runInContext(demoJS,context);
const expect=(s)=>assert.match(nodes.status.textContent,s);
const key=(key,repeat=false)=>{
  const e={key,repeat,target:nodes.field,cancelable:true,defaultPrevented:false,preventDefault(){this.defaultPrevented=true}};
  nodes.field.handlers.keydown(e);return e.defaultPrevented
};
expect(/Paused.*Position 5.*Toggles 0.*Undos 0/);
nodes.start.click();assert.equal(focus,nodes.field);expect(/Riding.*Position 5.*Toggles 1/);
assert.equal(key('ArrowLeft'),true);expect(/Position 4/);
assert.equal(key('ArrowLeft',true),true);expect(/Position 3/);
nodes.undo.click();expect(/Position 4.*Undos 1/);
assert.equal(key(' '),true);expect(/Paused.*Toggles 2/);
assert.equal(key(' ',true),true);expect(/Paused.*Toggles 2/);
assert.equal(key('Tab'),false);
nodes.notes.focus();assert.equal(focus,nodes.notes);assert.equal(nodes.notes.handlers.keydown,undefined);
nodes.reset.click();expect(/Paused.*Position 5.*Toggles 0.*Undos 0/);
console.log('Exact embedded module and 17 demo state/route assertions passed (mock DOM, not native browser).');
