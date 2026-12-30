const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/preview.html','utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
assert.equal(scripts[0],fs.readFileSync(__dirname+'/rule-preview.js','utf8'));
class E{
 constructor(){this.children=[];this.attrs={};this.listeners={};this.value='';this.textContent=''}
 appendChild(b){this.children.push(b);return b}replaceChildren(...b){this.children=b}
 addEventListener(n,f){this.listeners[n]=f}setAttribute(n,v){this.attrs[n]=v}
 click(){(this.onclick||this.listeners.click)?.()}
}
const ids=Object.fromEntries(['board','editMode','reset','preview','frog','rule','result','destinations'].map(n=>[n,new E]));
ids.rule.value='Bishops can only move exactly two squares diagonally';ids.editMode.value='origin';
const document={getElementById:k=>ids[k],createElement:()=>new E,createTextNode:t=>t};
const ctx=vm.createContext({document});
for(const s of scripts)vm.runInContext(s,ctx);
let n=0;function eq(a,b){assert.equal(a,b);n++}
eq(ids.board.children.length,64);
eq(ids.destinations.textContent,'f5 (capture), b1, f1');
const d3=ids.board.children[43], f5=ids.board.children[29], c4=ids.board.children[34];
eq(d3.attrs['aria-label'],'d3 preview piece');eq(f5.attrs['aria-label'],'f5 black blocker, reachable capture');
ids.editMode.value='erase';c4.click();eq(ids.destinations.textContent,'b5, f5 (capture), b1, f1');
ids.editMode.value='white';c4.click();eq(ids.destinations.textContent,'f5 (capture), b1, f1');
ids.rule.value='Make bishops do the silly thing';ids.preview.click();eq(ids.destinations.textContent,'No accepted preview.');eq(ids.result.textContent.startsWith('Unsupported rule.'),true);
eq(d3.attrs['aria-label'],'d3 preview piece');eq(f5.attrs['aria-label'],'f5 black blocker');
ids.frog.click();eq(ids.destinations.textContent,'d6, a3, g3');eq(ids.rule.value,'Frogs can only jump exactly three squares orthogonally');
ids.editMode.value='origin';ids.board.children[0].click();eq(ids.destinations.textContent,'d8, a5');eq(ids.board.children[0].attrs['aria-label'],'a8 preview piece');
ids.reset.click();eq(ids.destinations.textContent,'d6, a3, g3');eq(ids.board.children[43],d3);
console.log(n+' UI checks, exact module embedded; mock DOM only.');
