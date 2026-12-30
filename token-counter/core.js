'use strict';
const HEX=/^#[0-9a-f]{6}$/i, ID=/^[a-z][a-z0-9-]{0,23}$/;
function ratio(a,b){
 const lum=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0);
 let x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
const own=(a,k)=>Object.prototype.hasOwnProperty.call(a,k);
function validate(d){
 if(!d||typeof d!=='object'||Array.isArray(d))throw Error('Expected theme object.');
 if(!d.palette||typeof d.palette!=='object'||Array.isArray(d.palette))throw Error('Palette must be an object.');
 let keys=Object.keys(d.palette);if(keys.length<2||keys.length>16||keys.some(k=>!ID.test(k)||typeof d.palette[k]!=='string'||!HEX.test(d.palette[k])))throw Error('Use 2–16 named six-digit hex colors.');
 if(!d.roles||typeof d.roles!=='object'||Array.isArray(d.roles))throw Error('Roles must be an object.');
 let roles=Object.keys(d.roles);if(roles.length<1||roles.length>12||roles.some(k=>!ID.test(k)||typeof d.roles[k]!=='string'||!own(d.palette,d.roles[k])))throw Error('Use 1–12 named roles assigned to palette names.');
 if(!Array.isArray(d.checks)||!d.checks.length||d.checks.length>60)throw Error('Use 1–60 checks.');
 let used=new Set;
 for(let c of d.checks){if(!c||typeof c.label!=='string'||!c.label.trim()||c.label.length>100||typeof c.role!=='string'||typeof c.bg!=='string'||!own(d.roles,c.role)||!own(d.palette,c.bg)||![3,4.5,7].includes(c.goal))throw Error('Each check needs a label, role, background palette name and goal (3, 4.5 or 7).');used.add(c.role)}
 if(used.size!==roles.length)throw Error('Every role needs at least one check.');
 return d;
}
function analyze(d){
 validate(d);
 let rows=d.checks.map(c=>({...c,ink:d.roles[c.role],ratio:ratio(d.palette[d.roles[c.role]],d.palette[c.bg])})).map(c=>({...c,pass:c.ratio>=c.goal}));
 let roles=Object.keys(d.roles).map(role=>{
  let tests=d.checks.filter(c=>c.role===role), choices=Object.keys(d.palette).sort().map(ink=>{
   let scores=tests.map(c=>ratio(d.palette[ink],d.palette[c.bg]));
   return{ink,pass:scores.every((r,i)=>r>=tests[i].goal),margin:Math.min(...scores.map((r,i)=>r/tests[i].goal)),change:ink===d.roles[role]?0:1};
  }).filter(c=>c.pass);
  let min=choices.length?Math.min(...choices.map(c=>c.change)):null;
  let optimal=choices.filter(c=>c.change===min),best=optimal.reduce((a,c)=>!a||c.margin>a.margin?c:a,null);
  return{role,current:d.roles[role],choices,min,optimal,best};
 });
 let feasible=roles.every(r=>r.choices.length>0);
 const count=opts=>roles.reduce((acc,r)=>acc*BigInt(r[opts].length),1n).toString();
 const minChanges=feasible?roles.reduce((s,r)=>s+r.min,0):null;
 const bestMargin=feasible?Math.min(...roles.map(r=>r.best.margin)):null;
 // Among minimum-change sets, maximize the worst ratio/goal; then choose lexicographically
 // first feasible candidate with at least that global worst margin independently for each role.
 let repair=feasible?Object.fromEntries(roles.map(r=>[r.role,r.optimal.find(c=>c.margin>=bestMargin).ink])):null;
 return {rows,roles,feasible,count:count('choices'),minimumCount:feasible?count('optimal'):'0',minChanges,bestMargin,repair};
}
if(typeof module==='object')module.exports={ratio,validate,analyze};
