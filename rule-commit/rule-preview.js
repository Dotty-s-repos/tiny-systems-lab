/* Explicit, intentionally limited movement grammar for board-game prototypes.
   Not a general natural-language compiler or an orthodox chess engine. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory();
 else root.RulePreview=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const classes=new Map([['pawns','pawn'],['knights','knight'],['bishops','bishop'],
  ['rooks','rook'],['queens','queen'],['kings','king'],['frogs','frog']]);
 const directions={
   diagonally:[[1,1],[1,-1],[-1,1],[-1,-1]],
   orthogonally:[[1,0],[-1,0],[0,1],[0,-1]]
 };
 const example='Bishops can only move exactly two squares diagonally';
 const numbers=new Map([['one',1],['two',2],['three',3],['four',4],['five',5],['six',6],['seven',7]]);
 function parse(input) {
   const cleaned=typeof input==='string'?input.trim().toLowerCase().replace(/\s+/g,' ').replace(/[.!]$/,''):'';
   const m=/^(pawns|knights|bishops|rooks|queens|kings|frogs) can only (move|jump) exactly (one|two|three|four|five|six|seven|[1-7]) square(s)? (diagonally|orthogonally)$/.exec(cleaned);
   if(!m)return {ok:false,reason:'Unsupported rule. Nothing changed.',example};
   const distance=numbers.get(m[3])||Number(m[3]);
   if((distance===1&&m[4])||(distance!==1&&!m[4]))return {ok:false,reason:'Distance and square(s) disagree. Nothing changed.',example};
   const rule=Object.freeze({piece:classes.get(m[1]),mode:m[2],distance,direction:m[5]});
   return {ok:true,rule,description:rule.piece+' replaces its ordinary geometry: exactly '+distance+' '+m[5]+
     '; '+(rule.mode==='jump'?'intermediate squares may be occupied':'intermediate squares must be empty')+
     '; cannot land on a friendly piece. No king-safety rules are applied by this geometry preview.'};
 }
 function moves(rule, x,y, side, board) {
   if(!rule||!directions[rule.direction]||!['move','jump'].includes(rule.mode)||
     !Number.isInteger(rule.distance)||rule.distance<1||rule.distance>7||
     !Number.isInteger(x)||!Number.isInteger(y)||x<0||x>7||y<0||y>7)throw new TypeError('Invalid preview arguments');
   if(!Array.isArray(board)||board.length!==64||!['white','black'].includes(side)||
     board.some(c=>c!==null&&c!=='white'&&c!=='black')||board[y*8+x]!==side)
     throw new TypeError('Board must have 64 cells and a matching source piece');
   const result=[];
   for(const [dx,dy] of directions[rule.direction]){
     const ex=x+dx*rule.distance,ey=y+dy*rule.distance;
     if(ex<0||ex>7||ey<0||ey>7||board[ey*8+ex]===side)continue;
     let blocked=false;
     if(rule.mode==='move')for(let i=1;i<rule.distance;i++)if(board[(y+dy*i)*8+x+dx*i]!==null){blocked=true;break}
     if(!blocked)result.push({x:ex,y:ey,capture:board[ey*8+ex]!==null});
   }
   return result.sort((a,b)=>(a.y*8+a.x)-(b.y*8+b.x));
 }
 return {parse,moves,example};
});
