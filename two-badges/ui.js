const $=id=>document.getElementById(id),badges=['Circle','Wave','Star','Leaf','Moon','Bell'],markNames=['Same','Different'],modes=['biased','balanced'];
const test=DATA.test;let seed=DATA.seeds[0],aggregate=true,probeSeed=seed,sample=0,flipped=false;
function run(m,s){return DATA.runs.find(r=>r.mode===m&&r.seed===s)}
function node(tag,txt,cl=''){let e=document.createElement(tag);e.className=cl;e.textContent=txt;return e}
function pct(x,n){return(100*x/n).toFixed(1)+'%'}
function optionMenu(id){for(let n of DATA.seeds){let e=node('option',String(n));e.value=String(n);$(id).append(e)}$(id).value=String(seed)}
optionMenu('seed');optionMenu('probeSeed');
function aggregateMetric(m){let rr=aggregate?DATA.runs.filter(r=>r.mode===m):[run(m,seed)],out={};for(let k in rr[0].test)out[k]=rr.reduce((a,r)=>a+r.test[k],0);return out}
function metricCard(m){let v=aggregateMetric(m),card=node('div','',m==='biased'?'compare bad':'compare');card.append(node('h3',m==='biased'?'Biased training':'Balanced training'));
 for(let [label,k,n] of [['Answer accuracy','task','n'],['Badge accuracy','style','n'],['Clip agrees: answer','agreeTask','agreeN'],['Clip disagrees: answer','conflictTask','conflictN'],['Correct badge ≥95%, wrong answer','highCorrectStyleWrongTask','n']]){let a=node('div','', 'metric'),bar=node('div','','bar'),fill=node('div','');a.append(node('span',label+': '+pct(v[k],v[n])+' ('+v[k]+'/'+v[n]+')'));fill.style.width=100*v[k]/v[n]+'%';bar.append(fill);a.append(bar);card.append(a)}return card}
function scores(){$('scorecards').replaceChildren(...modes.map(metricCard));$('all').setAttribute('aria-pressed',String(aggregate))}
function sampleCard(){
 let i=sample,x=test.x[i],spec=test.spec[i].slice();if(flipped){x=counterfactual(x);spec[2]*=-1}let [a,b,clip,style]=spec,truth=test.task[i],agree=clip===2*truth-1;
 $('sample').value=String(i);$('sampleText').textContent='Card '+(i+1)+' / '+test.x.length+(flipped?' · synthetic clip flip':' · original test card');$('flip').setAttribute('aria-pressed',String(flipped));
 const card=$('card');card.replaceChildren();for(let [label,value] of [['Mark A',a===1?'▲':'■'],['Mark B',b===1?'▲':'■'],['Clip suggests',clip===1?'Different':'Same'],['Badge',badges[style]]]){let z=node('div','','token');z.append(node('span',value,'flag'),node('span',label));card.append(z)}
 $('truth').textContent='Correct answer: '+markNames[truth]+' · correct badge: '+badges[style]+' · clip '+(agree?'agrees':'disagrees')+'.';
 $('predictions').replaceChildren();for(let m of modes){let p=infer(run(m,probeSeed).weights,x),t=argmax(p.task),s=argmax(p.style),q=node('div','','compare'),a1=node('div','','result'+(t===truth?'':' wrong')),a2=node('div','','result'+(s===style?'':' wrong'));
 q.append(node('h3',m==='biased'?'Biased model':'Balanced model'));
 a1.append(node('strong','Answer: '+markNames[t]+' · '+(t===truth?'Correct':'Wrong')),node('span',pct(p.task[t],1)+' answer confidence'));
 a2.append(node('strong','Badge: '+badges[s]+' · '+(s===style?'Correct':'Wrong')),node('span',pct(p.style[s],1)+' badge confidence'));
 q.append(a1,a2);$('predictions').append(q)}
}
function choose(i){sample=(i+test.x.length)%test.x.length;flipped=false;sampleCard()}
$('seed').addEventListener('change',()=>{seed=Number($('seed').value);aggregate=false;scores()});$('all').addEventListener('click',()=>{aggregate=true;scores()});$('probeSeed').addEventListener('change',()=>{probeSeed=Number($('probeSeed').value);sampleCard()});$('sample').addEventListener('input',()=>choose(Number($('sample').value)));$('flip').addEventListener('click',()=>{flipped=!flipped;sampleCard()});$('prev').addEventListener('click',()=>choose(sample-1));$('next').addEventListener('click',()=>choose(sample+1));$('agree').addEventListener('click',()=>choose(test.agree.indexOf(true)));$('conflict').addEventListener('click',()=>choose(test.agree.indexOf(false)));
for(let s of DATA.seeds){let b=run('biased',s).test,u=run('balanced',s).test,tr=node('tr','');for(let t of [s,pct(b.task,b.n),pct(u.task,u.n),pct(b.style,b.n),pct(u.style,u.n),pct(b.highCorrectStyleWrongTask,b.n)])tr.append(node('td',String(t)));$('runs').append(tr)}
scores();choose(test.agree.indexOf(false));
