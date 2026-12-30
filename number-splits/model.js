(function(root){
const conditions=[["onehot","categorical"],["onehot","ordinal"],["thermometer","categorical"],["thermometer","ordinal"]];
function summary(split,metric){return conditions.map(([m,o])=>split.runs.filter(r=>r.mode===m&&r.objective===o).reduce((a,r)=>a+r.heldout[metric],0))}
function aggregate(splits,metric){return splits.reduce((a,s)=>summary(s,metric).map((v,i)=>v+a[i]),[0,0,0,0])}
function caseReport(split,a,b){if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>9||b>9)throw Error("digit");const i=a*10+b;return {target:a+b,held:split.testIndices.includes(i),predictions:split.runs.map(r=>({mode:r.mode,objective:r.objective,seed:r.seed,value:r.prediction[i],reverse:r.prediction[b*10+a]}))}}
const api={conditions,summary,aggregate,caseReport};if(typeof module!=="undefined")module.exports=api;else root.NumberSplits=api;
})(typeof globalThis!=="undefined"?globalThis:this);
