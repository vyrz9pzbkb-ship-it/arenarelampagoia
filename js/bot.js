// ---------- IA (bots) ----------
const pathCache=new Map();
function flow(gx,gy){
 const key=gx+','+gy;if(pathCache.has(key))return pathCache.get(key);
 const D=new Int16Array(W*H).fill(-1),q=[gx+gy*W];D[q[0]]=0;
 for(let h=0;h<q.length;h++){const c=q[h],x=c%W,y=(c/W)|0;for(const[ox,oy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+ox,ny=y+oy;if(tile(nx,ny)==='#')continue;const n=nx+ny*W;if(D[n]<0){D[n]=D[c]+1;q.push(n)}}}
 pathCache.set(key,D);return D;
}
function steer(u,goal){
 if(los(u,goal)&&losWide(u,goal))return{x:goal.x-u.x,y:goal.y-u.y};
 const D=flow(clamp(Math.floor(goal.x),0,W-1),clamp(Math.floor(goal.y),0,H-1));
 const x=Math.floor(u.x),y=Math.floor(u.y);let best=null,bv=D[x+y*W]<0?9999:D[x+y*W];
 for(const[ox,oy]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const nx=x+ox,ny=y+oy;if(tile(nx,ny)==='#')continue;
  if(ox&&oy&&(tile(x+ox,y)==='#'||tile(x,y+oy)==='#'))continue;const v=D[nx+ny*W];if(v>=0&&v<bv){bv=v;best={x:nx+.5,y:ny+.5}}}
 if(!best)return{x:goal.x-u.x,y:goal.y-u.y};
 return{x:best.x-u.x,y:best.y-u.y};
}
function losWide(a,b){const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,nx=-dy/d*.4,ny=dx/d*.4;return los({x:a.x+nx,y:a.y+ny},{x:b.x+nx,y:b.y+ny})&&los({x:a.x-nx,y:a.y-ny},{x:b.x-nx,y:b.y-ny})}

// ---------- PARÂMETROS DA IA ----------
// Cada bot segue um "cérebro": um conjunto de números ajustáveis. tools/evolucao.js
// procura bons valores jogando milhares de partidas e grava o melhor em best-bot.json.
// [mínimo, máximo, padrão]. O padrão reproduz a IA original.
const BOT_GENES={
 aggro:      [4,14,9],     // distância em que ele parte pra cima de um inimigo
 gemRange:   [4,22,12],    // até que distância ele vai buscar gema solta
 gemGreed:   [0,6,0],      // pega gema a até essa distância mesmo com inimigo perto
 retreatHp:  [.1,.8,.4],   // fração de vida em que ele recua...
 retreatGems:[0,8,3],      // ...se estiver com pelo menos essa quantidade de gemas
 carrySafe:  [2,11,11],    // com tantas gemas na mão, foge de briga
 leadHold:   [0,6,1],      // com o time na contagem, volta pra casa se tiver tantas gemas
 aimLead:    [0,1.5,1],    // quanto ele antecipa o movimento do alvo
 dodge:      [0,1.5,0],    // força do desvio de tiros e pulos que vêm na direção dele
 strafe:     [0,1.5,.8],   // quanto ele anda de lado enquanto luta
 fireDelay:  [.05,.8,.42], // pausa média entre ataques
 superBias:  [.5,1.8,1],   // multiplica a distância em que ele solta o super
 distBolha:  [1,4,2.2],    // distância preferida de luta da Bolha
 distMala:   [2,7,5.25],   // ...do Sr. Mala
 distTrio:   [2,6,4.5],    // ...do Trio Faísca
 mineSide:   [0,5,1.5]     // quão atrás da mina ele espera, do lado do próprio time
};
const BOT_DEFAULT=Object.fromEntries(Object.entries(BOT_GENES).map(([k,v])=>[k,v[2]]));

// vetor de desvio: tiros inimigos em rota de colisão e pulos que vão cair em cima dele
function dodgeVec(u){
 let dx=0,dy=0;
 for(const p of G.proj){if(p.team===u.team)continue;
  const rx=u.x-p.x,ry=u.y-p.y,v2=p.vx*p.vx+p.vy*p.vy||1,t=(rx*p.vx+ry*p.vy)/v2;
  if(t<0||t>.7)continue;const cx=rx-p.vx*t,cy=ry-p.vy*t,cd=Math.hypot(cx,cy);
  if(cd<1.1){const v=Math.sqrt(v2),side=(cx*p.vy-cy*p.vx)>=0?1:-1;dx+=-p.vy/v*side;dy+=p.vx/v*side}}
 for(const o of G.units){if(o.team===u.team||o.kind!=='trio'||o.dead)continue;
  for(const f of o.frogs)if(f.s==='air'){const d=Math.hypot(u.x-f.tx,u.y-f.ty);if(d<1.6){dx+=(u.x-f.tx)/(d||1);dy+=(u.y-f.ty)/(d||1)}}
  if(o.zilla&&o.zilla.jump){const j=o.zilla.jump,d=Math.hypot(u.x-j.tx,u.y-j.ty);if(d<2.6){dx+=(u.x-j.tx)/(d||1);dy+=(u.y-j.ty)/(d||1)}}}
 for(const b of G.boom)if(b.k==='mala2'&&b.own.team!==u.team){const d=Math.hypot(u.x-b.x,u.y-b.y);if(d<1.6){dx+=(u.x-b.x)/(d||1);dy+=(u.y-b.y)/(d||1)}}
 return{x:dx,y:dy};
}

function bot(u,dt){
 if(u.dead||!KINDS[u.kind])return;
 const P=u.brain||BOT_DEFAULT;
 const ai=u.ai,k=KINDS[u.kind];ai.t-=dt;ai.st-=dt;if(ai.st<=0){ai.st=rnd(.6,1.4);ai.strafe=Math.random()<.5?-1:1}
 const foes=G.units.filter(t=>canHit(t,u.team)&&!hidden(t,u.team)&&KINDS[t.kind]);
 const objs=G.units.filter(t=>canHit(t,u.team)&&(t.kind==='base'||t.kind==='porter')&&!hidden(t,u.team));
 let tgt=null,td=1e9;for(const t of foes){const d=dist(t,u);if(d<td){td=d;tgt=t}}
 let otgt=null,od=1e9;for(const t of objs){const d=dist(t,u);if(d<od){od=d;otgt=t}}
 let gb=null,gd=1e9;for(const g of G.gems){const d=dist(g,u);if(d<gd){gd=d;gb=g}}
 const lead=G.cd&&G.cd.team===u.team;
 const myGems=u.gems,low=u.hp<u.maxhp*P.retreatHp;
 const want=u.kind==='bolha'?P.distBolha:u.kind==='mala'?P.distMala:P.distTrio;
 let goal,mx=0,my=0;
 const home=SPAWN[u.team];
 const goHome=(lead&&myGems>0&&myGems>=P.leadHold)||(low&&(myGems>=P.retreatGems||(tgt&&td<k.range+1)))||(myGems>=P.carrySafe&&tgt&&td<P.aggro);
 if(goHome){goal={x:home.x+(u.slot-1)*2,y:home.y+(u.team?3:-3)}}
 else if(gb&&gd<P.gemGreed){goal=gb}
 else if(tgt&&td<P.aggro){
  // lutar
  if(td>want+.5)goal={x:tgt.x,y:tgt.y};
  else{const dx=(u.x-tgt.x)/td,dy=(u.y-tgt.y)/td;const back=td<want-1?1:0;mx=dx*back+(-dy)*ai.strafe*P.strafe;my=dy*back+dx*ai.strafe*P.strafe}
 }else{
  if(gb&&gd<P.gemRange)goal=gb;else if(otgt&&od<6)goal=otgt;else goal={x:MINE.x+(u.slot-1)*1.6,y:MINE.y+(u.team?-P.mineSide:P.mineSide)};
 }
 if(goal){const s=steer(u,goal),m=Math.hypot(s.x,s.y);if(m>.15){mx=s.x/m;my=s.y/m}}
 if(P.dodge>0){const d=dodgeVec(u);mx+=d.x*P.dodge;my+=d.y*P.dodge}
 moveUnit(u,mx,my,dt);
 // atacar
 const shoot=tgt&&td<9?tgt:(otgt&&od<k.range?otgt:null);
 if(!shoot)return;
 const sd=dist(shoot,u),travel=(u.kind==='mala'?sd/11:u.kind==='trio'?.45:0)*P.aimLead;
 const px=shoot.x+(shoot.vx||0)*travel+rnd(-.4,.4),py=shoot.y+(shoot.vy||0)*travel+rnd(-.4,.4);
 // super
 if(u.sup>=1){const sb=P.superBias;
  if(u.kind==='bolha'&&sd<3.5*sb)superUse(u,px,py);
  else if(u.kind==='mala'&&sd<9*sb)superUse(u,(u.x+px)/2,(u.y+py)/2);
  else if(u.kind==='trio'&&sd<5*sb)superUse(u,px,py);
 }
 if(u.zilla){if(sd<5.5)attack(u,px,py);return}
 if(u.kind==='bolha'){
  u.ax=(px-u.x)/(sd||1);u.ay=(py-u.y)/(sd||1);
  if(!u.charge&&sd<5)startCharge(u);
  if(u.charge){const f=Math.min(1,u.charge.t/1.6),r=1.67+f*1.66;if(sd<r*1.6||u.charge.t>1.7)releaseCharge(u)}
 }else if(sd<k.range+.3&&ai.t<=0){
  if(u.kind==='trio'||los(u,shoot)||u.kind==='mala'){attack(u,px,py);ai.t=rnd(P.fireDelay*.6,P.fireDelay*1.4)}
 }
}
