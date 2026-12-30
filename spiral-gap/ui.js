'use strict';
(()=>{
const $=id=>document.getElementById(id);
let seed=DATA.seeds[0],probe=[.42,.28],mode='test';
const r=(split)=>DATA.runs.find(x=>x.seed===seed&&x.split===split);
function stat(id,run){let e=$(id);e.replaceChildren();for(let [s,a,n] of [['Training',run.train,400],['Clean full test',run.test,800],['Middle arc',run.gap,200],['Outside arc',run.outside,600],['Noisy full test',run.noisy,800],['Noisy middle arc',run.noisyGap,200]]){
 let dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=s;dd.textContent=a+'/'+n+' · '+Spiral.pct(a,n);e.append(dt,dd)}}
function plot(id,run){let canvas=$(id),ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height,D=41;
 const xy=(x,y)=>[(x+1.1)/2.2*W,(1.1-y)/2.2*H];
 for(let i=0;i<D;i++)for(let j=0;j<D;j++){let x=(i+.5)/D*2.2-1.1,y=1.1-(j+.5)/D*2.2;
  ctx.fillStyle=Spiral.cls(run.weights,x,y)?'#775022':'#214d70';ctx.fillRect(i*W/D,j*H/D,Math.ceil(W/D),Math.ceil(H/D))}
 let pts=mode==='train'?DATA.trainPoints[run.split]:mode==='none'?[]:DATA.testPoints.map(([x,y,c,g],i)=>mode==='noisy'?[...DATA.noisyPoints[i],c,g]:[x,y,c,g]);
 for(let [x,y,c,g] of pts){
  let [a,b]=xy(x,y),ok=Spiral.cls(run.weights,x,y)===c;
  ctx.beginPath();ctx.fillStyle=c?'#faca70':'#90cef8';ctx.strokeStyle=g?'white':ctx.fillStyle;ctx.lineWidth=.8;ctx.arc(a,b,g?2.3:1.8,0,2*Math.PI);ctx.fill();if(g)ctx.stroke();
  if(!ok){ctx.beginPath();ctx.moveTo(a-2,b-2);ctx.lineTo(a+2,b+2);ctx.moveTo(a+2,b-2);ctx.lineTo(a-2,b+2);ctx.strokeStyle='#ffeff5';ctx.stroke()}
 }
 let [a,b]=xy(...probe);ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(a,b,5,0,Math.PI*2);ctx.moveTo(a-10,b);ctx.lineTo(a+10,b);ctx.moveTo(a,b-10);ctx.lineTo(a,b+10);ctx.stroke();
}
function draw(){for(let [split,prefix] of [['interleaved','dense'],['gap','gap']]){let run=r(split);plot(prefix+'Map',run);stat(prefix+'Stat',run)}$('pointResult').textContent='('+probe.join(', ')+'): '+['interleaved','gap'].map(s=>{let z=Spiral.forward(r(s).weights,...probe);return s+' → '+Number(z>=0)+' (logit '+z.toFixed(3)+')'}).join(' | ')}
function setseed(s){seed=s;$('seed').value=String(s);draw()}
for(let s of DATA.seeds){let o=document.createElement('option');o.value=String(s);o.textContent=String(s);$('seed').append(o)}
$('seed').addEventListener('change',()=>setseed(Number($('seed').value)));
$('prev').addEventListener('click',()=>setseed(DATA.seeds[(DATA.seeds.indexOf(seed)+DATA.seeds.length-1)%DATA.seeds.length]));
$('next').addEventListener('click',()=>setseed(DATA.seeds[(DATA.seeds.indexOf(seed)+1)%DATA.seeds.length]));
$('overlay').addEventListener('change',()=>{mode=$('overlay').value;draw()});
$('probe').addEventListener('click',()=>{let sx=$('px').value,sy=$('py').value,x=Number(sx),y=Number(sy);if(!sx.trim()||!sy.trim()||!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>1.1||Math.abs(y)>1.1){$('pointResult').textContent='Enter x and y between −1.1 and +1.1.';return}probe=[x,y];draw()});
for(let run of DATA.runs){let tr=document.createElement('tr');for(let v of [run.seed+' / '+run.split,run.train,run.test,run.gap,run.outside,run.noisy]){let td=document.createElement('td');td.textContent=String(v);tr.append(td)}$('table').append(tr)}
$('avgDense').textContent=Spiral.pct(Spiral.average(DATA,'interleaved','gap'),200);$('avgGap').textContent=Spiral.pct(Spiral.average(DATA,'gap','gap'),200);
setseed(DATA.seeds[0]);
})();
