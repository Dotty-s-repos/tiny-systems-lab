/* An explicit teaching model, not a universal terminal wcwidth implementation. */
(function(root){
'use strict';
const extras=Object.freeze({'é':1,'ö':1,'ø':1,'e\u0301':1,'o\u0308':1,'雨':2,'蛙':2,'駅':2,'🐸':2,'🚉':2});
const multi=Object.keys(extras).sort((a,b)=>b.length-a.length);
function scan(s){
 if(typeof s!=='string'||s.length>160)throw Error('Use up to 160 UTF-16 units on one line.');
 let result=[];
 for(let i=0;i<s.length;){
  let token=multi.find(c=>s.startsWith(c,i));
  if(token){result.push({text:token,units:token.length,cells:extras[token]});i+=token.length;continue}
  const c=s[i]; if(c<' '||c>'~')throw Error('Unsupported glyph at UTF-16 index '+i+'. Choose from the alphabet shown.');
  result.push({text:c,units:1,cells:1});i++;
 }
 return result;
}
function measure(s){const t=scan(s);return {units:s.length,glyphs:t.length,cells:t.reduce((n,x)=>n+x.cells,0)}}
function format(s,value,width){
 if(!Number.isInteger(width)||width<5||width>32)throw Error('Width must be 5–32 cells.');
 const m=measure(s), v=measure(value);
 if(m.cells>width||m.units>width)throw Error('Label does not fit both rulers. Widen the column.');
 const a=width-m.units,b=width-m.cells;
 return {label:s,value,width,labelMeasure:m,valueMeasure:v,unitPadding:a,cellPadding:b,unitDivider:m.cells+a,cellDivider:m.cells+b,naive:s+' '.repeat(a)+' | '+value,correct:s+' '.repeat(b)+' | '+value};
}
const presets=[
 {name:'Pond station',rows:[['Frog','ready'],['蛙','ready'],['🐸','ready'],['e\u0301tude','open']]},
 {name:'Rain depot',rows:[['Rain','3 mm'],['雨','3 mm'],['Møra','clear'],['🚉 east','open']]},
 {name:'Quiet archive',rows:[['Möwe','shelf 2'],['Mo\u0308we','shelf 2'],['駅','shelf 8'],['plain','shelf 4']]}
];
const api={scan,measure,format,presets,extras};if(typeof module!=='undefined')module.exports=api;else root.ReceiptModel=api;
})(typeof globalThis==='undefined'?this:globalThis);
