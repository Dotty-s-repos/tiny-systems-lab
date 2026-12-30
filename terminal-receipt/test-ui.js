const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),M=require('./model');
let n=0;const eq=(a,b)=>{assert.equal(a,b);n++};
function element(){return{value:'',textContent:'',disabled:false,children:[],attrs:{},event:{},appendChild(el){this.children.push(el)},replaceChildren(){this.children=[]},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,v){this.event[k]=v}}}
const ids='preset width label value custom remove status summary naive correct rows json'.split(' '),els=Object.fromEntries(ids.map(id=>[id,element()]));els.preset.value='0';els.width.value='12';els.label.value='🐸雨';els.value.value='waiting';
const context={ReceiptModel:M,document:{getElementById:id=>els[id],createElement:()=>element()}};vm.runInNewContext(fs.readFileSync('ui.js','utf8'),context);
let get=()=>JSON.parse(els.json.value),click=(id,key)=>els[id].event[key]({preventDefault(){}}),change=(id,v)=>{els[id].value=v;click(id,'change')};
eq(get().rows.length,4);eq(els.remove.disabled,true);eq(get().rows[1].unitDivider,13);eq(get().rows[3].unitDivider,11);
click('custom','submit');eq(get().rows.length,5);eq(get().rows.at(-1).label,'🐸雨');eq(els.remove.disabled,false);
let before=els.json.value;els.label.value='🙂';click('custom','submit');eq(els.json.value,before);eq(els.status.textContent.startsWith('Unsupported'),true);
change('width','6');eq(els.width.value,'6');eq(get().width,6);
change('preset','1');eq(els.preset.value,'0');eq(get().width,6);eq(els.status.textContent.includes('does not fit'),true);
change('width','12');change('preset','1');eq(get().rows[3].label,'🚉 east');eq(get().rows[4].label,'🐸雨');
change('width','');eq(els.width.value,'12');eq(get().width,12);
click('remove','click');eq(get().rows.length,4);eq(els.remove.disabled,true);
for(let i=0;i<3;i++){change('preset',String(i));for(let w=8;w<=32;w++){change('width',String(w));let r=get();eq(r.width,w);eq(els.rows.children.length,4);eq(els.naive.textContent,r.rows.map(x=>x.naive).join('\n'));eq(els.correct.textContent,r.rows.map(x=>x.correct).join('\n'));for(let x of r.rows)eq(x.cellDivider,w)}}
console.log(n+' mock-UI checks');
