'use strict';
const {initial,transact}=require('./model');
const readline=require('readline');
const rl=readline.createInterface({input:process.stdin,output:process.stdout,terminal:process.stdin.isTTY});
let state=initial();
console.log('Pocket Recall — fictional facts, explicit corrections. Type help or exit.');
rl.on('line',line=>{
 if(line.trim().toLowerCase()==='exit'){rl.close();return}
 let out=transact(state,line);state=out.state;console.log(out.result.text);
});
