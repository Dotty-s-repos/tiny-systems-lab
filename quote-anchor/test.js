const assert=require("node:assert/strict"),crypto=require("node:crypto"),M=require("./model"),demos=require("./demos.json");let checks=0,rows=[];const check=v=>{assert(v);checks++};
function strings(n){let out=[""],level=[""];for(let i=1;i<=n;i++){level=level.flatMap(s=>["a","b","🐸"].map(c=>s+c));out.push(...level);}return out;}
function canonical(r){return [r.status,r.count,r.fullCount,r.results.map(i=>[i.start,i.end,i.position,i.before,i.after,i.full])];}
for(const old of strings(3).slice(1)){
 let chars=Array.from(old),offsets=[0];for(const x of chars)offsets.push(offsets.at(-1)+x.length);
 for(let i=0;i<chars.length;i++)for(let j=i+1;j<=chars.length;j++){
  const a=M.create(old,offsets[i],offsets[j]);check(a.quote===chars.slice(i,j).join(""));check(JSON.stringify(M.valid(a))===JSON.stringify(a));
  for(const r of strings(4)){let x=M.resolve(r,a);rows.push(canonical(x));check(x.results.every(z=>r.slice(z.start,z.end)===a.quote));check((x.suggested!==null)===(x.status==="unique"||x.status==="context"));check(x.fullCount<=x.count);}
 }
}
for(const d of demos){let i=d.original.indexOf(d.quote),a=M.create(d.original,i,i+d.quote.length),r=M.resolve(d.revised,a);check(r.status===d.status);rows.push(canonical(r));}
let many=M.resolve("a".repeat(60000),M.create("a",0,1));check(many.count===60000&&many.results.length===40&&many.status==="ambiguous");
let src="x".repeat(24)+"needle"+"y".repeat(24),a=M.create(src,24,30);let target=("z".repeat(24)+"needle"+"z".repeat(24)+" ").repeat(50)+src,r=M.resolve(target,a);check(r.count===51&&r.fullCount===1&&r.status==="context"&&r.results.length===40&&r.results.some(x=>x.start===r.suggested.start));
for(const bad of [[ "🐸",1,2],["🐸",0,1],["abc",0,0],["   ",0,3],["a".repeat(1001),0,1001]])assert.throws(()=>M.create(...bad));
for(const a of [null,{version:2},{version:1,quote:"a",before:"",after:"",startBoundary:false,endBoundary:true}])assert.throws(()=>M.valid(a));
console.log(rows.length,"cases, digest",crypto.createHash("sha256").update(JSON.stringify(rows)).digest("hex"),checks,"JS model checks");
