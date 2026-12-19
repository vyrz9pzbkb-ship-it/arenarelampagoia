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

function bot(u,dt){
 if(u.dead||!KINDS[u.kind])return;
 const ai=u.ai,k=KINDS[u.kind];ai.t-=dt;ai.st-=dt;if(ai.st<=0){ai.st=rnd(.6,1.4);ai.strafe=Math.random()<.5?-1:1}
 const foes=G.units.filter(t=>canHit(t,u.team)&&!hidden(t,u.team)&&KINDS[t.kind]);
 const objs=G.units.filter(t=>canHit(t,u.team)&&(t.kind==='base'||t.kind==='porter')&&!hidden(t,u.team));
 let tgt=null,td=1e9;for(const t of foes){const d=dist(t,u);if(d<td){td=d;tgt=t}}
 let otgt=null,od=1e9;for(const t of objs){const d=dist(t,u);if(d<od){od=d;otgt=t}}
 const lead=G.cd&&G.cd.team===u.team;
 const myGems=u.gems,low=u.hp<u.maxhp*.4;
 const want=u.kind==='bolha'?2.2:k.range*.75;
 let goal,mx=0,my=0;
 const home=SPAWN[u.team];
 if((lead&&myGems>0)||(low&&(myGems>=3||(tgt&&td<k.range+1)))){goal={x:home.x+(u.slot-1)*2,y:home.y+(u.team?3:-3)}}
 else if(tgt&&td<9){
  // lutar
  if(td>want+.5)goal={x:tgt.x,y:tgt.y};
  else{const dx=(u.x-tgt.x)/td,dy=(u.y-tgt.y)/td;const back=td<want-1?1:0;mx=dx*back+(-dy)*ai.strafe*.8;my=dy*back+dx*ai.strafe*.8}
 }else{
  let gb=null,gd=1e9;for(const g of G.gems){const d=dist(g,u);if(d<gd){gd=d;gb=g}}
  if(gb&&gd<12)goal=gb;else if(otgt&&od<6)goal=otgt;else goal={x:MINE.x+(u.slot-1)*1.6,y:MINE.y+(u.team?-1.5:1.5)};
 }
 if(goal){const s=steer(u,goal),m=Math.hypot(s.x,s.y);if(m>.15){mx=s.x/m;my=s.y/m}}
 moveUnit(u,mx,my,dt);
 // atacar
 const shoot=tgt&&td<9?tgt:(otgt&&od<k.range?otgt:null);
 if(!shoot)return;
 const sd=dist(shoot,u),travel=u.kind==='mala'?sd/11:u.kind==='trio'?.45:0;
 const px=shoot.x+(shoot.vx||0)*travel+rnd(-.4,.4),py=shoot.y+(shoot.vy||0)*travel+rnd(-.4,.4);
 // super
 if(u.sup>=1){
  if(u.kind==='bolha'&&sd<3.5)superUse(u,px,py);
  else if(u.kind==='mala'&&sd<9)superUse(u,(u.x+px)/2,(u.y+py)/2);
  else if(u.kind==='trio'&&sd<5)superUse(u,px,py);
 }
 if(u.zilla){if(sd<5.5)attack(u,px,py);return}
 if(u.kind==='bolha'){
  u.ax=(px-u.x)/(sd||1);u.ay=(py-u.y)/(sd||1);
  if(!u.charge&&sd<5)startCharge(u);
  if(u.charge){const f=Math.min(1,u.charge.t/1.6),r=1.67+f*1.66;if(sd<r*1.6||u.charge.t>1.7)releaseCharge(u)}
 }else if(sd<k.range+.3&&ai.t<=0){
  if(u.kind==='trio'||los(u,shoot)||u.kind==='mala'){attack(u,px,py);ai.t=rnd(.25,.6)}
 }
}
