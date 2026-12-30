'use strict';
(()=>{
const $=id=>document.getElementById(id),samples=[['Blank',''],['Star pending','E2'],['Star two bytes','E2 98'],['Frog pending','F0 9F 90'],['Overlong risk','E0'],['Surrogate risk','ED'],['Upper limit','F4'],['Invalid continuation','E2 41'],['Complete frog','F0 9F 90 B8']];
const challenges=[['Empty tape: allowed next bytes','',false],['E0: allowed second bytes','E0',false],['ED: finish scalar','ED',true],['F0: finish scalar','F0',true],['F4: allowed second bytes','F4',false],['Invalid E2 41: allowed next bytes','E2 41',false],['E2 98: finish scalar','E2 98',true]];
let tape=[],hist=[],cursor=0,buttons=[];
function ranges(a){let runs=[];for(let b of a){let last=runs.at(-1);if(last&&last[1]===b-1)last[1]=b;else runs.push([b,b])}return runs.map(([x,y])=>x===y?Octet.hex(x):Octet.hex(x)+'–'+Octet.hex(y)).join(', ')||'none'}
function cursorLabel(){let a=Octet.scan(tape);$('cursor').textContent='Focused byte '+Octet.hex(cursor)+' · '+(Octet.next(a.state,cursor)!==8?'allowed':'forbidden')}
function render(){let a=Octet.scan(tape),ok=Octet.allowed(a.state);$('tape').textContent=Octet.format(tape)||'(empty)';$('decoded').textContent=JSON.stringify(new TextDecoder("utf-8",{ignoreBOM:true}).decode(Uint8Array.from(tape.slice(0,a.last))));
 $('state').textContent=a.error>=0?'Invalid at byte '+(a.error+1)+' ('+Octet.hex(tape[a.error])+').':a.state===0?'Complete valid UTF-8.':'Valid but incomplete · '+Octet.label(a.state);
 $('state').className=a.error>=0?'err':'good';$('count').textContent=String(ok.length);$('finish').textContent=String(Octet.counts[a.state]);$('range').textContent='Allowed: '+ranges(ok);
 buttons.forEach((b,i)=>{let allowed=Octet.next(a.state,i)!==8;b.className=allowed?'ok':'bad';b.setAttribute('aria-label','Hex '+Octet.hex(i)+', '+(allowed?'allowed':'forbidden'));b.setAttribute('aria-current',String(i===cursor));b.tabIndex=i===cursor?0:-1;b.disabled=tape.length>=256});$('undo').disabled=hist.length===0;cursorLabel()}
function load(t){hist.push(tape.slice());tape=t.slice();$('raw').value=Octet.format(tape);$('parseStatus').textContent='Tape loaded.';$('parseStatus').className='note';render()}
function append(b){if(tape.length>=256)return;load([...tape,b])}
for(let i=0;i<256;i++){let b=document.createElement('button');b.type='button';b.textContent=Octet.hex(i);b.addEventListener('focus',()=>{cursor=i;buttons.forEach((x,j)=>{x.tabIndex=j===i?0:-1;x.setAttribute('aria-current',String(j===i))});cursorLabel()});b.addEventListener('click',()=>{cursor=i;append(i)});b.addEventListener('keydown',e=>{let row=Math.floor(i/16),col=i%16,delta={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]}[e.key];if(delta){e.preventDefault();let j=Math.max(0,Math.min(15,row+delta[0]))*16+Math.max(0,Math.min(15,col+delta[1]));buttons[j].focus()}});buttons.push(b);$('grid').append(b)}
$('apply').addEventListener('click',()=>{try{load(Octet.parse($('raw').value))}catch(e){$('parseStatus').textContent=e.message;$('parseStatus').className='err'}});
$('undo').addEventListener('click',()=>{if(hist.length){tape=hist.pop();$('raw').value=Octet.format(tape);$('parseStatus').textContent='Previous tape restored.';$('parseStatus').className='note';render()}});
$('clear').addEventListener('click',()=>load([]));
function options(id,rows){rows.forEach(([name],i)=>{let o=document.createElement('option');o.textContent=name;o.value=String(i);$(id).append(o)});$(id).value='0'}
options('sample',samples);options('challenge',challenges);
$('load').addEventListener('click',()=>load(Octet.parse(samples[Number($('sample').value)][1])));
$('encode').addEventListener('click',()=>{let bytes=Array.from(new TextEncoder().encode($('text').value));if(bytes.length>256){$('parseStatus').textContent='Encoded text exceeds 256 bytes.';$('parseStatus').className='err';return}load(bytes)});
const card=()=>challenges[Number($('challenge').value)||0];
function question(){$('question').textContent=(card()[1]||'(empty tape)')+' — '+(card()[2]?'exact suffixes to finish this scalar?':'allowed next octets?');$('guess').value='';$('feedback').textContent=''}
function answer(){let s=Octet.scan(Octet.parse(card()[1])).state;return card()[2]?Octet.counts[s]:Octet.allowed(s).length}
$('challenge').addEventListener('change',question);$('show').addEventListener('click',()=>load(Octet.parse(card()[1])));
$('check').addEventListener('click',()=>{$('feedback').textContent=/^\d+$/.test($('guess').value.trim())&&Number($('guess').value)===answer()?'Correct: '+answer()+'.':'Not quite. Look at the restricted second-byte interval, then multiply remaining choices.'});
$('reveal').addEventListener('click',()=>{$('feedback').textContent='Answer: '+answer()+'.'});question();render()
})();
