#!/usr/bin/env node
// Modo de treino headless: roda partidas IA contra IA sem desenhar nada
// e salva o placar de cada partida em results.json.
//
// Carrega só a parte do jogo que não usa o navegador (map, brawlers, game, bot)
// num contexto isolado do Node e usa a mesma função arena.sim do jogo.
//
// Uso:
//   node tools/treino.js [--partidas 20] [--max 300] [--seed 123] [--saida results.json]
//
//   --partidas  quantas partidas rodar (padrão 20)
//   --max       limite de tempo de jogo por partida, em segundos (padrão 300);
//               se ninguém vencer até lá, a partida conta como empate
//   --seed      semente do sorteio, pra repetir exatamente os mesmos resultados
//   --saida     arquivo de saída (padrão results.json na pasta atual)

const fs=require('fs'),path=require('path'),vm=require('vm');

function args(){
 const o={partidas:20,max:300,seed:null,saida:'results.json'};
 const a=process.argv.slice(2);
 for(let i=0;i<a.length;i++){
  const k=a[i].replace(/^--/,''),v=a[i+1];
  if(k==='help'||k==='h'){console.log(fs.readFileSync(__filename,'utf8').split('\n').slice(1,16).map(l=>l.replace(/^\/\/ ?/,'')).join('\n'));process.exit(0)}
  if(!(k in o)){console.error(`Opção desconhecida: ${a[i]}`);process.exit(1)}
  o[k]=k==='saida'?v:Number(v);i++;
  if(k!=='saida'&&!Number.isFinite(o[k])){console.error(`Valor inválido pra --${k}: ${v}`);process.exit(1)}
 }
 return o;
}

// gerador simples com semente (mulberry32)
function seeded(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}

function loadGame(seed){
 const ctx=vm.createContext({console});
 if(seed!=null)vm.runInContext('Math',ctx).random=seeded(seed);
 const dir=path.join(__dirname,'..','js');
 for(const f of['map.js','brawlers.js','game.js','bot.js'])
  vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),ctx,{filename:f});
 return ctx;
}

function main(){
 const o=args();
 const ctx=loadGame(o.seed);
 const {arena}=ctx,KINDS=vm.runInContext("KINDS",ctx);
 const team=t=>t===0?'azul':t===1?'vermelho':null;
 const partidas=[];
 const t0=Date.now();
 for(let n=1;n<=o.partidas;n++){
  arena.start(null); // null = ninguém é jogador, os 6 são bots
  while(!arena.G.over&&arena.G.t<o.max)arena.sim(1);
  const G=arena.G;
  const fim=G.over?G.final:{gems:G.gc||[0,0],t:G.t};
  const lutadores=G.units.filter(u=>KINDS[u.kind]).map(u=>({time:team(u.team),lutador:u.kind,abates:u.kills,gemasNaMao:u.gems}));
  const r={partida:n,vencedor:team(G.over?G.winner:null),gemas:{azul:fim.gems[0],vermelho:fim.gems[1]},duracao:Math.round(fim.t*10)/10,lutadores};
  partidas.push(r);
  console.log(`#${String(n).padStart(3)}  ${(r.vencedor||'empate').padEnd(8)}  💎 ${r.gemas.azul} x ${r.gemas.vermelho}  ${r.duracao}s`);
 }
 const resumo={azul:0,vermelho:0,empate:0};
 for(const p of partidas)resumo[p.vencedor||'empate']++;
 const out={geradoEm:new Date().toISOString(),config:{partidas:o.partidas,maxSegundos:o.max,seed:o.seed},resumo,partidas};
 fs.writeFileSync(o.saida,JSON.stringify(out,null,2));
 console.log(`\nAzul ${resumo.azul} · Vermelho ${resumo.vermelho} · Empate ${resumo.empate}  (${((Date.now()-t0)/1000).toFixed(1)}s reais)`);
 console.log(`Salvo em ${path.resolve(o.saida)}`);
}
main();
