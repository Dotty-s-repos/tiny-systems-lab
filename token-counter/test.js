const fs=require('fs'),assert=require('assert/strict'),vm=require('vm'),{analyze}=require('./core');let count=0;function eq(a,b){assert.deepEqual(a,b);count++}
const cases=JSON.parse(fs.readFileSync('reference.json','utf8'));
for(const {theme,expected} of cases){
 const got=analyze(theme);for(const k of ['count','minimumCount','minChanges','repair'])eq(got[k],expected[k]);
 if(got.bestMargin===null)eq(expected.bestMargin,null);else eq(Math.abs(got.bestMargin-expected.bestMargin)<1e-12,true);
 if(got.feasible){const repaired=analyze({...theme,roles:got.repair});eq(repaired.rows.every(r=>r.pass),true);eq(repaired.minChanges,0)}
}
const presets=require('./presets.json');for(const edit of [d=>d.palette.white=['#ffffff'],d=>d.roles.button=['white'],d=>d.checks[0].role=['body'],d=>d.checks[0].goal=4,d=>d.checks.pop()&&delete d.roles.body,d=>d.palette.white='white']){let t=JSON.parse(JSON.stringify(presets[0].theme));edit(t);assert.throws(()=>analyze(t));count++}
const palette=Object.fromEntries([['black','#000000'],...Array.from({length:15},(_,i)=>['white-'+i,'#ffffff'])]);
const roles=Object.fromEntries(Array.from({length:12},(_,i)=>['ink-'+i,'black']));
const checks=Object.keys(roles).map(role=>({label:role,role,bg:'black',goal:7}));
const large=analyze({palette,roles,checks});eq(large.count,(15n**12n).toString());eq(large.minimumCount,(15n**12n).toString());eq(large.minChanges,12);eq(Object.values(large.repair).every(x=>x==='white-0'),true);
console.log(count,'solver assertions');
let els={},focused;
class El{constructor(){this.children=[];this.style={};this.handlers={};this.disabled=false;this._txt='';this.value=''}set textContent(v){this._txt=String(v);this.children=[]}get textContent(){return this._txt+this.children.map(x=>x.textContent).join('')}append(...x){this.children.push(...x)}replaceChildren(...x){this.children=x;this._txt=''}addEventListener(k,f){this.handlers[k]=f}click(){if(!this.disabled)this.handlers.click()}focus(){focused=this}}
for(let id of ['presets','intro','summary','rows','solution','roles','apply','undo','input','output','load'])els[id]=new El;
const html=fs.readFileSync('desk.html','utf8');vm.runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document:{getElementById:id=>els[id],createElement:()=>new El}});
let before=count;
eq(els.summary.textContent,'3 / 5 checks meet their specified goal.');eq(els.rows.children.length,5);
eq(els.rows.children[2].children[1].style.color,'#ffffff');eq(els.rows.children[2].children[1].style.backgroundColor,'#689d6a');
els.apply.click();eq(els.summary.textContent,'5 / 5 checks meet their specified goal.');eq(focused,els.undo);eq(els.apply.disabled,true);eq(els.rows.children[2].children[1].style.color,'#161618');
els.undo.click();eq(els.summary.textContent,'3 / 5 checks meet their specified goal.');eq(focused,els.apply);
for(let i=0;i<presets.length;i++){
 els.presets.children[i].click();let expected=analyze(presets[i].theme);
 eq(els.rows.children.length,expected.rows.length);eq(els.apply.disabled,!expected.feasible||!expected.minChanges);eq(JSON.parse(els.output.value),presets[i].theme);eq(els.undo.disabled,true)
}
let t=els.output.value;els.input.value='{"bad":1}';els.load.click();eq(els.output.value,t);eq(els.summary.textContent.startsWith('Invalid theme:'),true);
els.input.value=JSON.stringify(presets[2].theme);els.load.click();eq(els.summary.textContent,'1 / 2 checks meet their specified goal.');els.apply.click();eq(els.summary.textContent,'2 / 2 checks meet their specified goal.');eq(JSON.parse(els.output.value).roles.day,'coal');
console.log(count-before,'inline UI assertions')
