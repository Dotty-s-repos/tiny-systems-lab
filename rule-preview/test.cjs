const assert=require('node:assert/strict'),R=require('./rule-preview.js');
const ok=R.parse('  Bishops can only move exactly two squares diagonally. ');
assert.equal(ok.ok,true);assert.deepEqual(ok.rule,{piece:'bishop',mode:'move',distance:2,direction:'diagonally'});
for(const s of ['Make bishops jump around','Bishops cannot move exactly two squares diagonally','Bishops can only move exactly eight squares diagonally','Bishops can only move exactly two square diagonally','Bishops can only move exactly one squares diagonally','Add a Frog that jumps 3 squares and freezes','Bishops can only move exactly two squares diagonally except at night',''])assert.equal(R.parse(s).ok,false);
let cases=0;
const rand=(()=>{let n=12345678;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n%3}})();
for(const direction of ['orthogonally','diagonally'])
for(const mode of ['move','jump'])
for(let d=1;d<=7;d++)
for(let src=0;src<64;src++)
for(let trial=0;trial<12;trial++){
 const side=trial%2?'white':'black',board=Array.from({length:64},()=>[null,'white','black'][rand()]);board[src]=side;
 const x=src%8,y=src>>3,rule=R.parse('Frogs can only '+mode+' exactly '+d+' square'+(d===1?'':'s')+' '+direction).rule;
 const want=[];
 // Independent enumeration of every destination by displacement and ray interior.
 for(let dest=0;dest<64;dest++){
  const a=dest%8,b=dest>>3,dx=Math.abs(a-x),dy=Math.abs(b-y);
  if(direction==='diagonally'?(dx!==d||dy!==d):!(dx+dy===d&&(dx===0||dy===0)))continue;
  if(board[dest]===side)continue;
  if(mode==='move'){
   // Separate exact geometric interior check, no step direction logic.
   const between=board.some((c,k)=>{if(c===null||k===src||k===dest)return false;const qx=k%8-x,qy=Math.floor(k/8)-y;return qx*(b-y)===qy*(a-x)&&qx*(a-x)+qy*(b-y)>0&&qx*(a-x)+qy*(b-y)<dx*dx+dy*dy;});
   if(between)continue;
  }
  want.push({x:a,y:b,capture:board[dest]!==null});
 }
 const before=JSON.stringify(board);assert.deepEqual(R.moves(rule,x,y,side,board),want);assert.equal(JSON.stringify(board),before);cases++;
}
console.log(cases+' independent board/case comparisons passed; preview never mutated board.');
