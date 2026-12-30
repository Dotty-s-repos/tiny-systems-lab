(function(root,factory){let m=factory();if(typeof module==='object'&&module.exports)module.exports=m;else root.ArchiveShelf=m;})(globalThis,function(){
'use strict';
const sorts=['newest','oldest','title','files'];
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const key=x=>String(x).toLowerCase();
function tokens(q){return key(q).trim().split(/\s+/).filter(Boolean);}
function corpus(p){return key([p.project,p.title,...p.entries.flatMap(e=>[e.title,e.path])].join(' '));}
function filter(catalog,q='',date='',entry='all',sort='newest'){
  if(!sorts.includes(sort)||!['all','entry','source'].includes(entry))throw Error('Invalid filter');
  let terms=tokens(q);
  let rows=catalog.projects.filter(p=>(!date||p.date===date)&&
    (entry==='all'||(entry==='entry')===Boolean(p.entries.length))&&terms.every(t=>corpus(p).includes(t)));
  return rows.sort((a,b)=>{
    let first=sort==='title'?cmp(key(a.title),key(b.title)):sort==='files'?b.files-a.files:sort==='oldest'?cmp(a.date,b.date):cmp(b.date,a.date);
    return first||cmp(b.date,a.date)||cmp(a.id,b.id);
  });
}
function page(rows,requested=1,size=18){
  if(!Number.isInteger(size)||size<1||size>100||!Number.isInteger(requested))throw Error('Invalid pagination');
  const pages=Math.max(1,Math.ceil(rows.length/size)),index=Math.max(1,Math.min(pages,requested)),start=(index-1)*size;
  return {index,pages,total:rows.length,first:rows.length?start+1:0,last:Math.min(start+size,rows.length),rows:rows.slice(start,start+size)};
}
function versionCounts(rows){let counts=new Map();for(const p of rows)counts.set(p.project,(counts.get(p.project)||0)+1);return counts;}
return {filter,page,versionCounts};
});
