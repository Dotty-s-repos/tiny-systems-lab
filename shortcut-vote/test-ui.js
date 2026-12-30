const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),d=require('./models.json'),M=require('./model.js');let n=0;const ck=(a,b)=>{assert.deepEqual(a,b);n++};class Node{constructor(tag){this.tag=tag;this.attrs={};this.children=[];this.textContent='';this.style={};this.value=''}setAttribute(k,v){this.attrs[k]=v}append(...a){this.children.push(...a)}click(){this.onclick?.()}}
const E={};for(const id of ['models','weights','votes','truth','masks','mode','reset','terms','output','detail','stats','cases'])E[id]=new Node(id);
const ctx=vm.createContext({document:{getElementById:id=>E[id],createElement:tag=>new Node(tag)}});
for(const m of fs.readFileSync('desk.html','utf8').matchAll(/<script>([\s\S]+?)<\/script>/g))vm.runInContext(m[1],ctx);
for(let i=0;i<5;i++){
 E.models.children[i].click();let mask=0;
 E.reset.click();
 for(let k=0;k<16;k++){
  E.cases.children[k].children[0].children[0].click();
  for(let j=0;j<8;j++){
   for(let b=0;b<3;b++)if((mask^(j))&(1<<b))E.masks.children[b].click();mask=j;
   for(let mode of ['observe','zero','oracle']){
    E.mode.value=mode;E.mode.onchange();
    const c=d.cases[k],v=M.predict(d.models[i],c,j,mode),stats=M.stats(d.models[i],d.cases,j,mode);
    ck(E.output.textContent.includes(v.pred===0?'tie / no decision':v.pred===c.target?'correct':'wrong'),true);
    ck(E.cases.children[k].children[3].textContent.includes(v.pred===0?'tie':v.pred===c.target?'correct':'wrong'),true);
    ck(E.cases.children[k].className,'sel');
    for(let g=0;g<3;g++){let s=stats[['all','aligned','conflict'][g]];ck(E.stats.children[g].children[1].textContent,s.correct+'/'+s.n+' correct · '+s.wrong+' wrong · '+s.tie+' ties')}
    ck(E.votes.children.map(x=>x.attrs['aria-pressed']),[...c.votes,c.shortcut].map(x=>String(x>0)));
    ck(E.masks.children.map(x=>x.attrs['aria-pressed']),[0,1,2].map(x=>String(Boolean(j&(1<<x)))));
   }
  }
 }
}
E.cases.children[3].children[0].children[0].click();E.votes.children[0].click();ck(E.cases.children[11].className,'sel');E.reset.click();ck(E.mode.value,'observe');ck(E.masks.children.every(x=>x.attrs['aria-pressed']==='false'),true);
console.log(n+' mock interface checks')
