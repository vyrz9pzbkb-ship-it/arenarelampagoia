#!/usr/bin/env node
// Treino contínuo por self-play: o bot treina contra a versão atual dele mesmo.
//
// Cada geração:
//   1. cria alguns desafiantes mutando o campeão atual (best-bot.json);
//   2. triagem: cada desafiante joga poucas partidas contra o campeão;
//   3. o melhor da triagem joga centenas de partidas novas contra o campeão,
//      dos dois lados do mapa. Só vira o novo campeão se vencer mais de 55%;
//   4. trava contra "pedra-papel-tesoura": quem passa no duelo também joga contra
//      a IA original e não pode ficar mais de 4 pontos abaixo do campeão nessa medida
//      (senão ele só aprendeu a explorar o campeão, não a jogar melhor).
// Cada geração vira uma linha em treino/selfplay-log.jsonl, e o gráfico
// treino/selfplay.svg é refeito no fim.
//
// Uso:
//   node tools/selfplay.js [--minutos 20] [--geracoes 0] [--desafiantes 10]
//                          [--triagem 8] [--duelo 100] [--original 50] [--limiar 0.55] [--max 240]
//
//   --minutos     para de começar gerações novas depois desse tempo
//   --geracoes    limite de gerações (0 = sem limite, só o tempo)
//   --triagem     sementes por desafiante na triagem (cada uma = 2 partidas)
//   --duelo       sementes do duelo final (100 = 200 partidas)
//   --original    sementes da medida contra a IA original de quem passa no duelo
//   --tolerancia  quanto o desafiante pode ficar abaixo do campeão contra a IA original
//   --limiar      fração de vitórias que o desafiante precisa passar
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
const {loadGame,seeded}=require('./sim.js');
const {makePool}=require('./pool.js');

function args(){
 const o={minutos:20,geracoes:0,desafiantes:10,triagem:8,duelo:100,original:75,limiar:.55,tolerancia:.04,max:240};
 const a=process.argv.slice(2);
 for(let i=0;i<a.length;i+=2){const k=a[i].replace(/^--/,'');
  if(k==='help'||k==='h'){console.log(fs.readFileSync(__filename,'utf8').split('\n').slice(1,27).map(l=>l.replace(/^\/\/ ?/,'')).join('\n'));process.exit(0)}
  if(!(k in o)){console.error(`Opção desconhecida: ${a[i]}`);process.exit(1)}
  o[k]=Number(a[i+1]);if(!Number.isFinite(o[k])){console.error(`Valor inválido pra --${k}`);process.exit(1)}}
 return o;
}
const o=args();
const ROOT=path.join(__dirname,'..');
const BEST=path.join(ROOT,'best-bot.json'),LOG=path.join(ROOT,'treino','selfplay-log.jsonl');
const GENES=vm.runInContext('BOT_GENES',loadGame(1));
const NAMES=Object.keys(GENES);
const DEFAULT=Object.fromEntries(NAMES.map(n=>[n,GENES[n][2]]));
const round=b=>Object.fromEntries(NAMES.map(n=>[n,Math.round(b[n]*1000)/1000]));

// sementes novas a cada execução (o que foi usado fica no log)
const runSeed=crypto.randomBytes(4).readUInt32BE(0);
const rand=seeded(runSeed);
const gauss=()=>{let u=0,v=0;while(!u)u=rand();while(!v)v=rand();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
const newSeeds=n=>Array.from({length:n},()=>Math.floor(rand()*4294967296));
function mutate(b){const c={...b};let changed=false;
 const sigma=.04+rand()*.12,rate=.2+rand()*.35;
 for(const n of NAMES)if(rand()<rate){c[n]=Math.min(GENES[n][1],Math.max(GENES[n][0],c[n]+gauss()*sigma*(GENES[n][1]-GENES[n][0])));changed=true}
 if(!changed){const n=NAMES[Math.floor(rand()*NAMES.length)];c[n]=Math.min(GENES[n][1],Math.max(GENES[n][0],c[n]+gauss()*.1*(GENES[n][1]-GENES[n][0])))}
 return round(c)}

function loadBest(){
 const b=JSON.parse(fs.readFileSync(BEST,'utf8'));
 b.versao=b.versao||1;b.params={...DEFAULT,...b.params};return b}
function saveBest(b){
 fs.writeFileSync(BEST,JSON.stringify(b,null,2)+'\n');
 fs.writeFileSync(path.join(ROOT,'js','best-bot.js'),'// Gerado a partir de best-bot.json (tools/evolucao.js e tools/selfplay.js). Não edite à mão.\nvar BEST_BOT='+JSON.stringify(b)+';\n');
}
function lastGeneration(){
 if(!fs.existsSync(LOG))return 0;
 const lines=fs.readFileSync(LOG,'utf8').trim().split('\n').filter(Boolean);
 return lines.length?JSON.parse(lines[lines.length-1]).geracao:0}

const pct=v=>(v*100).toFixed(1).padStart(5)+'%';
(async()=>{
 const t0=Date.now(),pool=makePool();
 let best=loadBest(),gen=lastGeneration(),accepted=0,done=0;
 fs.mkdirSync(path.dirname(LOG),{recursive:true});
 console.log(`Self-play · campeão atual: versão ${best.versao} · ${pool.size} workers · até ${o.minutos} min · semente ${runSeed}`);
 console.log(`Desafiante precisa vencer mais de ${pct(o.limiar).trim()} de ${o.duelo*2} partidas contra o campeão.\n`);
 while(Date.now()-t0<o.minutos*60000&&(!o.geracoes||done<o.geracoes)){
  gen++;done++;const g0=Date.now();
  // triagem
  const cands=Array.from({length:o.desafiantes},()=>mutate(best.params));
  const tri=[];const seedsT=newSeeds(o.triagem);
  for(const c of cands)tri.push({c,...await pool.duel(c,best.params,seedsT,o.max)});
  tri.sort((a,b)=>b.win-a.win||b.diff-a.diff);
  const top=tri[0];
  // duelo final, com sementes que a triagem não usou
  const duel=await pool.duel(top.c,best.params,newSeeds(o.duelo),o.max);
  const passou=duel.win>o.limiar;
  const entry={geracao:gen,data:new Date().toISOString(),campeao:best.versao,desafiante:Math.round(duel.win*1000)/1000,
   saldoGemas:Math.round(duel.diff*10)/10,partidas:duel.n,triagem:Math.round(top.win*1000)/1000,aceito:false};
  let vo=null;
  if(passou){
   vo=await pool.duel(top.c,null,newSeeds(o.original),o.max);
   entry.contraOriginal=Math.round(vo.win*1000)/1000;
   const ref=best.vitoriasContraOriginal??0;
   if(vo.win>=ref-o.tolerancia)entry.aceito=true;else entry.motivo=`piorou contra a IA original (${pct(vo.win).trim()} < ${pct(ref).trim()})`;
  }
  const ok=entry.aceito;
  if(ok){
   best={versao:best.versao+1,origem:'self-play',geracao:gen,vitoriasContraAnterior:entry.desafiante,
    vitoriasContraOriginal:entry.contraOriginal,partidasNaMedida:vo.n,criadoEm:entry.data,params:top.c};
   saveBest(best);accepted++;
   entry.novaVersao=best.versao;
  }
  fs.appendFileSync(LOG,JSON.stringify(entry)+'\n');
  console.log(`Geração ${String(gen).padStart(4)}  desafiante ${pct(duel.win)} contra v${entry.campeao}  ${ok?`✔ vira v${best.versao} (contra a IA original: ${pct(best.vitoriasContraOriginal).trim()})`:passou?`✘ ${entry.motivo}`:'✘ fica o campeão'}  (${((Date.now()-g0)/1000).toFixed(0)}s)`);
 }
 pool.close();
 require('./grafico.js').selfplay(LOG,path.join(ROOT,'treino','selfplay.svg'));
 console.log(`\n${done} gerações, ${accepted} trocas de campeão, ${pool.played} partidas em ${((Date.now()-t0)/60000).toFixed(1)} min. Campeão: versão ${best.versao}.`);
})().catch(e=>{console.error(e);process.exit(1)});
