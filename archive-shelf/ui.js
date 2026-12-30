(function(){
'use strict';
const data=globalThis.SHELF_DATA,model=globalThis.ArchiveShelf,$=id=>document.getElementById(id);
const create=(name,text,className)=>{let e=document.createElement(name);if(text!==undefined)e.textContent=String(text);if(className)e.className=className;return e;};
const number=n=>n.toLocaleString('en-US');
const size=n=>n<1024?number(n)+' B':n<1024**2?(n/1024).toFixed(1)+' KiB':(n/1024**2).toFixed(2)+' MiB';
const counts=model.versionCounts(data.projects);
let current=1;
$('versions').textContent=number(data.totals.project_versions);
$('slugs').textContent=number(data.totals.distinct_project_slugs);
$('files').textContent=number(data.totals.project_files);
$('bundles').textContent=number(data.totals.releases);
$('range').textContent=data.releases[0].date+' to '+data.releases[data.releases.length-1].date;
for(const rel of [...data.releases].reverse()){
  const o=create('option',rel.date);o.value=rel.date;$('date').appendChild(o);
  const li=create('li');li.appendChild(create('strong',rel.date+' • '+rel.archive));
  li.appendChild(create('div',number(rel.project_files)+' project files · '+size(rel.bytes)+' · '+(rel.prior_archive_digest?'matched prior archive digest':'no earlier archive digest; member hashes verified'),'small'));
  li.appendChild(create('code',rel.sha256,'small'));$('archives').appendChild(li);
}
function card(p){
  const wrap=create('details',undefined,'card');
  const sum=create('summary');
  sum.appendChild(create('span',p.title,'title'));
  const meta=create('span',undefined,'meta');
  meta.appendChild(create('span',p.date,'badge'));
  meta.appendChild(create('span',p.published?'Published per manifest':p.declared_state+' • not published','badge '+(p.published?'':'staged')));
  meta.appendChild(create('span',number(p.files)+' files','badge'));
  if(counts.get(p.project)>1)meta.appendChild(create('span',counts.get(p.project)+' archived versions','badge duplicate'));
  sum.appendChild(meta);wrap.appendChild(sum);
  const body=create('div',undefined,'details'),dl=create('dl');
  for(const [label,value] of [['Project',p.project],['Bundle',p.archive],['Source size',size(p.bytes)],['Verification',p.checks]]){
    dl.appendChild(create('dt',label));dl.appendChild(create('dd',value));
  }
  body.appendChild(dl);
  body.appendChild(create('h3','Entry files'));
  if(p.entries.length){
    const list=create('ul',undefined,'entries');
    for(const ent of p.entries){const li=create('li',ent.title);li.appendChild(create('code',ent.path));list.appendChild(li);}
    body.appendChild(list);
  }else body.appendChild(create('p','No separate entry file identified. The project source is still archived.','small'));
  const line=create('div',undefined,'copyline'),inp=create('input');
  const label=create('label','Exact project ID');inp.id='id-'+p.id.replace(/[^a-zA-Z0-9-]/g,'-');
  label.htmlFor=inp.id;inp.value=p.id;inp.readOnly=true;
  const btn=create('button','Select ID');btn.type='button';btn.addEventListener('click',()=>{inp.focus();inp.select();});
  line.appendChild(label);line.appendChild(inp);line.appendChild(btn);body.appendChild(line);wrap.appendChild(body);
  return wrap;
}
function render(){
  const rows=model.filter(data,$('query').value,$('date').value,$('entry').value,$('sort').value);
  const pg=model.page(rows,current);current=pg.index;
  $('cards').replaceChildren(...pg.rows.map(card));
  $('empty').hidden=Boolean(pg.total);
  $('result').textContent=pg.total?number(pg.total)+' of '+number(data.projects.length)+' versions · showing '+pg.first+'–'+pg.last:'0 of '+number(data.projects.length)+' versions';
  $('page').textContent=pg.index+' / '+pg.pages;
  $('prev').disabled=pg.index===1;$('next').disabled=pg.index===pg.pages;
}
for(const id of ['query','date','entry','sort'])$(id).addEventListener(id==='query'?'input':'change',()=>{current=1;render();});
$('reset').addEventListener('click',()=>{$('query').value='';$('date').value='';$('entry').value='all';$('sort').value='newest';current=1;render();$('query').focus();});
$('prev').addEventListener('click',()=>{current--;render();});
$('next').addEventListener('click',()=>{current++;render();});
render();
})();
