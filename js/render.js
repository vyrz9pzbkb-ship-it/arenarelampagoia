// ---------- DESENHO ----------
const cv=document.getElementById('cv'),cx=cv.getContext('2d');
let DPR=1;
function resize(){DPR=Math.min(2,devicePixelRatio||1);cv.width=innerWidth*DPR;cv.height=innerHeight*DPR}
addEventListener('resize',resize);resize();

function drawBody(c,kind,x,y,s,teamCol,ax,ay,big){
 c.save();c.translate(x,y);
 c.fillStyle='#0003';c.beginPath();c.ellipse(0,s*.42,s*.45,s*.16,0,0,7);c.fill();
 c.strokeStyle=teamCol;c.lineWidth=s*.08;c.beginPath();c.arc(0,s*.05,s*.5,0,7);c.stroke();
 const k=KINDS[kind];
 if(kind==='bolha'){ // baiacu tanque
  c.fillStyle='#4fc3f7';c.beginPath();c.arc(0,0,s*.4,0,7);c.fill();
  c.fillStyle='#e1f5fe';for(let i=0;i<8;i++){const a=i*Math.PI/4;c.beginPath();c.moveTo(Math.cos(a)*s*.38,Math.sin(a)*s*.38);c.lineTo(Math.cos(a+.2)*s*.5,Math.sin(a+.2)*s*.5);c.lineTo(Math.cos(a+.4)*s*.38,Math.sin(a+.4)*s*.38);c.fill()}
  c.fillStyle='#ffca28';c.fillRect(-s*.32,-s*.42,s*.64,s*.12);
 }else if(kind==='mala'){ // guaxinim mensageiro
  c.fillStyle='#8d6e63';c.beginPath();c.arc(0,0,s*.38,0,7);c.fill();
  c.fillStyle='#3e2723';c.beginPath();c.ellipse(0,-s*.02,s*.3,s*.11,0,0,7);c.fill();
  c.fillStyle='#d32f2f';c.fillRect(-s*.18,-s*.5,s*.36,s*.16);c.fillStyle='#ffd54f';c.fillRect(-s*.18,-s*.38,s*.36,s*.04);
  c.fillStyle='#6d4c41';c.fillRect(ax*s*.38-s*.14,ay*s*.38-s*.1,s*.28,s*.2);
 }else if(kind==='trio'){ // três salamandras elétricas
  const n=big?1:3;for(let i=0;i<n;i++){const a=i*2.09-1.57,rr=big?0:s*.18;
   c.fillStyle=['#9ccc65','#26c6da','#ffee58'][i];c.beginPath();c.arc(Math.cos(a)*rr,Math.sin(a)*rr,big?s*.45:s*.2,0,7);c.fill();
   c.fillStyle='#000';c.beginPath();c.arc(Math.cos(a)*rr-s*.05,Math.sin(a)*rr-s*.04,s*.03,0,7);c.arc(Math.cos(a)*rr+s*.05,Math.sin(a)*rr-s*.04,s*.03,0,7);c.fill()}
 }
 if(kind!=='trio'||big){c.fillStyle='#fff';c.beginPath();c.arc(-s*.12,-s*.1,s*.08,0,7);c.arc(s*.12,-s*.1,s*.08,0,7);c.fill();
  c.fillStyle='#000';c.beginPath();c.arc(-s*.12+ax*s*.03,-s*.1+ay*s*.03,s*.04,0,7);c.arc(s*.12+ax*s*.03,-s*.1+ay*s*.03,s*.04,0,7);c.fill()}
 c.restore();
}
function render(){
 const c=cx,cw=cv.width,ch=cv.height;
 c.fillStyle='#2b1d47';c.fillRect(0,0,cw,ch);
 // câmera
 let s,cam;
 if(G.me){s=Math.min(cw/13,ch/19);const me=G.me;G.cam.x+=(me.x-G.cam.x)*.15;G.cam.y+=(me.y-G.cam.y)*.15;const hw=cw/s/2,hh=ch/s/2;cam={x:hw*2>=W?W/2:clamp(G.cam.x,hw,W-hw),y:hh*2>=H?H/2:clamp(G.cam.y,hh,H-hh)}}
 else{s=Math.min(cw/W,ch/H)*.96;cam={x:W/2,y:H/2}}
 const flip=G.me&&G.me.team===1;
 const ox=cw/2-cam.x*s,oy=ch/2-cam.y*s;G.view={s,ox,oy};
 c.save();c.translate(ox,oy);
 // chão
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){c.fillStyle=(x+y)%2?'#e8c98a':'#e2c07d';c.fillRect(x*s,y*s,s+1,s+1)}
 c.fillStyle='#ffffff22';c.fillRect(0,0,W*s,3*s);c.fillRect(0,(H-3)*s,W*s,3*s);
 // mina
 c.fillStyle='#4a2f6e';c.beginPath();c.arc(MINE.x*s,MINE.y*s,s*.55,0,7);c.fill();c.strokeStyle='#c86bff';c.lineWidth=s*.08;c.stroke();
 // paredes
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(ROWS[y][x]==='#'){c.fillStyle='#8a4b2a';c.fillRect(x*s,y*s,s,s);c.fillStyle='#c46a3a';c.fillRect(x*s,y*s-s*.18,s,s*.85);c.strokeStyle='#5d2f17';c.lineWidth=1;c.strokeRect(x*s+.5,y*s-s*.18+.5,s-1,s*.85)}
 // mato
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(ROWS[y][x]==='b'){c.fillStyle='#3f9b3a';c.fillRect(x*s,y*s,s+1,s+1);c.fillStyle='#5cc04f';for(let i=0;i<3;i++){c.beginPath();c.arc((x+.25+i*.25)*s,(y+.35+(i%2)*.3)*s,s*.22,0,7);c.fill()}}
 // gemas
 for(const g of G.gems){c.fillStyle='#c86bff';c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();const gx=g.x*s,gy=g.y*s,r=s*.22;c.moveTo(gx,gy-r);c.lineTo(gx+r*.8,gy);c.lineTo(gx,gy+r);c.lineTo(gx-r*.8,gy);c.closePath();c.fill();c.stroke()}
 // linhas/zona do trio
 for(const u of G.units)if(u.kind==='trio'&&!u.dead)for(const f of u.frogs){if(f.s==='home')continue;let fx,fy,h=0;
  if(f.s==='air'){const t=Math.min(1,f.t/f.d);fx=f.fx+(f.tx-f.fx)*t;fy=f.fy+(f.ty-f.fy)*t;h=Math.sin(t*Math.PI)*.8}else{fx=f.x;fy=f.y}
  if(f.s==='land'){c.strokeStyle=u.team?'#ff8a80aa':'#82b1ffaa';c.setLineDash([4,6]);c.lineWidth=2;c.beginPath();c.moveTo(u.x*s,u.y*s);c.lineTo(fx*s,fy*s);c.stroke();c.setLineDash([])}
  c.fillStyle=f===u.frogs[0]?'#26c6da':'#ffee58';c.beginPath();c.arc(fx*s,(fy-h)*s,s*.17,0,7);c.fill();c.strokeStyle=TEAMC[u.team];c.lineWidth=2;c.stroke()}
 // mira do jogador
 const me=G.me;
 if(me&&!me.dead){const k=KINDS[me.kind];c.fillStyle='#ffffff30';c.strokeStyle='#ffffff80';c.lineWidth=2;
  if(me.kind==='bolha'){const f=me.charge?Math.min(1,me.charge.t/1.6):0,r=1.67+f*1.66;c.beginPath();c.arc((me.x+me.ax*r*.8)*s,(me.y+me.ay*r*.8)*s,r*s,0,7);c.fill();c.stroke()}
  else{let L=me.zilla?5:k.range;if(!touchMode&&(me.kind==='trio'||me.zilla)){const w=toWorld(mouse.x,mouse.y);L=Math.min(L,Math.hypot(w.x-me.x,w.y-me.y))}
   c.beginPath();c.moveTo(me.x*s,me.y*s);c.lineTo((me.x+me.ax*L)*s,(me.y+me.ay*L)*s);c.lineWidth=s*.3;c.strokeStyle='#ffffff40';c.stroke();
   if(me.kind!=='mala'||me.zilla){c.beginPath();c.arc((me.x+me.ax*L)*s,(me.y+me.ay*L)*s,s*(me.zilla?1.6:.9),0,7);c.lineWidth=2;c.strokeStyle='#ffffff90';c.stroke()}}}
 // projéteis
 for(const p of G.proj){c.fillStyle=p.k==='mala'?'#6d4c41':'#ff7043';c.save();c.translate(p.x*s,p.y*s);c.rotate(Math.atan2(p.vy,p.vx));
  if(p.k==='mala'){c.fillRect(-s*.2,-s*.14,s*.4,s*.28);c.fillStyle='#ffd54f';c.fillRect(-s*.05,-s*.2,s*.1,s*.08)}else{c.beginPath();c.ellipse(0,0,s*.3,s*.13,0,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(s*.15,-s*.03,s*.04,0,7);c.fill()}
  c.restore()}
 for(const b of G.boom)if(b.k==='mala2'){const t=b.t/b.d;const x=b.fx+(b.x-b.fx)*t,y=b.fy+(b.y-b.fy)*t-Math.sin(t*Math.PI)*1.2;c.fillStyle='#6d4c41';c.fillRect(x*s-s*.2,y*s-s*.14,s*.4,s*.28);
  c.strokeStyle='#ff7043aa';c.lineWidth=2;c.beginPath();c.arc(b.x*s,b.y*s,s,0,7);c.stroke()}
 // unidades (ordenadas por y)
 const vis=G.units.filter(u=>!u.dead).sort((a,b)=>a.y-b.y);
 const viewTeam=me?me.team:null;
 for(const u of vis){
  let alpha=1;if(viewTeam!==null){if(hidden(u,viewTeam))continue}
  if(bush(u.x,u.y)&&(viewTeam===null||u.team===viewTeam))alpha=.55;
  c.globalAlpha=alpha;
  if(u.kind==='base'){c.fillStyle='#5d4037';c.fillRect((u.x-.45)*s,(u.y-.45)*s,.9*s,.9*s);c.fillStyle=TEAMC[u.team];c.fillRect((u.x-.45)*s,(u.y-.55)*s,.9*s,.2*s);c.fillStyle='#ffd54f';c.fillRect((u.x-.12)*s,(u.y-.1)*s,.24*s,.3*s)}
  else if(u.kind==='porter'){c.fillStyle='#eceff1';c.beginPath();c.arc(u.x*s,u.y*s,u.r*s,0,7);c.fill();c.strokeStyle=TEAMC[u.team];c.lineWidth=3;c.stroke();c.fillStyle='#37474f';c.fillRect((u.x-.15)*s,(u.y-.08)*s,.3*s,.1*s)}
  else{
   if(u.zilla&&u.zilla.jump){const j=u.zilla.jump,t=Math.min(1,j.t/j.d);c.save();c.translate(0,-Math.sin(t*Math.PI)*s*.9);drawBody(c,u.kind,u.x*s,u.y*s,s*u.r/.45,TEAMC[u.team],u.ax,u.ay,true);c.restore();
    c.strokeStyle='#ffffff90';c.lineWidth=2;c.beginPath();c.arc(j.tx*s,j.ty*s,(j.n===3?2:1.6)*s,0,7);c.stroke()}
   else drawBody(c,u.kind,u.x*s,u.y*s,s*u.r/.45,TEAMC[u.team],u.ax,u.ay,!!u.zilla);
   if(u.charge){const f=Math.min(1,u.charge.t/1.6),r=1.67+f*1.66;c.fillStyle='#b3e5fc55';c.strokeStyle='#e1f5fe';c.lineWidth=2;c.beginPath();c.arc((u.x+u.ax*r*.8)*s,(u.y+u.ay*r*.8)*s,r*s*.55,0,7);c.fill();c.stroke()}
  }
  // vida
  const bw=s*.9,bx=u.x*s-bw/2,by=u.y*s-s*(u.r+.45);
  c.fillStyle='#000a';c.fillRect(bx-1,by-1,bw+2,s*.13+2);c.fillStyle=u.team===(viewTeam??0)?'#4caf50':'#e53935';if(u===me)c.fillStyle='#66ff7a';c.fillRect(bx,by,bw*Math.max(0,u.hp/u.maxhp),s*.13);
  if(KINDS[u.kind]){c.font=`800 ${Math.max(11,s*.26)}px "Baloo 2",sans-serif`;c.textAlign='center';c.fillStyle=TEAMC[u.team];c.strokeStyle='#000';c.lineWidth=3;
   const label=u===me?'Você':KINDS[u.kind].name;c.strokeText(label,u.x*s,by-3);c.fillStyle='#fff';c.fillText(label,u.x*s,by-3);
   if(u.gems){c.fillStyle='#e1bee7';c.strokeText('💎'+u.gems,u.x*s,u.y*s+s*(u.r+.55));c.fillText('💎'+u.gems,u.x*s,u.y*s+s*(u.r+.55))}}
  c.globalAlpha=1;
 }
 // efeitos
 for(const f of G.fx){const t=f.t/f.d;
  if(f.k==='ring'){c.globalAlpha=1-t;c.strokeStyle=f.c;c.lineWidth=s*.12;c.beginPath();c.arc(f.x*s,f.y*s,f.r*s*(.6+.4*t),0,7);c.stroke();c.fillStyle=f.c+'44';c.fill()}
  if(f.k==='tri'){c.globalAlpha=1-t;c.strokeStyle='#fff59d';c.lineWidth=s*.14;c.beginPath();f.p.forEach((p,i)=>{const jx=(i?rnd(-.1,.1):0);i?c.lineTo((p.x+jx)*s,p.y*s):c.moveTo(p.x*s,p.y*s)});c.closePath();c.stroke();c.fillStyle='#fff59d33';c.fill()}
  if(f.k==='num'){c.globalAlpha=1-t;c.font=`800 ${Math.max(12,s*.3)}px "Baloo 2",sans-serif`;c.textAlign='center';c.fillStyle=f.c;c.strokeStyle='#000';c.lineWidth=3;c.strokeText(f.v,f.x*s,(f.y-t*.6)*s);c.fillText(f.v,f.x*s,(f.y-t*.6)*s)}
  c.globalAlpha=1}
 c.restore();
 // controles de toque
 if(touchMode&&me){c.save();c.scale(DPR,DPR);
  for(const k of['L','R']){const t=sticks[k];if(!t)continue;c.fillStyle='#ffffff22';c.beginPath();c.arc(t.ox,t.oy,60,0,7);c.fill();c.fillStyle='#ffffff88';c.beginPath();c.arc(t.ox+t.dx*60,t.oy+t.dy*60,26,0,7);c.fill()}
  supBtn.x=innerWidth-70;supBtn.y=innerHeight-170;
  c.fillStyle=me.sup>=1?'#ffd23f':'#ffffff33';c.beginPath();c.arc(supBtn.x,supBtn.y,supBtn.r,0,7);c.fill();
  c.fillStyle='#3a1d00';c.font='800 15px "Baloo 2",sans-serif';c.textAlign='center';c.fillText(me.sup>=1?'SUPER':Math.floor(me.sup*100)+'%',supBtn.x,supBtn.y+5);c.restore()}
}
function hud(){
 const gc=G.gc||[0,0];document.getElementById('sb').textContent=gc[0];document.getElementById('sr').textContent=gc[1];
 document.getElementById('cd').textContent=G.cd?`${G.cd.team?'🔴':'🔵'} ${Math.ceil(G.cd.t)}`:'';
 const me=G.me;
 if(me){const k=KINDS[me.kind];
  document.getElementById('me').innerHTML=`<div class="n">${k.name}${me.dead?' · volta em '+Math.ceil(me.resp)+' s':''}</div>
  <div class="bar"><i style="width:${Math.max(0,me.hp/me.maxhp*100)}%;background:#66ff7a"></i></div>
  <div class="bar"><i style="width:${(me.ammo+(me.ammo<k.ammo&&!me.charge?me.rl/k.reload:0))/k.ammo*100}%;background:#ff9800"></i></div>
  <div class="bar"><i style="width:${me.sup*100}%;background:${me.sup>=1?'#ffd23f':'#ffd23f88'}"></i></div>`}
 document.getElementById('feed').innerHTML=G.feed.filter(f=>G.t-f.t<5).map(f=>`<div>${f.s}</div>`).join('');
}
