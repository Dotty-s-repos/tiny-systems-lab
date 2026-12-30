'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),m=require('./model'),D=require('./results.json');let mc=0,uc=0;
function eq(a,b,u=false){assert.equal(JSON.stringify(a),JSON.stringify(b));u?uc++:mc++}
let samples=0;for(let r of D.runs){eq(r.weights.flat(Infinity).length,501);let a=m.tally(D,r);for(let k in a)eq(a[k],r[k]);samples+=2000}
const ctx={fillRect(){},beginPath(){},arc(){},stroke(){},fill(){},moveTo(){},lineTo(){}};
class E{constructor(){this.children=[];this.style={};this.events={};this.value='';this.textContent='';this.width=360;this.height=360}append(...x){this.children.push(...x)}replaceChildren(...x){this.children=x}addEventListener(k,f){this.events[k]=f}fire(k){this.events[k]()}getContext(){return ctx}}
let html=fs.readFileSync('desk.html','utf8'),els=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(a=>[a[1],new E()])),context=vm.createContext({document:{getElementById:id=>els[id],createElement:()=>new E()}});
for(let [,s]of html.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(s,context);
let e=els;eq(e.table.children.length,16,true);eq(e.seed.children.length,8,true);
for(let seed of D.seeds){e.seed.value=String(seed);e.seed.fire('change');for(let mode of ['test','noisy','train','none']){e.overlay.value=mode;e.overlay.fire('change');for(let [split,id] of [['interleaved','denseStat'],['gap','gapStat']]){let r=D.runs.find(x=>x.split===split&&x.seed===seed);eq(e[id].children[5].textContent,r.gap+'/200 · '+m.pct(r.gap,200),true)}}}
e.next.fire('click');eq(e.seed.value,String(D.seeds[0]),true);e.prev.fire('click');eq(e.seed.value,String(D.seeds.at(-1)),true);
e.px.value='1.2';e.py.value='0';e.probe.fire('click');eq(e.pointResult.textContent.startsWith('Enter'),true);e.px.value='.5';e.py.value='-.5';e.probe.fire('click');eq(e.pointResult.textContent.startsWith('(0.5, -0.5):'),true);
let report={independentScalarInferences:samples,modelChecks:mc,mockUIChecks:uc,mean:{}};for(let s of ['interleaved','gap'])report.mean[s]=Object.fromEntries(Object.entries({train:400,test:800,gap:200,outside:600,noisy:800,noisyGap:200}).map(([k,n])=>[k,100*m.average(D,s,k)/n]));
fs.writeFileSync('check.json',JSON.stringify(report,null,2)+'\n');console.log(report)
