const M=require('./model'),D=require('./diagram'),O=require('./oracle.json'),assert=require('assert/strict'),fs=require('fs'),vm=require('vm');
let count=0;function eq(a,b){assert.deepEqual(a,b);count++}
const html=fs.readFileSync('inspect.html','utf8'),script=html.match(/<script>([\s\S]*)<\/script>/)[1];
for(const f of ['model.js','diagram.js','ui.js'])eq(script.includes(fs.readFileSync(f,'utf8')),true);
const host={};
function el(id){return {id,attributes:{},dataset:{},textContent:'',innerHTML:'',disabled:false,checked:false,events:{},setAttribute(k,v){this.attributes[k]=v},addEventListener(k,cb){this.events[k]=cb},focus(){host.focus=this.id}}}
const ids=['diagram','description','captured','result','capture','clear','reset','gate0','gate1','gate2','gate3'];
const els=Object.fromEntries(ids.map(x=>[x,el(x)]));
const radios=M.sources.map(value=>({...el('source-'+value),name:'source',value})).concat(M.views.map(value=>({...el('view-'+value),name:'view',value})));
vm.createContext(host);host.document={getElementById:id=>els[id],querySelectorAll:()=>radios};
vm.runInContext(script,host);
function click(id){els[id].events.click()}
function action(a){if(a.type==='flip')click('gate'+a.value);else {const r=radios.find(x=>x.name===a.type&&x.value===a.value);r.checked=true;r.events.change()}}
function setup(s){click('reset');action({type:'source',value:s.source});action({type:'view',value:s.view});s.bits.forEach((b,i)=>b&&action({type:'flip',value:i}))}
function verify(s){const scene=M.scene(s),desc=M.describe(scene);
  eq(els.diagram.innerHTML,D.draw(scene));eq(els.diagram.attributes['aria-label'],desc);eq(els.description.textContent,desc);
  for(const r of radios)eq(r.checked,s[r.name]===r.value);
  M.gates.forEach((g,i)=>eq(els['gate'+i].textContent,g+' → '+M.choices[i][s.bits[i]]))
}
const svgSet=new Map();
for(const {state,facts} of O.states){
 const svg=D.draw(facts),key=M.key(state);
 if(svgSet.has(svg))eq(svgSet.get(svg),key);svgSet.set(svg,key);
}
eq(svgSet.size,62);
for(const [s,a,n] of O.transitions){
 setup(s);verify(s);click('capture');eq(els.result.dataset.match,'yes');eq(els.captured.textContent,M.describe(M.scene(s)));
 action(a);verify(n);eq(els.captured.textContent,M.describe(M.scene(s)));
 eq(els.result.dataset.match,M.key(s)===M.key(n)?'yes':'no');
 eq(els.clear.disabled,false);click('clear');eq(els.clear.disabled,true);eq(host.focus,'capture');
}
console.log(count.toLocaleString('en-US')+' UI mock and rendered-scene assertions passed; '+svgSet.size+' distinct SVGs.');
