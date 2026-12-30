const assert=require('node:assert/strict'),M=require('./model.js'),d=require('./models.json'),r=require('./reference.json');let n=0;const ck=(a,b)=>{assert.deepEqual(a,b);n++},near=(a,b)=>{assert.ok(Math.abs(a-b)<1e-11,JSON.stringify([a,b]));n++};
for(let i=0;i<d.models.length;i++)for(let mask=0;mask<8;mask++)for(let j=0;j<3;j++){
 let mode=['observe','zero','oracle'][j],ref=r[i][mask][j];ck(M.stats(d.models[i],d.cases,mask,mode),ref.stats);
 for(let k=0;k<16;k++){const v=M.predict(d.models[i],d.cases[k],mask,mode),w=ref.predictions[k];ck(v.pred,w.pred);near(v.logit,w.logit);near(v.p,w.p);for(let t=0;t<5;t++)near(v.terms[t],w.terms[t])}
}
console.log(n+' independent model checks')
