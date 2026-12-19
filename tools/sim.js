// Carrega a parte do jogo que não usa o navegador (map, brawlers, game, bot) num
// contexto isolado do Node e joga partidas IA contra IA com arena.sim.
// Usado por tools/treino.js e tools/evolucao.js.
const fs=require('fs'),path=require('path'),vm=require('vm');

// gerador simples com semente (mulberry32)
function seeded(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}

function loadGame(seed){
 const ctx=vm.createContext({console});
 const M=vm.runInContext('Math',ctx);
 if(seed!=null)M.random=seeded(seed);
 const dir=path.join(__dirname,'..','js');
 for(const f of['map.js','brawlers.js','game.js','bot.js'])
  vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),ctx,{filename:f});
 ctx.reseed=s=>{M.random=seeded(s)};
 return ctx;
}

// Uma partida completa. brains = [cérebro do azul, cérebro do vermelho] (null = IA original).
// Devolve o vencedor (0, 1 ou null = empate por tempo), o placar de gemas e a duração.
function playMatch(ctx,brains,seed,max=300){
 if(seed!=null)ctx.reseed(seed);
 const {arena}=ctx;
 arena.start(null,brains||[null,null]);
 while(!arena.G.over&&arena.G.t<max)arena.sim(1);
 const G=arena.G,fim=G.over?G.final:{gems:G.gc||[0,0],t:G.t};
 return{winner:G.over?G.winner:null,gems:fim.gems.slice(),t:fim.t,G};
}

module.exports={seeded,loadGame,playMatch};
