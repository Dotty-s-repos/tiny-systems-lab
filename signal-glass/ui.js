let state=M.blank(),captured=null;
const $=id=>document.getElementById(id);
const radios=[...document.querySelectorAll('input[type=radio]')];
function render(){
  const v=M.scene(state),desc=M.describe(v);
  $('diagram').innerHTML=D.draw(v);
  $('diagram').setAttribute('aria-label',desc);
  $('description').textContent=desc;
  $('captured').textContent=captured?.text??'Capture a description to compare with future views.';
  const match=captured&&captured.key===M.key(state);
  const msg=!captured?'No captured description.':match?'MATCH: captured text still describes this visible scene.':'STALE: captured text describes a different visible scene.';
  if($('result').textContent!==msg)$('result').textContent=msg;
  $('result').dataset.match=match?'yes':'no';
  $('clear').disabled=!captured;
  for(const r of radios)r.checked=state[r.name]===r.value;
  M.gates.forEach((g,i)=>{$('gate'+i).textContent=g+' → '+M.choices[i][state.bits[i]]});
}
function act(a){state=M.step(state,a);render()}
for(const r of radios)r.addEventListener('change',()=>{if(r.checked)act({type:r.name,value:r.value})});
M.gates.forEach((g,i)=>$('gate'+i).addEventListener('click',()=>act({type:'flip',value:i})));
$('capture').addEventListener('click',()=>{captured={key:M.key(state),text:M.describe(M.scene(state))};render()});
$('clear').addEventListener('click',()=>{captured=null;render();$('capture').focus()});
$('reset').addEventListener('click',()=>{state=M.blank();render()});
render();
