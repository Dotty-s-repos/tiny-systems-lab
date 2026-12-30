const assert=require('node:assert/strict'),{createHash}=require('node:crypto'),{execFileSync}=require('node:child_process'),M=require('./model');
const alphabet=['a','Z',' ','5','é','ö','ø','雨','蛙','駅','🐸','🚉','e\u0301','o\u0308'];let rows=0,left=0,right=0,balancedMixed=0,count=0;const h=createHash('sha256');
function eq(a,b){assert.deepEqual(a,b);count++}
function check(seq){let s=seq.join('');let m=M.measure(s);for(let w of [5,8,12,32]){if(Math.max(m.units,m.cells)>w){assert.throws(()=>M.format(s,'x',w));count++;continue}
 let r=M.format(s,'x',w),data=[s,w,m.units,m.glyphs,m.cells,r.unitPadding,r.cellPadding,r.unitDivider,r.cellDivider,r.unitDivider===w];h.update(JSON.stringify(data)+'\n');rows++;
 eq(M.measure(r.naive.split(' | ')[0]).cells,r.unitDivider);eq(M.measure(r.correct.split(' | ')[0]).cells,w);
 if(r.unitDivider<w)left++;else if(r.unitDivider>w)right++;else if(seq.some(x=>['雨','蛙','駅'].includes(x))&&seq.some(x=>['e\u0301','o\u0308'].includes(x)))balancedMixed++;
}}
function enumerate(seq,n){if(!n)return check(seq);for(let x of alphabet)enumerate([...seq,x],n-1)}for(let n=0;n<5;n++)enumerate([],n);
const result={rows,left,right,balancedMixed,sha:h.digest('hex')};eq(result,JSON.parse(execFileSync('python',['oracle.py'],{encoding:'utf8'})));
for(let s of ['\n','\t','\u001b','\u0301','🙂','\u200d','🐸\ufe0f','a'.repeat(161)]){assert.throws(()=>M.measure(s));count++}
for(let w of [4,33,5.3,NaN,Infinity]){assert.throws(()=>M.format('a','b',w));count++}
eq(M.measure('é'),{units:1,glyphs:1,cells:1});eq(M.measure('e\u0301'),{units:2,glyphs:1,cells:1});eq(M.measure('🐸'),{units:2,glyphs:1,cells:2});eq(M.measure('蛙'),{units:1,glyphs:1,cells:2});eq(M.format('雨e\u0301','x',8).unitDivider,8);for(let p of M.presets)for(let [k,v] of p.rows)eq(M.format(k,v,12).cellDivider,12);
console.log(JSON.stringify({...result,count}));
