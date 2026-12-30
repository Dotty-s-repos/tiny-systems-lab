'use strict';
const fs=require('fs'),assert=require('assert/strict'),vm=require('vm'),m=require('./model'),f=require('./fixtures.json');let mc=0,uc=0;
function eq(a,b,u=false){assert.equal(JSON.stringify(a),JSON.stringify(b));u?uc++:mc++}
for(let s=0;s<9;s++){for(let b=0;b<256;b++)eq(m.next(s,b),f.transitions[s][b]);eq(m.allowed(s).length,f.transitions[s].filter(x=>x!==8).length);eq(m.ways(s),f.completion[s]);eq(m.counts[s],f.completion[s])}
for(let a=0;a<256;a++){eq(m.scan([a]).state,f.singles[a]);for(let b=0;b<256;b++)eq(m.scan([a,b]).state,f.pairs[256*a+b])}
let lens=Array(5).fill(0),enc=new TextEncoder;
for(let c=0;c<0x110000;c++){if(c>=0xD800&&c<=0xDFFF)continue;let a=Array.from(enc.encode(String.fromCodePoint(c)));lens[a.length]++;eq(m.scan(a),{state:0,last:a.length,error:-1});for(let i=1;i<a.length;i++)eq(m.scan(a.slice(0,i)).state===0,false)}
eq(lens,f.lengths);
for(let s of ['','E0 A0 80','f4 8f bf bf','41 0A','00','E2\n98 85']){let a=m.parse(s);eq(m.parse(m.format(a)),a)}
for(let s of ['a','0x41','GG','001','41,42','00 '.repeat(257)]){assert.throws(()=>m.parse(s));mc++}
class E{constructor(){this.children=[];this.attrs={};this.events={};this.value='';this.textContent='';this.disabled=false}append(...x){this.children.push(...x)}setAttribute(k,v){this.attrs[k]=String(v)}addEventListener(k,f){this.events[k]=f}fire(k,e){if(!this.disabled)this.events[k]?.(e)}focus(){this.fire('focus')}}
let html=fs.readFileSync('desk.html','utf8'),els=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(a=>[a[1],new E()])),ctx=vm.createContext({TextDecoder,TextEncoder,Uint8Array,document:{getElementById:id=>els[id],createElement:()=>new E()}});
for(let [,s]of html.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(s,ctx);
let e=els;eq(e.count.textContent,'179',true);
for(let s of ['','E0','ED','E2','F0','F4','C2','E2 41','EF BB BF','F0 9F 90','F0 9F 90 B8']){e.raw.value=s;e.apply.fire('click');let a=m.parse(s),r=m.scan(a);eq(e.count.textContent,String(m.allowed(r.state).length),true);eq(e.finish.textContent,String(m.counts[r.state]),true);for(let b=0;b<256;b++)eq(e.grid.children[b].className,m.next(r.state,b)!==8?'ok':'bad',true);eq(e.decoded.textContent,JSON.stringify(new TextDecoder('utf-8',{ignoreBOM:true}).decode(Uint8Array.from(a.slice(0,r.last)))),true)}
e.raw.value='E2';e.apply.fire('click');e.grid.children[152].focus();e.grid.children[152].fire('keydown',{key:'ArrowRight',preventDefault(){}});eq(e.grid.children[153].tabIndex,0,true);e.grid.children[152].fire('click');e.grid.children[133].fire('click');eq(e.decoded.textContent,'"★"',true);
e.undo.fire('click');eq(e.tape.textContent,'E2 98',true);e.grid.children[65].fire('click');eq(e.count.textContent,'0',true);e.undo.fire('click');eq(e.count.textContent,'64',true);
e.raw.value='x';e.apply.fire('click');eq(e.tape.textContent,'E2 98',true);eq(e.parseStatus.className,'err',true);
e.text.value='\uFEFFA🐸';e.encode.fire('click');eq(e.decoded.textContent,'"\uFEFFA🐸"',true);eq(e.parseStatus.className,'note',true);
for(let [i,v] of [179,32,2048,196608,16,0,64].entries()){e.challenge.value=String(i);e.challenge.fire('change');e.show.fire('click');e.guess.value=String(v);e.check.fire('click');eq(e.feedback.textContent,'Correct: '+v+'.',true);e.reveal.fire('click');eq(e.feedback.textContent,'Answer: '+v+'.',true)}
const report={transitionFixtures:9*256,rawFixtures:256+65536,scalarLengths:lens,scalarCount:lens.reduce((a,b)=>a+b,0),completionCounts:f.completion,modelChecks:mc,mockUIChecks:uc};fs.writeFileSync('check.json',JSON.stringify(report,null,2)+'\n');console.log(report);
