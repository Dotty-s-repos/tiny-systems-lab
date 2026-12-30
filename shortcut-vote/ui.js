'use strict';
const e=id=>document.getElementById(id),models=[],votes=[],masks=[],bars=[],terms=[],statNodes=[],caseNodes=[];
let mi=2,ci=3,mask=0,mode='observe';
const mark=x=>x===0?'tie':x>0?'+':'−',fmt=x=>Math.abs(x)<1e-10?'0.0000':(x>0?'+':'−')+Math.abs(x).toFixed(4);
const make=(t,v,cl)=>{const x=document.createElement(t);if(v!==undefined)x.textContent=v;if(cl)x.className=cl;return x};
const names=['Vote A','Vote B','Vote C','Shortcut','Bias'];
function pressed(b,v){b.setAttribute('aria-pressed',String(v))}
function render(){
 const m=data.models[mi],c=data.cases[ci],r=Vote.predict(m,c,mask,mode),stats=Vote.stats(m,data.cases,mask,mode);
 models.forEach((b,i)=>pressed(b,i===mi));const fit=Vote.stats(m,data.cases);const weighted=(fit.aligned.correct*m.agreement+fit.conflict.correct*(1-m.agreement))/8;e('weights').textContent='Fitted weights: '+m.weights.map((w,i)=>names[i]+' '+fmt(w)).join(' · ')+' · unedited weighted training accuracy '+(100*weighted).toFixed(2)+'%';
 votes.forEach((b,i)=>{const v=i<3?c.votes[i]:c.shortcut;b.textContent=names[i]+' '+mark(v);b.setAttribute('aria-label',names[i]+' is '+mark(v)+'. Toggle');pressed(b,v>0)});
 e('truth').textContent='True majority '+mark(c.target)+' · original shortcut '+(c.shortcut===c.target?'aligned':'conflicts')+'.';
 masks.forEach((b,i)=>{b.textContent='Zero '+names[i];pressed(b,Boolean(mask&(1<<i)))});
 e('mode').value=mode;
 for(let i=0;i<5;i++){
  const value=r.terms[i];terms[i].textContent=fmt(value);bars[i].className='bar'+(value<0?' neg':'');const width=Math.min(50,Math.abs(value)/3*50);bars[i].style.width=width+'%';bars[i].style.left=(value<0?50-width:50)+'%';
 }
 e('output').textContent='Prediction '+mark(r.pred)+' · '+(r.pred===0?'tie / no decision':r.pred===c.target?'correct':'wrong');
 e('detail').textContent='logit '+fmt(r.logit)+' · P(+) '+(100*r.p).toFixed(3)+'%';
 for(let i=0;i<3;i++){let g=stats[['all','aligned','conflict'][i]];statNodes[i].textContent=g.correct+'/'+g.n+' correct · '+g.wrong+' wrong · '+g.tie+' ties'}
 for(let i=0;i<data.cases.length;i++){
  const q=data.cases[i],v=Vote.predict(m,q,mask,mode),node=caseNodes[i];node.row.className=i===ci?'sel':'';node.button.setAttribute('aria-current',String(i===ci));node.pred.textContent=mark(v.pred)+' · '+(v.pred===0?'tie':v.pred===q.target?'correct':'wrong');node.logit.textContent=fmt(v.logit)
 }
}
data.models.forEach((m,i)=>{const b=make('button',Math.round(100*m.agreement)+'% agrees');b.onclick=()=>{mi=i;render()};models.push(b);e('models').append(b)});
for(let i=0;i<4;i++){const b=make('button');b.onclick=()=>{const c=data.cases[ci],v=[...c.votes,c.shortcut];v[i]*=-1;ci=data.cases.findIndex(x=>[...x.votes,x.shortcut].every((n,j)=>n===v[j]));render()};votes.push(b);e('votes').append(b)}
for(let i=0;i<3;i++){const b=make('button');b.onclick=()=>{mask^=1<<i;render()};masks.push(b);e('masks').append(b)}
for(let i=0;i<5;i++){const row=make('div',undefined,'meter'),label=make('span',names[i]),track=make('div',undefined,'track'),bar=make('div',undefined,'bar'),value=make('span','','value');track.setAttribute('aria-hidden','true');track.append(bar);row.append(label,track,value);e('terms').append(row);bars.push(bar);terms.push(value)}
['All 16','Aligned 8','Conflict 8'].forEach(name=>{const box=make('div',undefined,'stat'),label=make('strong',name),v=make('span');box.append(label,v);e('stats').append(box);statNodes.push(v)})
data.cases.forEach((c,i)=>{const row=make('tr'),td=make('td'),button=make('button',c.votes.map(mark).join(' '),'case');button.setAttribute('aria-label','Votes '+c.votes.map(mark).join(', ')+', original shortcut '+mark(c.shortcut));button.onclick=()=>{ci=i;render()};td.append(button);const sd=make('td',mark(c.shortcut)+(c.shortcut===c.target?' (aligned)':' (conflict)')),truth=make('td',mark(c.target)),pred=make('td'),logit=make('td');row.append(td,sd,truth,pred,logit);e('cases').append(row);caseNodes.push({row,button,pred,logit})});
e('mode').onchange=()=>{mode=e('mode').value;render()};e('reset').onclick=()=>{mode='observe';mask=0;render()};render();
