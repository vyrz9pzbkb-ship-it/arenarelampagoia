// ---------- ESTADO / LÓGICA ----------
// Este arquivo não toca no DOM: roda no navegador e também no Node (tools/treino.js).
// A interface se pendura por dois ganchos opcionais, definidos em input.js:
//   uiStart(pick)  — chamado depois que uma partida nova é criada
//   uiEnd(team)    — chamado quando um time vence
let G=null;

const rnd=(a,b)=>a+Math.random()*(b-a);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function los(a,b){const d=dist(a,b),n=Math.ceil(d*4);for(let i=1;i<n;i++){const t=i/n;if(wall(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t))return false}return true}

function newUnit(team,kind,isBot,slot){
 const k=KINDS[kind]||{};
 const u={id:G.nid++,team,kind,isBot,slot,x:0,y:0,vx:0,vy:0,r:.45,maxhp:k.hp,hp:k.hp,ammo:k.ammo,rl:0,sup:0,gems:0,dead:false,resp:0,
  ax:0,ay:-1,lastAct:-9,lastHurt:-9,regenT:0,ai:{t:0,path:[],goal:null,strafe:1,st:0},frogs:[{s:'home'},{s:'home'}],fi:0,zilla:null,charge:null,kills:0};
 if(kind) place(u);
 G.units.push(u);return u;
}
function place(u){const s=SPAWN[u.team];u.x=s.x+(u.slot-1)*2;u.y=s.y;u.hp=u.maxhp;u.dead=false;u.ammo=KINDS[u.kind].ammo;u.charge=null;u.zilla=null;u.frogs=[{s:'home'},{s:'home'}];u.ay=u.team?1:-1;u.ax=0}

// Cérebro dos bots de cada time (parâmetros de bot.js). null = BOT_DEFAULT.
// O jogo põe o melhor bot treinado (best-bot.json) no time inimigo; o treino troca os dois.
let BRAINS=[null,null];
function start(pick,brains){
 if(brains)BRAINS=brains;
 G={t:0,nid:1,units:[],proj:[],fx:[],boom:[],gems:[],mineT:5,cd:null,over:false,pick,feed:[],cam:{x:10.5,y:15.5}};
 const kinds=Object.keys(KINDS);
 for(let team=0;team<2;team++)for(let s=0;s<3;s++){
  const mine=team===0&&s===1&&pick;
  const kind=mine?pick:kinds[(s+team)%3];
  const u=newUnit(team,kind,!mine,s);
  u.brain=BRAINS[team]?Object.assign({},BOT_DEFAULT,BRAINS[team]):null;
  if(mine)G.me=u;
 }
 if(typeof uiStart==='function')uiStart(pick);
}
function log(s){G.feed.unshift({s,t:G.t});G.feed.length=Math.min(G.feed.length,5)}

// ---------- DANO ----------
function canHit(t,team){return t&&!t.dead&&t.team!==team}
function hurt(t,amt,src,charge){
 if(!canHit(t,src.team))return;
 t.hp-=amt;t.lastHurt=G.t;
 G.fx.push({k:'num',x:t.x,y:t.y-.6,v:Math.round(amt),t:0,d:.8,c:src.team===0?'#bfe0ff':'#ffd0cc'});
 if(charge&&src.kind&&KINDS[src.kind])src.sup=Math.min(1,src.sup+KINDS[src.kind].perHit);
 if(t.hp<=0)kill(t,src);
}
function kill(t,src){
 t.dead=true;
 if(t.kind==='base'||t.kind==='porter'){G.units.splice(G.units.indexOf(t),1);return}
 const owner=src.owner||src;
 if(owner&&owner.kind&&KINDS[owner.kind]){owner.kills++;log(`${KINDS[owner.kind].name} ${owner.team?'🔴':'🔵'} derrubou ${KINDS[t.kind].name} ${t.team?'🔴':'🔵'}`)}
 for(let i=0;i<t.gems;i++){const a=rnd(0,7),s=rnd(1,3);G.gems.push({x:t.x,y:t.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,age:0})}
 G.fx.push({k:'die',x:t.x,y:t.y,t:0,d:.6,c:TEAMC[t.team]});
 t.gems=0;t.resp=5;t.charge=null;t.zilla=null;
}
function area(x,y,r,dmg,src,charge){let hit=0;for(const t of G.units)if(canHit(t,src.team)&&Math.hypot(t.x-x,t.y-y)<r+t.r){hurt(t,dmg,src,false);hit++}
 if(charge&&hit)src.sup=Math.min(1,src.sup+KINDS[src.kind].perHit*hit);return hit}

// ---------- ATAQUES ----------
function aimPoint(u,tx,ty,max){let dx=tx-u.x,dy=ty-u.y,d=Math.hypot(dx,dy)||1;if(d>max){dx*=max/d;dy*=max/d}return{x:clamp(u.x+dx,.3,W-.3),y:clamp(u.y+dy,.3,H-.3)}}
function attack(u,tx,ty){ // tx,ty = ponto mirado no mundo
 if(u.dead)return;
 const k=u.kind;u.lastAct=G.t;
 let dx=tx-u.x,dy=ty-u.y,d=Math.hypot(dx,dy)||1;u.ax=dx/d;u.ay=dy/d;
 if(u.zilla){ if(u.zilla.cd>0)return; zillaJump(u,tx,ty); return; }
 if(u.ammo<1)return;
 if(k==='mala'){u.ammo--;G.proj.push({k:'mala',x:u.x,y:u.y,vx:u.ax*11,vy:u.ay*11,own:u,team:u.team,go:0,max:7,r:.3})}
 else if(k==='trio'){
  const p=aimPoint(u,tx,ty,6),f=u.frogs[u.fi%2];
  if(f.s!=='home'){const o=u.frogs[(u.fi+1)%2];if(o.s==='home'){u.fi++}else return}
  const fr=u.frogs[u.fi%2];u.fi++;u.ammo--;
  Object.assign(fr,{s:'air',fx:u.x,fy:u.y,tx:p.x,ty:p.y,t:0,d:.45});
 }
}
function startCharge(u){if(u.dead||u.zilla||u.charge||u.ammo<1)return;u.charge={t:0};u.lastAct=G.t}
function releaseCharge(u){
 if(!u.charge)return;const f=Math.min(1,u.charge.t/1.6);u.charge=null;u.ammo=0;u.rl=0;u.lastAct=G.t;
 const r=1.67+f*1.66,cxp=u.x+u.ax*r*.8,cyp=u.y+u.ay*r*.8;
 area(cxp,cyp,r,525+f*1575,u,true);
 G.fx.push({k:'ring',x:cxp,y:cyp,r,t:0,d:.35,c:'#bdf3ff'});
}
function superUse(u,tx,ty){
 if(u.dead||u.sup<1)return;
 let dx=tx-u.x,dy=ty-u.y,d=Math.hypot(dx,dy)||1;u.ax=dx/d;u.ay=dy/d;
 u.sup=0;u.lastAct=G.t;
 if(u.kind==='bolha'){
  u.charge=null;
  u.hp=Math.min(u.maxhp,u.hp+(u.maxhp-u.hp)*.5);
  const a0=Math.atan2(u.ay,u.ax);
  for(let i=0;i<6;i++){const a=a0+i*Math.PI/3;G.proj.push({k:'torp',x:u.x,y:u.y,vx:Math.cos(a)*7,vy:Math.sin(a)*7,own:u,team:u.team,go:0,max:5.5,r:.35})}
  log(`${KINDS.bolha.name} ${u.team?'🔴':'🔵'} soltou os torpedos`);
 }else if(u.kind==='mala'){
  let p=aimPoint(u,tx,ty,5);if(wall(p.x,p.y))p={x:u.x,y:u.y};
  for(const b of G.units.filter(b=>b.kind==='base'&&b.owner===u))kill(b,u);
  const b=newUnit(u.team,null,true,0);Object.assign(b,{kind:'base',owner:u,x:p.x,y:p.y,r:.5,maxhp:2500,hp:2500,spawnT:1,porter:null});
 }else if(u.kind==='trio'){
  u.zilla={t:7,left:3,cd:0};u.r=.7;u.frogs.forEach(f=>f.s='home');
  log(`${KINDS.trio.name} ${u.team?'🔴':'🔵'} virou gigante`);
 }
}
function zillaJump(u,tx,ty){
 const z=u.zilla,p=aimPoint(u,tx,ty,5);z.cd=.65;
 z.jump={fx:u.x,fy:u.y,tx:p.x,ty:p.y,t:0,d:.5,n:4-z.left};z.left--;
}

// ---------- ATUALIZAÇÃO ----------
function moveUnit(u,mx,my,dt){
 const k=KINDS[u.kind];let s=(k?k.spd:2.6)*(u.zilla?1.1:1);
 const m=Math.hypot(mx,my);if(m>1){mx/=m;my/=m}
 const x0=u.x,y0=u.y;
 collideMove(u,mx*s*dt,my*s*dt);
 // velocidade real (usada pela mira com antecipação dos bots e pela animação de andar)
 if(dt>0){u.vx=(u.x-x0)/dt;u.vy=(u.y-y0)/dt}
}
function collideMove(u,dx,dy){
 u.x=clamp(u.x+dx,u.r,W-u.r);push(u);u.y=clamp(u.y+dy,u.r,H-u.r);push(u);
}
function push(u){
 const x0=Math.floor(u.x-u.r),x1=Math.floor(u.x+u.r),y0=Math.floor(u.y-u.r),y1=Math.floor(u.y+u.r);
 for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){if(tile(tx,ty)!=='#')continue;
  const nx=clamp(u.x,tx,tx+1),ny=clamp(u.y,ty,ty+1);let ddx=u.x-nx,ddy=u.y-ny,d=Math.hypot(ddx,ddy);
  if(d<u.r){if(d<1e-6){ddx=u.x-(tx+.5);ddy=u.y-(ty+.5);d=Math.hypot(ddx,ddy)||1;u.x+=ddx/d*.05;u.y+=ddy/d*.05;continue}u.x+=ddx/d*(u.r-d);u.y+=ddy/d*(u.r-d)}}
}
function hidden(u,fromTeam){
 if(u.team===fromTeam||u.dead)return false;
 if(!bush(u.x,u.y)||G.t-u.lastAct<1||G.t-u.lastHurt<.6)return false;
 for(const o of G.units)if(o.team===fromTeam&&!o.dead&&o.kind!=='base'&&dist(o,u)<2.2)return false;
 return true;
}

function step(dt){
 G.t+=dt;
 // mina de gemas
 if((G.mineT-=dt)<=0){G.mineT=7;const a=rnd(0,7);G.gems.push({x:MINE.x,y:MINE.y,vx:Math.cos(a)*1.6,vy:Math.sin(a)*1.6,age:0})}
 for(const g of G.gems){g.age+=dt;g.x+=g.vx*dt;g.y+=g.vy*dt;g.vx*=.9;g.vy*=.9;if(wall(g.x,g.y)){g.x-=g.vx*dt*2;g.y-=g.vy*dt*2;g.vx=g.vy=0}g.x=clamp(g.x,.3,W-.3);g.y=clamp(g.y,.3,H-.3)}
 for(const u of G.units){
  if(!KINDS[u.kind])continue;
  if(u.dead){if((u.resp-=dt)<=0)place(u);continue}
  // recarga
  const k=KINDS[u.kind];
  if(!u.charge&&u.ammo<k.ammo){u.rl+=dt;if(u.rl>=k.reload){u.rl=0;u.ammo++}}
  if(u.charge){u.charge.t+=dt;if(u.charge.t>=3)releaseCharge(u)}
  // cura
  if(!u.charge&&G.t-u.lastAct>3&&G.t-u.lastHurt>3){u.regenT+=dt;if(u.regenT>=1){u.regenT=0;u.hp=Math.min(u.maxhp,u.hp+u.maxhp*.13)}}else u.regenT=0;
  // pegar gema
  for(let i=G.gems.length-1;i>=0;i--){const g=G.gems[i];if(g.age>.4&&dist(g,u)<.7){G.gems.splice(i,1);u.gems++;G.fx.push({k:'gem',x:g.x,y:g.y,t:0,d:.5})}}
  // bichinhos do trio
  if(u.kind==='trio')stepFrogs(u,dt);
  if(u.zilla)stepZilla(u,dt);
 }
 // bases e carregadores
 for(const b of G.units.slice()){
  if(b.kind==='base'&&!b.dead){if(b.owner.dead){kill(b,b.owner);continue}
   if(!b.porter||b.porter.dead){b.spawnT-=dt;if(b.spawnT<=0){b.spawnT=3.5;const p=newUnit(b.team,null,true,0);Object.assign(p,{kind:'porter',owner:b.owner,x:b.x,y:b.y+.6,r:.3,maxhp:1400,hp:1400,hitT:0,base:b});b.porter=p}}}
  if(b.kind==='porter'&&!b.dead)stepPorter(b,dt);
 }
 // projéteis
 for(let i=G.proj.length-1;i>=0;i--){const p=G.proj[i];const sx=p.vx*dt,sy=p.vy*dt;p.x+=sx;p.y+=sy;p.go+=Math.hypot(sx,sy);
  let hitU=null;for(const t of G.units)if(canHit(t,p.team)&&Math.hypot(t.x-p.x,t.y-p.y)<t.r+p.r){hitU=t;break}
  const hw=wall(p.x,p.y)||p.x<0||p.y<0||p.x>W||p.y>H;
  if(hitU||hw||p.go>=p.max){
   G.proj.splice(i,1);
   if(p.k==='torp'){if(hitU)hurt(hitU,1320,p.own,false);G.fx.push({k:'ring',x:p.x,y:p.y,r:.5,t:0,d:.25,c:'#ffb74d'})}
   if(p.k==='mala'){
    if(hitU)hurt(hitU,760,p.own,true);
    if(hitU||hw){const d=Math.hypot(p.vx,p.vy);const bx=clamp(p.x+p.vx/d*3.33,.3,W-.3),by=clamp(p.y+p.vy/d*3.33,.3,H-.3);
     G.boom.push({k:'mala2',fx:p.x,fy:p.y,x:bx,y:by,t:0,d:.4,own:p.own})}
    else G.fx.push({k:'ring',x:p.x,y:p.y,r:.4,t:0,d:.2,c:'#d7ccc8'});
   }
  }}
 // explosões atrasadas
 for(let i=G.boom.length-1;i>=0;i--){const b=G.boom[i];b.t+=dt;if(b.t>=b.d){G.boom.splice(i,1);
  if(b.k==='mala2'){area(b.x,b.y,1,760,b.own,true);G.fx.push({k:'ring',x:b.x,y:b.y,r:1,t:0,d:.3,c:'#ffcc80'})}
  if(b.k==='tri')triZap(b);
 }}
 // separação
 const live=G.units.filter(u=>!u.dead&&u.kind!=='base');
 for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){const a=live[i],b=live[j];let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),m=a.r+b.r;if(d>0&&d<m){const o=(m-d)/2;dx/=d;dy/=d;a.x-=dx*o;a.y-=dy*o;b.x+=dx*o;b.y+=dy*o;push(a);push(b)}}
 for(const f of G.fx)f.t+=dt;G.fx=G.fx.filter(f=>f.t<f.d);
 // contagem
 const gc=[0,1].map(t=>G.units.reduce((s,u)=>s+(u.team===t?u.gems:0),0));G.gc=gc;
 const lead=gc[0]>=10&&gc[0]>gc[1]?0:gc[1]>=10&&gc[1]>gc[0]?1:null;
 if(lead===null)G.cd=null;else if(!G.cd||G.cd.team!==lead)G.cd={team:lead,t:15};else if((G.cd.t-=dt)<=0)finish(lead);
}
function stepFrogs(u,dt){
 for(const f of u.frogs){
  if(f.s==='air'){f.t+=dt;if(f.t>=f.d){f.s='land';f.x=f.tx;f.y=f.ty;f.stay=2.5;
    area(f.x,f.y,.9,480,u,true);G.fx.push({k:'ring',x:f.x,y:f.y,r:.9,t:0,d:.25,c:'#dcedc8'});
    const o=u.frogs.find(g=>g!==f);if(o.s==='land')G.boom.push({k:'tri',own:u,a:o,b:f,t:0,d:.15})}}
  else if(f.s==='land'){f.stay-=dt;if(f.stay<=0)f.s='home'}
 }
}
function segD(px,py,ax,ay,bx,by){const vx=bx-ax,vy=by-ay,l=vx*vx+vy*vy||1;const t=clamp(((px-ax)*vx+(py-ay)*vy)/l,0,1);return Math.hypot(px-ax-vx*t,py-ay-vy*t)}
function inTri(p,a,b,c){const s=(a.x-c.x)*(p.y-c.y)-(a.y-c.y)*(p.x-c.x),t=(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);if((s<0)!==(t<0)&&s&&t)return false;const d=(c.x-b.x)*(p.y-b.y)-(c.y-b.y)*(p.x-b.x);return d===0||(d<0)===(s+t<=0)}
function triZap(z){
 const u=z.own;if(u.dead||z.a.s!=='land'||z.b.s!=='land')return;
 const A={x:u.x,y:u.y},B={x:z.a.x,y:z.a.y},C={x:z.b.x,y:z.b.y};let hit=0;
 for(const t of G.units){if(!canHit(t,u.team))continue;
  const e=Math.min(segD(t.x,t.y,A.x,A.y,B.x,B.y),segD(t.x,t.y,B.x,B.y,C.x,C.y),segD(t.x,t.y,C.x,C.y,A.x,A.y));
  if(e<t.r+.15){hurt(t,1500,u,false);hit++}else if(inTri(t,A,B,C)){hurt(t,1050,u,false);hit++}}
 if(hit)u.sup=Math.min(1,u.sup+KINDS.trio.perHit*hit);
 G.fx.push({k:'tri',p:[A,B,C],t:0,d:.4});
 z.a.s='home';z.b.s='home';
}
function stepZilla(u,dt){
 const z=u.zilla;z.t-=dt;z.cd-=dt;
 if(z.jump){const j=z.jump;j.t+=dt;const f=Math.min(1,j.t/j.d);u.x=j.fx+(j.tx-j.fx)*f;u.y=j.fy+(j.ty-j.fy)*f;
  if(f>=1){z.jump=null;push(u);const big=j.n===3,r=big?2:1.6;let dealt=0;
   for(const t of G.units)if(canHit(t,u.team)){const d=Math.hypot(t.x-u.x,t.y-u.y);if(d<r+t.r){const a=d<.7?(big?2000:1400):(big?1100:800);dealt+=Math.min(a,t.hp);hurt(t,a,u,false)}}
   u.hp=Math.min(u.maxhp,u.hp+dealt*.5);
   G.fx.push({k:'ring',x:u.x,y:u.y,r,t:0,d:.4,c:'#e6ee9c'});
   if(z.left<=0)endZilla(u)}}
 else if(z.t<=0)endZilla(u);
}
function endZilla(u){u.zilla=null;u.r=.45}
function stepPorter(p,dt){
 const b=p.base;let tgt=null,bd=7;
 for(const t of G.units)if(canHit(t,p.team)&&!hidden(t,p.team)&&t.kind!=='base'){const d=dist(t,p);if(d<bd){bd=d;tgt=t}}
 const goal=tgt||{x:b.x,y:b.y+.8};const d=dist(goal,p);
 if(d>.8){const dx=(goal.x-p.x)/d,dy=(goal.y-p.y)/d;collideMove(p,dx*2.6*dt,dy*2.6*dt)}
 p.hitT-=dt;if(tgt&&bd<1&&p.hitT<=0){p.hitT=.9;hurt(tgt,260,p.owner,false)}
}
function finish(team){if(G.over)return;G.over=true;
 // guardado pro modo de treino: placar no instante exato da vitória
 G.winner=team;G.final={gems:G.gc.slice(),t:G.t};
 if(typeof uiEnd==='function')uiEnd(team);
}

// ---------- MODO DE TESTE/TREINO: avança o jogo sem desenhar ----------
// "var" de propósito: vira window.arena no navegador e fica visível no contexto do Node.
var arena={start,sim(sec){for(let i=0;i<sec*30;i++){for(const u of G.units)if(u.isBot&&u!==G.me)bot(u,1/30);step(1/30)}return{gems:G.gc,over:G.over,t:G.t}},get G(){return G}};
