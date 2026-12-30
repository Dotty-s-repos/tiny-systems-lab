'use strict';
const POS={A:[180,112],B:[180,248],C:[365,112],D:[365,248],E:[553,112],F:[553,248]};
const edge=(a,b,color,width,dash='')=>{const [x,y]=POS[a],[X,Y]=POS[b];return '<path d="M'+(x+22)+' '+y+' C'+(x+85)+' '+y+' '+(X-85)+' '+Y+' '+(X-22)+' '+Y+'" stroke="'+color+'" stroke-width="'+width+'" fill="none" '+(dash?'stroke-dasharray="'+dash+'"':'')+'/>'};
const node=(g,active=false)=>{const [x,y]=POS[g];return '<circle cx="'+x+'" cy="'+y+'" r="21" fill="'+(active?'#eaf6c2':'#304752')+'" stroke="'+(active?'#eaf6c2':'#90aeb3')+'" stroke-width="2"/><text x="'+x+'" y="'+(y+6)+'" text-anchor="middle" fill="'+(active?'#142c35':'#e9f5ec')+'" font-size="18" font-weight="bold">'+g+'</text>'};
function draw(v){
  const a=v.source==='amber',t=v.source==='teal';
  const light=a?'#ffca68':t?'#8fe8d5':'#8ca1a5';
  let svg='<rect x="5" y="5" width="630" height="350" rx="22" fill="#142c35" stroke="#617b80" stroke-width="2"/><text x="27" y="38" fill="#b4d4d5" font-size="13" letter-spacing="3">SIGNAL GLASS / '+v.view.toUpperCase()+'</text>';
  for(const [label,y,on,base] of [['AMBER',112,a,'#ffca68'],['TEAL',248,t,'#8fe8d5']]){
    svg+='<rect x="23" y="'+(y-20)+'" width="90" height="40" rx="20" fill="'+(on?base:'#293e47')+'" stroke="'+base+'" stroke-width="2"/><text x="68" y="'+(y+5)+'" text-anchor="middle" font-size="12" font-weight="bold" fill="'+(on?'#142c35':'#d3e5e5')+'">'+label+(on?' ●':'')+'</text>';
  }
  if(v.view==='case'){
    svg+='<rect x="137" y="62" width="333" height="236" rx="15" fill="#36545d" stroke="#8ca4a8" stroke-width="3"/><path d="M147 74 L459 74 M147 286 L459 286" stroke="#597781"/><text x="303" y="163" text-anchor="middle" fill="#d8e7df" font-size="21" letter-spacing="2">SEALED CASE</text><text x="303" y="188" text-anchor="middle" fill="#bbd3d5" font-size="13">No internal path visible</text>';
    for(const x of [153,453])for(const y of [80,280])svg+='<circle cx="'+x+'" cy="'+y+'" r="4" stroke="#a6bec0" fill="#1c363d"/>';
  }else{
    if(v.view==='cutaway'){
      // All links and switches visible in cutaway, including inactive choices.
      for(const g of ['A','B','C','D'])for(const h of (g==='A'||g==='B'?['C','D']:['E','F']))svg+=edge(g,h,'#54727b',2,'4 6');
      for(const pair of v.switches){const [g,h]=pair.split('→');svg+=edge(g,h,'#b8d0c5',4);}
    }
    for(let i=1;i<v.route.length;i++)svg+=edge(v.route[i-1],v.route[i],light,7);
    if(v.route.length){const [x,y]=POS[v.route[0]];svg+='<path d="M113 '+y+' H'+(x-22)+'" stroke="'+light+'" stroke-width="7"/>'}
    for(const g of ['A','B','C','D'])if(v.view==='cutaway'||v.route.includes(g))svg+=node(g,v.route.includes(g));
    svg+='<text x="320" y="324" fill="#b4d4d5" text-anchor="middle" font-size="13">'+(v.view==='trace'?'ACTIVE PATH ONLY': 'DOTTED = AVAILABLE · PALE = SELECTED · THICK = ACTIVE')+'</text>';
  }
  for(const g of ['E','F'])svg+=node(g,v.lit===g)+'<text x="553" y="'+(POS[g][1]+39)+'" fill="#b4d4d5" text-anchor="middle" font-size="12">'+(v.lit===g?'LIT':'OFF')+'</text>';
  return svg;
}
if(typeof module!=='undefined')module.exports={draw};
