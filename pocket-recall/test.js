'use strict';
const {initial,transact,active}=require('./model');
const assert=require('assert/strict');
let count=0;
function eq(a,b){assert.deepEqual(a,b);count++}
function has(a,b){assert.ok(a.includes(b),a);count++}
let s=initial();
function ask(line,kind){let old=JSON.stringify(s),r=transact(s,line);eq(JSON.stringify(s),old);s=r.state;if(kind)eq(r.result.kind,kind);return r.result.text}
has(ask('remember Lantern = amber','edited'),'Lantern = amber');
has(ask('remember moth = silver','edited'),'moth = silver');
has(ask('what is LANTERN?'),'Lantern = amber');
has(ask('remember lantern = green','conflict'),'already amber');
has(ask('summary'),'2. moth = silver');
has(ask('change it to lilac','clarify'),'Which known subject');
has(ask('change #2 to lilac','edited'),'silver to lilac');
has(ask('what is it?'),'moth = lilac');
has(ask('history moth'),'Revision 3: moth = lilac');
has(ask('find lilac'),'1. moth = lilac');
has(ask('forget #1','edited'),'Forgot moth');
has(ask('what is moth?','unknown'),'not have a current fact');
has(ask('history moth'),'was forgotten');
has(ask('undo','edited'),'moth = lilac');
has(ask('undo','edited'),'moth = silver');
has(ask('what is #1?'),'moth = silver');
has(ask('summary'),'2. moth = silver');
has(ask('what is #2?'),'moth = silver');
has(ask('what is #1?'),'Lantern = amber');
has(ask('what is #2?'),'moth = silver');
has(ask('repeat'),'moth = silver');
has(ask('what is frog?','unknown'),'not have a current fact');
has(ask('help','help'),'Commands');
has(ask('Why is the pond green?','unsupported'),'not general questions');
has(ask('remember it = thing','unsupported'),'specific');
has(ask('remember invalid = a; b','unsupported'),'specific');
has(ask('summary'),'1. Lantern = amber');
eq(s.events.length,2);
has(ask('what was moth?','unsupported'),'not general questions');
ask('summary');ask('forget #1','edited');has(ask('what is #2?'),'moth = silver');has(ask('what is #1?','unknown'),'not have a current fact');has(ask('change #1 to blue','clarify'),'Which known subject');ask('undo','edited');has(ask('what is #1?'),'Lantern = amber');
s=initial(); for(let i=0;i<512;i++)ask('remember item'+i+' = val'+i,'edited');
eq(s.events.length,512);has(ask('remember another = x','limit'),'512-edit limit');
has(ask('change item0 to y','limit'),'edit limit');
has(ask('forget item0','limit'),'edit limit');
eq(s.events.length,512);ask('undo','edited');ask('remember another = x','edited');eq(s.events.length,512);
for(let seed=0;seed<30;seed++){
 s=initial();
 const expected=new Map(),keys=['leaf','receipt','doorbell','paper boat','tiny cup'];
 // Hand-maintained independent dictionary and stack; generated varied edits.
 let snapshots=[];
 for(let i=0;i<20;i++){
  let k=keys[(i*7+seed)%keys.length],v='v'+seed+'-'+i;
  let before=JSON.stringify(s);
  let old=expected.get(k);
  snapshots.push(new Map(expected));
  let r=transact(s,old===undefined?`remember ${k} = ${v}`:`change ${k} to ${v}`);
  eq(JSON.stringify(s),before);eq(r.result.kind,'edited');s=r.state;expected.set(k,v);
  eq([...active(s.events)].map(([k,f])=>[k,f.value]),[...expected]);
  let list=transact(s,'summary');eq(list.result.focus,[...expected.keys()]);
  for(let n=0;n<list.result.focus.length;n++){
   let query=transact(list.state,'what is #'+(n+1));has(query.result.text,expected.get(list.result.focus[n]));
  }
  if(i%4===3){
   let gone=transact(s,`forget ${k}`);eq(gone.result.kind,'edited');eq(active(gone.state.events).has(k),false);
   let undone=transact(gone.state,'undo');eq([...active(undone.state.events)].map(([k,f])=>[k,f.value]),[...expected]);s=undone.state;
  }
 }
 while(snapshots.length){
  expected.clear(); for(const pair of snapshots.pop())expected.set(...pair);
  s=transact(s,'undo').state;eq([...active(s.events)].map(([k,f])=>[k,f.value]),[...expected]);
 }
 eq(s.events.length,0);
}
console.log(count,'assertions, including 600 model edits, numbered references, correction conflicts, forget+undo and immutable input state.');
