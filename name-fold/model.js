const Fold=(()=>{
 const variants={
  'ø':['o','oe'],'æ':['a','ae'],'œ':['oe'],'ß':['ss'],'ł':['l'],'đ':['d'],'ð':['d'],'þ':['th']
 };
 function literal(s){return String(s).normalize('NFC').toLowerCase().trim().replace(/\s+/gu,' ')}
 function key(s,style=0){
  let result='',latin=false;
  for(const ch of literal(s).normalize('NFD')){
   // Strip marks attached to a Latin base only; preserve other scripts.
   if(/\p{M}/u.test(ch)){if(!latin)result+=ch;continue}
   latin=/\p{Script=Latin}/u.test(ch);
   result+=variants[ch]?(variants[ch][style]??variants[ch][0]):ch;
  }
  return result.normalize('NFC')
 }
 const keys=s=>[...new Set([key(s,0),key(s,1)])];
 const rank=(a,b)=>a===b?0:a.startsWith(b)?1:a.includes(b)?2:-1;
 // Exact spelling outranks an exact alias, then folded equalities, followed by prefixes/contains.
 // No name match is treated as a unique identity. Stable order uses the record ID for ties.
 function classify(row,q,wide){
  if(!q)return {tier:99,source:row.name,mode:'browse',match:'all',matchedKey:null};
  const needle=literal(q),qkeys=keys(q);let best=null;
  const offer=(r,field,alias,folded,matchedKey)=>{
   if(r<0)return;
   const tier=r*4+(folded?2:0)+(alias?1:0);
   const value={tier,source:field,mode:(folded?'folded ':'literal ')+(alias?'alias':'name'),match:['equal','prefix','contains'][r],matchedKey};
   if(!best||tier<best.tier)best=value;
  };
  for(const [field,alias] of [[row.name,false],...row.aliases.map(a=>[a,true])]){
   offer(rank(literal(field),needle),field,alias,false,literal(field));
   if(wide)for(const f of keys(field))for(const n of qkeys)offer(rank(f,n),field,alias,true,f)
  }
  return best;
 }
 function search(rows,q,wide=true,region='All'){
  q=literal(q);
  return rows.filter(r=>region==='All'||r.region===region).map(row=>({row,hit:classify(row,q,wide)})).filter(x=>x.hit).sort((a,b)=>a.hit.tier-b.hit.tier||(a.row.id<b.row.id?-1:a.row.id>b.row.id?1:0))
 }
 return {literal,key,keys,rank,classify,search};
})();
if(typeof module!=='undefined')module.exports=Fold;
