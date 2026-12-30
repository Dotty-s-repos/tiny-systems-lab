(()=>{
const F=Fold,el=x=>document.getElementById(x),mk=(tag,cls,t)=>{let n=document.createElement(tag);if(cls)n.className=cls;if(t!==undefined)n.textContent=t;return n};
let wide=true;
function render(){
 let q=el('query').value,region=el('region').value;
 const results=F.search(PLACES,q,wide,region),lit=F.literal(q);
 el('literal').setAttribute('aria-pressed',String(!wide));el('wide').setAttribute('aria-pressed',String(wide));
 el('keys').textContent='';
 for(const [name,keys]of [['Literal key',[lit]],['Expanded keys',F.keys(q)]]){
  let a=mk('article');a.append(mk('strong','',name),mk('p','quiet',keys.some(Boolean)?keys.join(' / '):'—'));el('keys').append(a)
 }
 el('summary').textContent=results.length+' '+(results.length===1?'result':'results')+' of '+PLACES.length+' places · '+(wide?'Expanded':'Literal')+' · '+region;
 const equals=results.filter(x=>x.hit.match==='equal');
 el('warning').hidden=equals.length<2;
 el('warning').textContent=equals.length>=2?equals.length+' separate places match a complete spelling. Check the original name, region and description; no automatic selection.':'';
 el('results').textContent='';
 if(!results.length){el('results').append(mk('p','quiet','No matching places. Try Expanded spelling, a shorter query, or All regions.'));return}
 for(const {row,hit}of results){
  let a=mk('article','result'),head=mk('div');
  head.append(mk('h3','',row.name),mk('p','meta',row.region+' · '+row.kind+' · '+row.id),mk('p','',row.note));
  a.append(head,mk('span','badge',hit.mode+(hit.match==='all'?'':' · '+hit.match)));
  const why=mk('div','why');
  why.append(mk('p','meta','Aliases: '+row.aliases.join(' / ')));
  if(hit.mode!=='browse')why.append(mk('p','','Matched '+hit.source+' using '+hit.matchedKey+'.'));
  a.append(why);el('results').append(a);
 }
}
for(const term of ['Mora','Moera','Arholm','Elara','Flussweg','Rømer','Muller Tor','Coeur']){let b=mk('button','',term);b.addEventListener('click',()=>{el('query').value=term;render();el('query').focus()});el('examples').append(b)}
el('query').addEventListener('input',render);el('region').addEventListener('change',render);
el('literal').addEventListener('click',()=>{wide=false;render()});el('wide').addEventListener('click',()=>{wide=true;render()});
el('clear').addEventListener('click',()=>{wide=true;el('query').value='';el('region').value='All';render();el('query').focus()});render()
})();
