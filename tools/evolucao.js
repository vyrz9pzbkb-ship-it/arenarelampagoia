#!/usr/bin/env node
// Treino evolutivo da IA: roda milhares de partidas IA contra IA sem desenhar nada
// (arena.sim) e ajusta os parâmetros dos bots (BOT_GENES, em js/bot.js).
//
// Cada geração:
//   1. cada bot da população joga contra a IA original, dos dois lados do mapa,
//      com as mesmas sementes pra todos (comparação justa);
//   2. os melhores (elite) passam direto; o resto da população é feito cruzando
//      e mutando a elite;
//   3. o melhor da geração joga uma bateria nova de partidas, com sementes que
//      ele nunca viu: essa é a taxa de vitória mostrada no gráfico.
//
// No fim, o campeão é medido numa bateria grande e salvo em best-bot.json
// (e em js/best-bot.js, pra o jogo carregar até abrindo o arquivo direto do disco).
//
// Uso:
//   node tools/evolucao.js [--geracoes 25] [--populacao 24] [--elite 6]
//                          [--sementes 8] [--teste 30] [--final 150] [--seed 1] [--max 240]
//
//   --sementes  sementes por bot por geração (cada uma vale 2 partidas, uma de cada lado)
//   --teste     sementes novas pra medir o melhor de cada geração
//   --final     sementes novas pra medir o campeão no fim
//   --max       segundos de jogo antes de a partida contar como empate
const {Worker,isMainThread,parentPort,workerData}=require('worker_threads');
const os=require('os'),fs=require('fs'),path=require('path');
const {loadGame,playMatch,seeded}=require('./sim.js');

if(!isMainThread){
 // ---------- worker: joga as partidas que receber ----------
 const ctx=loadGame(1);
 parentPort.on('message',jobs=>{
  const out=jobs.map(j=>{
   const brains=j.side===0?[j.brain,null]:[null,j.brain];
   const r=playMatch(ctx,brains,j.seed,j.max);
   const me=j.side,op=1-me;
   return{id:j.id,score:r.winner===me?1:r.winner===op?0:.5,diff:r.gems[me]-r.gems[op],t:r.t};
  });
  parentPort.postMessage(out);
 });
 return;
}

// ---------- principal ----------
function args(){
 const o={geracoes:25,populacao:24,elite:6,sementes:8,teste:30,final:150,seed:1,max:240};
 const a=process.argv.slice(2);
 for(let i=0;i<a.length;i+=2){const k=a[i].replace(/^--/,'');
  if(k==='help'||k==='h'){console.log(fs.readFileSync(__filename,'utf8').split('\n').slice(1,23).map(l=>l.replace(/^\/\/ ?/,'')).join('\n'));process.exit(0)}
  if(!(k in o)){console.error(`Opção desconhecida: ${a[i]}`);process.exit(1)}
  o[k]=Number(a[i+1]);if(!Number.isFinite(o[k])){console.error(`Valor inválido pra --${k}`);process.exit(1)}}
 return o;
}
const o=args();
const ROOT=path.join(__dirname,'..');
const GENES=require('vm').runInContext('BOT_GENES',loadGame(1));
const NAMES=Object.keys(GENES);
const rand=seeded(o.seed*7919+13);
const gauss=()=>{let u=0,v=0;while(!u)u=rand();while(!v)v=rand();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
const clampG=(n,v)=>Math.min(GENES[n][1],Math.max(GENES[n][0],v));
const round=b=>Object.fromEntries(NAMES.map(n=>[n,Math.round(b[n]*1000)/1000]));
const DEFAULT=Object.fromEntries(NAMES.map(n=>[n,GENES[n][2]]));

function mutate(b,sigma,rate){const c={...b};
 for(const n of NAMES)if(rand()<rate)c[n]=clampG(n,c[n]+gauss()*sigma*(GENES[n][1]-GENES[n][0]));
 return c}
function cross(a,b){const c={};for(const n of NAMES)c[n]=rand()<.5?a[n]:b[n];return c}

// ---------- pool de workers ----------
const N=Math.max(1,Math.min(os.cpus().length,8));
const workers=Array.from({length:N},()=>new Worker(__filename));
let played=0,fail=null;
for(const w of workers)w.on('error',e=>{if(fail)fail(e)});
function runAll(jobs){
 return new Promise((res,rej)=>{fail=rej;
  const results=[];let next=0,busy=0;const CH=4;
  const feed=w=>{if(next>=jobs.length){if(!busy)res(results);return}
   const chunk=jobs.slice(next,next+CH);next+=chunk.length;busy++;
   w.once('message',r=>{busy--;results.push(...r);played+=r.length;feed(w)});w.postMessage(chunk)};
  for(const w of workers)feed(w);
 });
}
// avalia vários cérebros contra a IA original nas mesmas sementes, dos dois lados
async function evaluate(brains,seeds){
 const jobs=[];brains.forEach((b,i)=>{for(const s of seeds)for(const side of[0,1])jobs.push({id:i,brain:round(b),seed:s,side,max:o.max})});
 const r=await runAll(jobs);
 return brains.map((_,i)=>{const m=r.filter(x=>x.id===i);
  const win=m.reduce((s,x)=>s+x.score,0)/m.length,diff=m.reduce((s,x)=>s+x.diff,0)/m.length;
  return{win,diff,fit:win+.02*Math.max(-10,Math.min(10,diff))/10,n:m.length}});
}
let seedCounter=o.seed*1000003;
const newSeeds=n=>Array.from({length:n},()=>(seedCounter=(seedCounter*1103515245+12345)>>>0));

const bar=(v,w=30)=>'█'.repeat(Math.round(v*w)).padEnd(w,'·');
const pct=v=>(v*100).toFixed(1).padStart(5)+'%';

(async()=>{
 const t0=Date.now();
 console.log(`Treino evolutivo · ${o.geracoes} gerações · população ${o.populacao} · ${N} workers`);
 console.log(`Cada bot joga ${o.sementes*2} partidas por geração contra a IA original.\n`);
 let pop=[{...DEFAULT}];while(pop.length<o.populacao)pop.push(mutate(DEFAULT,.2,.6));
 const hist=[];let best=null;
 // linha de base: a IA original contra ela mesma
 const base=(await evaluate([DEFAULT],newSeeds(o.teste)))[0];
 console.log(`Geração  0 (IA original contra ela mesma): ${pct(base.win)} ${bar(base.win)}`);
 hist.push({geracao:0,teste:base.win,treinoMelhor:base.win,treinoMedia:base.win,partidas:played});
 for(let g=1;g<=o.geracoes;g++){
  const sigma=.16*(1-.6*(g-1)/Math.max(1,o.geracoes-1));
  const sc=await evaluate(pop,newSeeds(o.sementes));
  const order=pop.map((b,i)=>({b,...sc[i]})).sort((a,b)=>b.fit-a.fit);
  const elite=order.slice(0,o.elite);
  const test=(await evaluate([elite[0].b],newSeeds(o.teste)))[0];
  const media=order.reduce((s,x)=>s+x.win,0)/order.length;
  // guarda o campeão pela nota em partidas nunca vistas (menos sorte de amostra)
  if(!best||test.win>=best.test){best={b:elite[0].b,test:test.win,geracao:g}}
  hist.push({geracao:g,teste:test.win,treinoMelhor:elite[0].win,treinoMedia:media,partidas:played});
  console.log(`Geração ${String(g).padStart(2)}  teste ${pct(test.win)} ${bar(test.win)}  treino: melhor ${pct(elite[0].win)} · média ${pct(media)}  (${played} partidas, ${((Date.now()-t0)/1000).toFixed(0)}s)`);
  // próxima geração: elite + filhos (cruzamento + mutação); o campeão atual sempre volta
  const next=elite.map(e=>e.b);if(!next.includes(best.b))next.push(best.b);
  while(next.length<o.populacao){const a=elite[Math.floor(rand()*elite.length)].b,b=elite[Math.floor(rand()*elite.length)].b;
   next.push(mutate(rand()<.5?cross(a,b):a,sigma,.35))}
  pop=next;
 }
 // medida final do campeão, numa bateria grande e nova
 const fin=(await evaluate([best.b],newSeeds(o.final)))[0];
 console.log(`\nCampeão (geração ${best.geracao}): vence ${pct(fin.win)} de ${fin.n} partidas novas contra a IA original · saldo médio de gemas ${fin.diff.toFixed(1)}`);
 const out={geracao:best.geracao,vitoriasContraOriginal:Math.round(fin.win*1000)/1000,partidasNaMedida:fin.n,
  partidasNoTreino:played,criadoEm:new Date().toISOString(),config:o,params:round(best.b)};
 fs.writeFileSync(path.join(ROOT,'best-bot.json'),JSON.stringify(out,null,2)+'\n');
 fs.writeFileSync(path.join(ROOT,'js','best-bot.js'),'// Gerado por tools/evolucao.js a partir de best-bot.json. Não edite à mão.\nvar BEST_BOT='+JSON.stringify(out)+';\n');
 fs.mkdirSync(path.join(ROOT,'treino'),{recursive:true});
 fs.writeFileSync(path.join(ROOT,'treino','historico.json'),JSON.stringify({config:o,final:out.vitoriasContraOriginal,geracoes:hist},null,2)+'\n');
 require('./grafico.js')(path.join(ROOT,'treino','historico.json'),path.join(ROOT,'treino','grafico.svg'));
 console.log(`Salvo em best-bot.json, js/best-bot.js, treino/historico.json e treino/grafico.svg · ${played} partidas em ${((Date.now()-t0)/60000).toFixed(1)} min`);
 for(const w of workers)w.terminate();
})();
