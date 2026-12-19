// ---------- CONTROLES ----------
const keys={};let mouse={x:0,y:0,down:false},touchMode=false;
const sticks={L:null,R:null},supBtn={x:0,y:0,r:38};
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key===' '&&G&&G.me){e.preventDefault();const w=toWorld(mouse.x,mouse.y);superUse(G.me,w.x,w.y)}});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
cv.addEventListener('contextmenu',e=>e.preventDefault());
function toWorld(sx,sy){const v=G.view||{s:1,ox:0,oy:0};return{x:(sx*DPR-v.ox)/v.s,y:(sy*DPR-v.oy)/v.s}}
cv.addEventListener('pointerdown',e=>{
 if(!G||!G.me)return;
 if(e.pointerType==='touch'){touchMode=true;
  if(Math.hypot(e.clientX-supBtn.x,e.clientY-supBtn.y)<supBtn.r+8){const me=G.me;const tgt=nearestFoe(me);const a=sticks.R?{x:me.x+sticks.R.dx*5,y:me.y+sticks.R.dy*5}:tgt?{x:tgt.x,y:tgt.y}:{x:me.x+me.ax*4,y:me.y+me.ay*4};superUse(me,a.x,a.y);return}
  const side=e.clientX<innerWidth/2?'L':'R';sticks[side]={id:e.pointerId,ox:e.clientX,oy:e.clientY,dx:0,dy:0,m:0};
  if(side==='R'&&G.me.kind==='bolha')startCharge(G.me);
  return}
 if(e.button===2){const w=toWorld(e.clientX,e.clientY);superUse(G.me,w.x,w.y);return}
 mouse.down=true;const w=toWorld(e.clientX,e.clientY);
 if(G.me.kind==='bolha')startCharge(G.me);else attack(G.me,w.x,w.y);
});
addEventListener('pointermove',e=>{mouse.x=e.clientX;mouse.y=e.clientY;
 for(const s of['L','R']){const t=sticks[s];if(t&&t.id===e.pointerId){let dx=e.clientX-t.ox,dy=e.clientY-t.oy,m=Math.hypot(dx,dy);const c=Math.min(m,60);t.dx=m?dx/m*c/60:0;t.dy=m?dy/m*c/60:0;t.m=c/60}}});
addEventListener('pointerup',e=>{
 if(!G||!G.me)return;
 for(const s of['L','R']){const t=sticks[s];if(t&&t.id===e.pointerId){sticks[s]=null;
  if(s==='R'){const me=G.me,k=KINDS[me.kind];let ax=t.dx,ay=t.dy,m=t.m;
   if(m<.2){const f=nearestFoe(me);if(f){const d=dist(f,me)||1;ax=(f.x-me.x)/d;ay=(f.y-me.y)/d;m=Math.min(1,d/k.range)}else{ax=me.ax;ay=me.ay;m=.8}}
   else{const d=Math.hypot(ax,ay)||1;ax/=d;ay/=d}
   me.ax=ax;me.ay=ay;
   if(me.kind==='bolha')releaseCharge(me);else attack(me,me.x+ax*Math.max(1.5,m*k.range),me.y+ay*Math.max(1.5,m*k.range))}}}
 if(e.pointerType!=='touch'&&mouse.down){mouse.down=false;if(G.me.kind==='bolha')releaseCharge(G.me)}
});
function nearestFoe(u){let b=null,bd=1e9;for(const t of G.units)if(canHit(t,u.team)&&!hidden(t,u.team)){const d=dist(t,u);if(d<bd){bd=d;b=t}}return b}
function playerInput(dt){
 const me=G.me;if(!me||me.dead)return;
 let mx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),my=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
 if(sticks.L){mx=sticks.L.dx;my=sticks.L.dy}
 moveUnit(me,mx,my,dt);
 if(!touchMode){const w=toWorld(mouse.x,mouse.y);const dx=w.x-me.x,dy=w.y-me.y,d=Math.hypot(dx,dy)||1;me.ax=dx/d;me.ay=dy/d}
 else if(sticks.R&&sticks.R.m>.2){const d=Math.hypot(sticks.R.dx,sticks.R.dy)||1;me.ax=sticks.R.dx/d;me.ay=sticks.R.dy/d}
}

// ---------- GANCHOS DA INTERFACE (chamados por game.js) ----------
function uiStart(pick){
 document.getElementById('menu').hidden=true;document.getElementById('hud').hidden=false;document.getElementById('end').hidden=true;
 document.getElementById('hint').hidden=!pick;
 document.getElementById('me').hidden=!pick;
 if(pick)document.getElementById('hint').textContent=pick==='bolha'?'Segure o clique pra encher a bolha e solte perto deles.':pick==='mala'?'Mire numa parede ou num inimigo: a mala quica e pega quem tá atrás.':'Ataque duas vezes seguidas pra fechar o triângulo. Deixe eles em cima da linha.';
}
function uiEnd(team){
 const mine=G.me?G.me.team:null;
 document.getElementById('endt').textContent=mine===null?(team===0?'Azul (IA original) venceu!':'Vermelho (IA treinada) venceu!'):(team===mine?'Vitória!':'Derrota');
 document.getElementById('end').hidden=false;
}

// ---------- LOOP ----------
let last=performance.now();
function loop(now){
 const dt=Math.min(.05,(now-last)/1000);last=now;
 if(G&&!G.over){playerInput(dt);for(const u of G.units)if(u.isBot&&u!==G.me)bot(u,dt);step(dt)}
 if(G){render();hud()}
 requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// ---------- MENU ----------
// Os inimigos usam o melhor bot treinado (js/best-bot.js, gerado de best-bot.json por tools/evolucao.js).
// No modo "Assistir", o azul usa a IA original e o vermelho a treinada.
const TRAINED=typeof BEST_BOT!=='undefined'&&BEST_BOT&&BEST_BOT.params?BEST_BOT.params:null;
const play=pick=>start(pick,[null,TRAINED]);
const picks=document.getElementById('picks');
picks.innerHTML=Object.entries(KINDS).map(([id,k])=>`<button class="card" data-k="${id}"><canvas width="400" height="200"></canvas><span class="tag">${k.tag}</span><b>${k.name}</b><small>Vida ${k.hp.toLocaleString('pt-BR')}. ${k.desc}</small></button>`).join('');
const cards=[...picks.querySelectorAll('.card')].map(b=>{b.onclick=()=>play(b.dataset.k);return{k:b.dataset.k,c:b.querySelector('canvas').getContext('2d'),hover:false,b}});
cards.forEach(cd=>{cd.b.onpointerenter=()=>cd.hover=true;cd.b.onpointerleave=()=>cd.hover=false});
function drawCards(){
 if(!document.getElementById('menu').hidden){const t=performance.now()/1000;
  for(const cd of cards){const c=cd.c;c.fillStyle='#ecd092';c.fillRect(0,0,400,200);
   c.fillStyle='rgba(190,140,70,.15)';c.beginPath();c.ellipse(200,170,170,30,0,0,P2);c.fill();
   drawBody(c,cd.k,200,100,150,'#2f7bff',Math.sin(t*.8)*.6,.4,false,{t,move:cd.hover?1:0,id:cd.k.length})}}
 requestAnimationFrame(drawCards);
}
requestAnimationFrame(drawCards);
if(TRAINED)document.getElementById('ia').textContent=`Os inimigos usam a IA treinada, versão ${BEST_BOT.versao||1}${BEST_BOT.origem==='self-play'?' (treinando sozinha por self-play)':''}: vence ${Math.round(BEST_BOT.vitoriasContraOriginal*100)}% das partidas contra a IA original.`;
document.getElementById('watch').onclick=()=>play(null);
document.getElementById('again').onclick=()=>play(G.pick);
const toMenu=()=>{G=null;document.getElementById('menu').hidden=false;document.getElementById('hud').hidden=true;document.getElementById('end').hidden=true;cx.clearRect(0,0,cv.width,cv.height)};
document.getElementById('tomenu').onclick=toMenu;document.getElementById('quit').onclick=toMenu;
