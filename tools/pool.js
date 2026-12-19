// Pool de workers que jogam partidas headless em paralelo (arena.sim).
// Cada trabalho: {id, blue, red, seed, max} → {id, winner, gems, t}
// blue/red = cérebros dos bots (null = IA original).
const {Worker,isMainThread,parentPort}=require('worker_threads');
const os=require('os');
const {loadGame,playMatch}=require('./sim.js');

if(!isMainThread&&require.main===module){
 const ctx=loadGame(1);
 parentPort.on('message',jobs=>parentPort.postMessage(jobs.map(j=>{
  const r=playMatch(ctx,[j.blue,j.red],j.seed,j.max);
  return{id:j.id,winner:r.winner,gems:r.gems,t:r.t};
 })));
}

function makePool(n){
 n=n||Math.max(1,Math.min(os.cpus().length,8));
 const workers=Array.from({length:n},()=>new Worker(__filename));
 let fail=null,played=0;
 for(const w of workers)w.on('error',e=>{if(fail)fail(e)});
 function run(jobs){
  return new Promise((res,rej)=>{fail=rej;
   const out=[];let next=0,busy=0;const CH=4;
   const feed=w=>{if(next>=jobs.length){if(!busy)res(out);return}
    const chunk=jobs.slice(next,next+CH);next+=chunk.length;busy++;
    w.once('message',r=>{busy--;out.push(...r);played+=r.length;feed(w)});w.postMessage(chunk)};
   for(const w of workers)feed(w);
  });
 }
 // "a" contra "b" em cada semente, dos dois lados. Devolve a taxa de vitória de "a" (empate = meio ponto).
 async function duel(a,b,seeds,max){
  const jobs=[];for(const s of seeds){jobs.push({id:0,blue:a,red:b,seed:s,max});jobs.push({id:1,blue:b,red:a,seed:s,max})}
  const r=await run(jobs);
  let score=0,diff=0;
  for(const x of r){const me=x.id===0?0:1,op=1-me;score+=x.winner===me?1:x.winner===op?0:.5;diff+=x.gems[me]-x.gems[op]}
  return{win:score/r.length,diff:diff/r.length,n:r.length};
 }
 return{run,duel,size:n,get played(){return played},close(){for(const w of workers)w.terminate()}};
}
module.exports={makePool};
