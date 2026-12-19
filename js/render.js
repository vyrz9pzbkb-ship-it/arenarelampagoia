// ---------- DESENHO ----------
// Tudo aqui é só visual: nada muda o estado do jogo (o treino headless nem carrega este arquivo).
const cv=document.getElementById('cv'),cx=cv.getContext('2d');
let DPR=1;
function resize(){DPR=Math.min(2,devicePixelRatio||1);cv.width=innerWidth*DPR;cv.height=innerHeight*DPR}
addEventListener('resize',resize);resize();

const P2=Math.PI*2,OUT='#24142f';
// número pseudoaleatório fixo por posição (a textura do mapa não muda de um quadro pro outro)
function hash(a,b,c){let h=(a*374761393+b*668265263+(c|0)*1442695041)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
function glowSprite(col){const g=document.createElement('canvas');g.width=g.height=64;const c=g.getContext('2d');const r=c.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,col);r.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=r;c.fillRect(0,0,64,64);return g}
const GLOW={gem:glowSprite('#d68cffcc'),gold:glowSprite('#fff3a0cc'),zap:glowSprite('#fff59dcc')};
function glow(c,img,x,y,r,a){c.globalAlpha=a;c.drawImage(img,x-r,y-r,r*2,r*2);c.globalAlpha=1}

// ---------- MAPA (desenhado uma vez numa tela fora da vista, refeito só quando o zoom muda) ----------
const PAD=1;let MAPC=null,MAPS=0;
function buildMap(s){
 const cn=document.createElement('canvas');cn.width=Math.ceil((W+PAD*2)*s);cn.height=Math.ceil((H+PAD*2)*s);
 const c=cn.getContext('2d');c.translate(PAD*s,PAD*s);c.lineJoin='round';c.lineCap='round';
 // borda da arena
 c.fillStyle='#5b3a24';c.strokeStyle=OUT;c.lineWidth=s*.08;
 c.beginPath();c.roundRect(-s*.32,-s*.32,(W+.64)*s,(H+.64)*s,s*.3);c.fill();c.stroke();
 // chão: quadriculado suave + manchas, pedrinhas e tufos
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){c.fillStyle=(x+y)%2?'#eccf92':'#e6c788';c.fillRect(x*s,y*s,s+.5,s+.5)}
 c.save();c.beginPath();c.rect(0,0,W*s,H*s);c.clip();
 for(let i=0;i<70;i++){const x=hash(i,1)*W,y=hash(i,2)*H;c.fillStyle=hash(i,3)<.5?'rgba(190,140,70,.05)':'rgba(255,250,220,.06)';c.beginPath();c.ellipse(x*s,y*s,(.6+hash(i,4)*1.4)*s,(.4+hash(i,5))*s,hash(i,6)*3,0,P2);c.fill()}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  for(let k=0;k<5;k++){const px=x+hash(x,y,k),py=y+hash(y,x,k+9);c.fillStyle=hash(x,y,k+20)<.5?'#c9a565':'#f7e2b0';c.beginPath();c.arc(px*s,py*s,s*(.025+hash(x,y,k+30)*.03),0,P2);c.fill()}
  const r=hash(x,y,77);
  if(r<.08){const px=(x+.2+hash(x,y,78)*.6)*s,py=(y+.2+hash(x,y,79)*.6)*s;c.fillStyle='#b8a48c';c.strokeStyle='#7d6a55';c.lineWidth=s*.03;c.beginPath();c.ellipse(px,py,s*.1,s*.07,0,0,P2);c.fill();c.stroke();c.fillStyle='#d8c8b0';c.beginPath();c.ellipse(px-s*.03,py-s*.02,s*.04,s*.025,0,0,P2);c.fill()}
  else if(r<.16){const px=(x+.2+hash(x,y,80)*.6)*s,py=(y+.3+hash(x,y,81)*.5)*s;c.strokeStyle='#9bb85a';c.lineWidth=s*.035;c.beginPath();for(const a of[-.5,0,.5]){c.moveTo(px,py);c.lineTo(px+Math.sin(a)*s*.16,py-Math.cos(a)*s*.16)}c.stroke()}
 }
 c.restore();
 // áreas de nascimento de cada time
 c.fillStyle='rgba(255,255,255,.12)';c.fillRect(0,(H-3)*s,W*s,3*s);c.fillRect(0,0,W*s,3*s);
 c.lineWidth=s*.06;c.setLineDash([s*.25,s*.2]);
 c.strokeStyle='rgba(255,74,61,.6)';c.beginPath();c.moveTo(0,3*s);c.lineTo(W*s,3*s);c.stroke();
 c.strokeStyle='rgba(47,123,255,.6)';c.beginPath();c.moveTo(0,(H-3)*s);c.lineTo(W*s,(H-3)*s);c.stroke();c.setLineDash([]);
 // sombra das paredes (um caminho só, pra não escurecer onde se sobrepõem)
 c.fillStyle='rgba(70,35,10,.28)';c.beginPath();
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(ROWS[y][x]==='#')c.rect((x+.12)*s,(y+.15)*s,s,s);c.fill();
 // mina de gemas
 const mx=MINE.x*s,my=MINE.y*s;
 c.fillStyle='#5a3a2a';c.strokeStyle=OUT;c.lineWidth=s*.06;c.beginPath();c.ellipse(mx,my,s*.85,s*.6,0,0,P2);c.fill();c.stroke();
 c.fillStyle='#2a1640';c.beginPath();c.ellipse(mx,my+s*.05,s*.62,s*.4,0,0,P2);c.fill();
 for(let i=0;i<5;i++){const a=-2.6+i*.55,px=mx+Math.cos(a)*s*.62,py=my+Math.sin(a)*s*.42;crystal(c,px,py,s*(.12+hash(i,5)*.06),'#b05cff','#e6b8ff',a+1.57)}
 // mato: contorno, depois folhas, depois brilho (tufos vizinhos se fundem)
 const leaves=[];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(ROWS[y][x]==='b')for(let k=0;k<5;k++)leaves.push({x:(x+.18+(k%3)*.32+(hash(x,y,k+40)-.5)*.12)*s,y:(y+.22+(k>2?.5:0)+(k%3===1?.15:0)+(hash(x,y,k+50)-.5)*.12)*s,r:s*(.3+hash(x,y,k+60)*.08)});
 c.fillStyle=OUT;for(const l of leaves){c.beginPath();c.arc(l.x,l.y,l.r+s*.05,0,P2);c.fill()}
 c.fillStyle='#2f8a3a';for(const l of leaves){c.beginPath();c.arc(l.x,l.y,l.r,0,P2);c.fill()}
 c.fillStyle='#46ad4a';for(const l of leaves){c.beginPath();c.arc(l.x-l.r*.12,l.y-l.r*.18,l.r*.78,0,P2);c.fill()}
 c.fillStyle='#7cd65f';for(const l of leaves){c.beginPath();c.ellipse(l.x-l.r*.3,l.y-l.r*.4,l.r*.28,l.r*.16,-.6,0,P2);c.fill()}
 c.strokeStyle='#2f8a3a';c.lineWidth=s*.03;for(const l of leaves){c.beginPath();c.moveTo(l.x+l.r*.1,l.y+l.r*.1);c.lineTo(l.x+l.r*.35,l.y-l.r*.1);c.stroke()}
 // paredes: caixotes com tampa, frente mais escura e tábuas
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(ROWS[y][x]==='#'){
  const X=x*s,Y=y*s,top=Y-s*.24,front=Y+s*.66;
  c.lineWidth=s*.05;c.strokeStyle=OUT;
  c.fillStyle='#93502c';c.beginPath();c.rect(X,front,s,Y+s-front);c.fill();c.stroke();
  c.strokeStyle='#6e3a1e';c.lineWidth=s*.03;c.beginPath();c.moveTo(X+s*.33,front+s*.04);c.lineTo(X+s*.33,Y+s-s*.03);c.moveTo(X+s*.66,front+s*.04);c.lineTo(X+s*.66,Y+s-s*.03);c.stroke();
  c.fillStyle='#d98d55';c.strokeStyle=OUT;c.lineWidth=s*.05;c.beginPath();c.rect(X,top,s,front-top);c.fill();c.stroke();
  c.fillStyle='#e9a46c';c.fillRect(X+s*.1,top+s*.1,s*.8,front-top-s*.2);
  c.strokeStyle='#b8693a';c.lineWidth=s*.03;c.beginPath();
  for(const f of[.36,.63]){const yy=top+(front-top)*f;c.moveTo(X+s*.1,yy);c.lineTo(X+s*.9,yy)}c.stroke();
  c.strokeStyle='#fbc896';c.lineWidth=s*.035;c.beginPath();c.moveTo(X+s*.06,top+s*.05);c.lineTo(X+s*.94,top+s*.05);c.stroke();
  c.fillStyle='#6e3a1e';for(const[a,b]of[[.12,.12],[.88,.12],[.12,.78],[.88,.78]]){c.beginPath();c.arc(X+s*a,top+(front-top)*b,s*.03,0,P2);c.fill()}
 }
 return cn;
}
function crystal(c,x,y,r,col,hi,rot){c.save();c.translate(x,y);c.rotate(rot||0);c.fillStyle=col;c.strokeStyle=OUT;c.lineWidth=Math.max(1,r*.25);
 c.beginPath();c.moveTo(0,-r*1.4);c.lineTo(r*.6,-r*.3);c.lineTo(r*.4,r*.6);c.lineTo(-r*.4,r*.6);c.lineTo(-r*.6,-r*.3);c.closePath();c.fill();c.stroke();
 c.fillStyle=hi;c.beginPath();c.moveTo(0,-r*1.3);c.lineTo(r*.15,-r*.2);c.lineTo(-r*.45,-r*.25);c.closePath();c.fill();c.restore()}

// ---------- LUTADORES ----------
// drawBody(c, tipo, x, y, tamanho, cor do time, mira x, mira y, gigante?, extras)
// extras: t (tempo), move (0..1), flash (levou dano agora), lift (altura do pulo), charge (0..1), id
function drawBody(c,kind,x,y,s,teamCol,ax,ay,big,o){
 o=o||{};const t=o.t??performance.now()/1000,mv=o.move||0,lift=o.lift||0,id=o.id||0;
 const F=o.flash?(()=>'#ffffff'):(v=>v);
 c.save();c.translate(x,y);
 const sh=1-Math.min(.5,lift/(s*2));
 c.fillStyle='rgba(50,25,10,.3)';c.beginPath();c.ellipse(0,s*.4,s*.4*sh,s*.14*sh,0,0,P2);c.fill();
 if(teamCol){c.strokeStyle=teamCol;c.lineWidth=s*.07;c.beginPath();c.ellipse(0,s*.4,s*.48,s*.18,0,0,P2);c.stroke()}
 const walk=mv>.15,ph=t*11+id*1.7;
 const bob=walk?Math.abs(Math.sin(ph))*s*.08:0,br=walk?1:1+Math.sin(t*3+id)*.03;
 c.translate(0,-lift-bob);
 const f=ax<-.05?-1:1;
 c.lineJoin='round';c.lineCap='round';c.strokeStyle=o.flash?'#ffd0d0':OUT;c.lineWidth=Math.max(1.5,s*.055);
 const A={c,s,f,ax,ay,t,ph,walk,br,F,o};
 if(kind==='bolha')drawBolha(A);else if(kind==='mala')drawMala(A);else if(kind==='trio')big?drawGigante(A):drawTrio(A);
 c.restore();
}
function eye(c,x,y,r,px,py,F){c.fillStyle=F('#ffffff');c.beginPath();c.arc(x,y,r,0,P2);c.fill();c.stroke();
 c.fillStyle=F('#1a1022');c.beginPath();c.arc(x+px*r*.4,y+py*r*.4,r*.52,0,P2);c.fill();
 c.fillStyle='#fff';c.beginPath();c.arc(x+px*r*.4-r*.18,y+py*r*.4-r*.2,r*.18,0,P2);c.fill()}
function feet(A,y,w,col){const{c,s,ph,walk,F}=A,st=walk?Math.sin(ph):0;
 for(const sd of[-1,1]){c.fillStyle=F(col);c.beginPath();c.ellipse(sd*s*.16+sd*st*s*.03,y-Math.max(0,sd*st)*s*.06,w,s*.07,0,0,P2);c.fill();c.stroke()}}

// Bolha: baiacu tanque, redondo e espetado, faixa amarela na cabeça. Infla quando carrega.
function drawBolha(A){const{c,s,f,ax,ay,t,br,F,o}=A,R=s*.37*(1+(o.charge||0)*.2);
 feet(A,s*.32,s*.12,'#1b7fbf');
 c.save();c.scale(f,br);
 // fita da faixa (atrás)
 const fl=Math.sin(t*9)*.25;c.fillStyle=F('#ffb300');
 for(const k of[0,1]){c.beginPath();c.moveTo(-R*.8,-R*.45);c.lineTo(-R*1.35,-R*(.75-k*.35)+fl*R*.3);c.lineTo(-R*1.25,-R*(.45-k*.3)+fl*R*.3);c.closePath();c.fill();c.stroke()}
 // espinhos
 c.fillStyle=F('#d8f4ff');
 for(let i=0;i<11;i++){const a=-Math.PI*1.05+i*Math.PI*1.1/10+(i%2?.06:0);if(Math.sin(a)>.55)continue;
  c.beginPath();c.moveTo(Math.cos(a-.17)*R*.9,Math.sin(a-.17)*R*.9);c.lineTo(Math.cos(a)*R*1.25,Math.sin(a)*R*1.25);c.lineTo(Math.cos(a+.17)*R*.9,Math.sin(a+.17)*R*.9);c.fill();c.stroke()}
 // nadadeira de trás
 c.save();c.translate(-R*.92,R*.12);c.rotate(.5+Math.sin(t*10)*.35);c.fillStyle=F('#29a3e0');c.beginPath();c.ellipse(0,0,R*.32,R*.18,0,0,P2);c.fill();c.stroke();c.restore();
 // corpo
 c.fillStyle=F('#4fc3f7');c.beginPath();c.arc(0,0,R,0,P2);c.fill();
 c.save();c.clip();
 c.fillStyle=F('#d6f3ff');c.beginPath();c.ellipse(R*.1,R*.55,R*.75,R*.5,0,0,P2);c.fill();
 c.fillStyle=F('#ffca28');c.fillRect(-R,-R*.75,R*2,R*.26);
 c.fillStyle=F('#ffe082');c.fillRect(-R,-R*.75,R*2,R*.07);
 c.fillStyle='rgba(255,255,255,.35)';c.beginPath();c.ellipse(-R*.45,-R*.3,R*.18,R*.32,.5,0,P2);c.fill();
 c.restore();c.beginPath();c.arc(0,0,R,0,P2);c.stroke();
 // rosto
 const px=ax*f,py=ay;
 eye(c,R*.02,-R*.12,R*.24,px,py,F);eye(c,R*.52,-R*.12,R*.21,px,py,F);
 c.fillStyle=F('#ff8fa3');c.globalAlpha=.6;c.beginPath();c.ellipse(R*.72,R*.22,R*.12,R*.07,0,0,P2);c.ellipse(-R*.18,R*.22,R*.12,R*.07,0,0,P2);c.fill();c.globalAlpha=1;
 c.fillStyle=F('#7a1f3d');c.beginPath();c.ellipse(R*.3,R*.32,R*.17,R*.12,0,0,Math.PI);c.fill();c.stroke();
 c.fillStyle='#fff';c.fillRect(R*.2,R*.31,R*.08,R*.06);
 c.restore();
}

// Sr. Mala: guaxinim carteiro de boné vermelho, máscara no rosto e mala na mão.
function drawMala(A){const{c,s,f,ax,ay,t,br,F,walk}=A,R=s*.37;
 feet(A,s*.33,s*.11,'#4a3a33');
 c.save();c.scale(f,br);
 // rabo listrado
 c.save();c.translate(-R*.7,R*.25);c.rotate(-.9+Math.sin(t*(walk?9:3))*.25);
 c.beginPath();c.ellipse(0,-R*.5,R*.24,R*.58,0,0,P2);c.fillStyle=F('#9a8478');c.fill();
 c.save();c.clip();c.fillStyle=F('#3b2a24');for(const yy of[-.85,-.45,-.05])c.fillRect(-R,R*yy,R*2,R*.18);c.restore();
 c.stroke();c.restore();
 // orelhas
 for(const[ex,ey]of[[-R*.5,-R*.72],[R*.32,-R*.82]]){c.fillStyle=F('#9a8478');c.beginPath();c.moveTo(ex-R*.22,ey+R*.2);c.lineTo(ex,ey-R*.28);c.lineTo(ex+R*.22,ey+R*.2);c.closePath();c.fill();c.stroke();
  c.fillStyle=F('#f3a6b5');c.beginPath();c.moveTo(ex-R*.1,ey+R*.12);c.lineTo(ex,ey-R*.12);c.lineTo(ex+R*.1,ey+R*.12);c.fill()}
 // corpo
 c.fillStyle=F('#9a8478');c.beginPath();c.ellipse(0,0,R*.95,R,0,0,P2);c.fill();
 c.save();c.clip();c.fillStyle=F('#e8dcd0');c.beginPath();c.ellipse(R*.1,R*.6,R*.6,R*.5,0,0,P2);c.fill();
 // alça da bolsa
 c.strokeStyle=F('#5d3a1a');c.lineWidth=R*.14;c.beginPath();c.moveTo(-R*.7,-R*.6);c.lineTo(R*.6,R*.8);c.stroke();c.restore();
 c.beginPath();c.ellipse(0,0,R*.95,R,0,0,P2);c.stroke();
 // máscara, olhos, focinho
 c.fillStyle=F('#3b2a24');c.beginPath();c.ellipse(R*.25,-R*.1,R*.72,R*.25,0,0,P2);c.fill();
 const px=ax*f,py=ay;eye(c,R*.02,-R*.12,R*.17,px,py,F);eye(c,R*.48,-R*.12,R*.16,px,py,F);
 c.fillStyle=F('#e8dcd0');c.beginPath();c.ellipse(R*.42,R*.22,R*.3,R*.18,0,0,P2);c.fill();c.stroke();
 c.fillStyle=F('#1a1022');c.beginPath();c.ellipse(R*.62,R*.14,R*.1,R*.07,0,0,P2);c.fill();
 c.beginPath();c.moveTo(R*.35,R*.3);c.quadraticCurveTo(R*.45,R*.38,R*.55,R*.3);c.stroke();
 // boné
 c.fillStyle=F('#d63a3a');c.beginPath();c.arc(0,-R*.5,R*.58,Math.PI,0);c.closePath();c.fill();c.stroke();
 c.beginPath();c.ellipse(R*.55,-R*.5,R*.38,R*.09,0,0,P2);c.fill();c.stroke();
 c.fillStyle=F('#ffd54f');c.fillRect(-R*.5,-R*.66,R*1.05,R*.1);
 c.restore();
 // mala na mão, do lado da mira
 c.save();c.translate(ax*R*.95,ay*R*.6+R*.25);c.rotate(Math.sin(t*6)*.08);
 c.fillStyle=F('#7b4a2a');c.beginPath();c.roundRect(-R*.36,-R*.24,R*.72,R*.48,R*.08);c.fill();c.stroke();
 c.strokeStyle=F('#5d3a1a');c.beginPath();c.moveTo(-R*.1,-R*.24);c.quadraticCurveTo(0,-R*.42,R*.1,-R*.24);c.stroke();
 c.fillStyle=F('#ffd54f');c.fillRect(-R*.07,-R*.08,R*.14,R*.12);
 c.strokeStyle=F('#a86a3a');c.lineWidth=Math.max(1,R*.05);c.beginPath();c.moveTo(-R*.36,R*.1);c.lineTo(R*.36,R*.1);c.stroke();
 c.restore();
}

// Trio Faísca: três salamandras elétricas que pulam fora de compasso.
const SAL=['#8bc34a','#26c6da','#ffd740'];
function salamander(c,x,y,z,col,f,t,phase,px,py,F,hop){
 c.save();c.translate(x,y-hop);c.scale(f,1);
 c.strokeStyle=OUT;c.lineWidth=Math.max(1.2,z*.12);
 // rabo
 c.save();c.lineWidth=z*.34;c.beginPath();c.moveTo(-z*.35,z*.15);c.quadraticCurveTo(-z*.9,z*.25,-z*.95,-z*.15+Math.sin(t*8+phase)*z*.12);c.stroke();
 c.strokeStyle=F(col);c.lineWidth=z*.2;c.stroke();c.restore();
 // patinhas
 c.fillStyle=F(col);for(const sx of[-.25,.25]){c.beginPath();c.ellipse(sx*z,z*.38,z*.12,z*.08,0,0,P2);c.fill();c.stroke()}
 // corpo e cabeça
 c.beginPath();c.ellipse(0,z*.12,z*.48,z*.36,0,0,P2);c.fill();c.stroke();
 c.beginPath();c.arc(z*.3,-z*.22,z*.4,0,P2);c.fill();c.stroke();
 c.fillStyle='rgba(255,255,255,.45)';c.beginPath();c.ellipse(z*.12,-z*.4,z*.12,z*.07,-.5,0,P2);c.fill();
 c.fillStyle='rgba(0,0,0,.15)';c.beginPath();c.arc(-z*.15,z*.05,z*.06,0,P2);c.arc(z*.05,z*.22,z*.05,0,P2);c.fill();
 // anteninha de raio
 const fk=Math.sin(t*20+phase)>0;
 c.strokeStyle=OUT;c.lineWidth=z*.16;c.beginPath();c.moveTo(z*.3,-z*.58);c.lineTo(z*.42,-z*.78);c.lineTo(z*.28,-z*.86);c.lineTo(z*.42,-z*1.06);c.stroke();
 c.strokeStyle=F('#fff176');c.lineWidth=z*.08;c.stroke();
 if(fk){glow(c,GLOW.zap,z*.42,-z*1.06,z*.35,.9)}
 eye(c,z*.18,-z*.3,z*.15,px*f,py,F);eye(c,z*.5,-z*.3,z*.14,px*f,py,F);
 c.strokeStyle=OUT;c.lineWidth=Math.max(1,z*.08);c.beginPath();c.arc(z*.38,-z*.1,z*.12,.3,2.6);c.stroke();
 c.restore();
}
function drawTrio(A){const{c,s,f,ax,ay,t,walk,F,o}=A,z=s*.24;
 const pos=[[0,-s*.15],[-s*.19,s*.1],[s*.19,s*.1]];
 // com os bichinhos fora, só sobra quem ficou em casa
 const home=o.frogs?o.frogs.map(fr=>fr.s==='home'):[true,true];
 pos.forEach((p,i)=>{if(i>0&&!home[i-1])return;
  const hop=Math.abs(Math.sin(t*(walk?11:4)+i*2.1))*z*(walk?.35:.12);
  salamander(c,p[0],p[1],z,SAL[i],f,t,i*2.1,ax,ay,F,hop)});
}
// Gigante do Trio: uma salamandra-dragão com crista de raios.
function drawGigante(A){const{c,s,f,ax,ay,t,br,F}=A,R=s*.4;
 feet(A,s*.34,s*.13,'#558b2f');
 c.save();c.scale(f,br);
 c.save();c.lineWidth=R*.5;c.beginPath();c.moveTo(-R*.6,R*.3);c.quadraticCurveTo(-R*1.4,R*.4,-R*1.35,-R*.2+Math.sin(t*6)*R*.15);c.stroke();c.strokeStyle=F('#7cb342');c.lineWidth=R*.34;c.stroke();c.restore();
 c.fillStyle=F('#ffd740');for(let i=0;i<5;i++){const a=-2.7+i*.42,x=Math.cos(a)*R*.95,y=Math.sin(a)*R*.95;c.beginPath();c.moveTo(x-R*.13,y+R*.05);c.lineTo(x+Math.cos(a)*R*.35,y+Math.sin(a)*R*.35);c.lineTo(x+R*.13,y+R*.05);c.closePath();c.fill();c.stroke()}
 c.fillStyle=F('#7cb342');c.beginPath();c.ellipse(0,0,R,R*.92,0,0,P2);c.fill();
 c.save();c.clip();c.fillStyle=F('#c5e1a5');c.beginPath();c.ellipse(R*.2,R*.55,R*.65,R*.5,0,0,P2);c.fill();c.restore();
 c.beginPath();c.ellipse(0,0,R,R*.92,0,0,P2);c.stroke();
 const px=ax*f,py=ay;eye(c,R*.05,-R*.2,R*.22,px,py,F);eye(c,R*.55,-R*.2,R*.2,px,py,F);
 c.lineWidth=R*.08;c.beginPath();c.moveTo(-R*.15,-R*.48);c.lineTo(R*.2,-R*.38);c.moveTo(R*.4,-R*.4);c.lineTo(R*.72,-R*.48);c.stroke();
 c.fillStyle=F('#5a1030');c.beginPath();c.ellipse(R*.35,R*.25,R*.3,R*.17,0,0,Math.PI);c.fill();c.stroke();
 c.fillStyle='#fff';for(const tx of[.18,.32,.46])c.beginPath(),c.moveTo(R*tx,R*.25),c.lineTo(R*(tx+.05),R*.35),c.lineTo(R*(tx+.1),R*.25),c.fill();
 c.restore();
 // faíscas em volta
 c.strokeStyle='#fff59d';c.lineWidth=Math.max(1,s*.03);
 for(let i=0;i<3;i++){const a=t*5+i*2.1,r=R*1.25,x=Math.cos(a)*r,y=Math.sin(a)*r*.8;if(Math.sin(t*23+i*3)<0)continue;c.beginPath();c.moveTo(x,y);c.lineTo(x+s*.06,y-s*.08);c.lineTo(x-s*.02,y-s*.1);c.lineTo(x+s*.04,y-s*.18);c.stroke()}
}
// Carregador do Sr. Mala: uma malinha de perninhas
function drawPorter(c,x,y,s,teamCol,t,flash,id){const F=flash?(()=>'#fff'):(v=>v),R=s*.3;
 c.save();c.translate(x,y);c.fillStyle='rgba(50,25,10,.3)';c.beginPath();c.ellipse(0,R*.9,R*.9,R*.3,0,0,P2);c.fill();
 c.strokeStyle=teamCol;c.lineWidth=s*.05;c.beginPath();c.ellipse(0,R*.9,R*1.05,R*.38,0,0,P2);c.stroke();
 const st=Math.sin(t*14+id);c.strokeStyle=OUT;c.lineWidth=Math.max(1.2,s*.04);c.lineJoin='round';
 c.lineWidth=s*.06;c.beginPath();c.moveTo(-R*.4,R*.3);c.lineTo(-R*.4,R*.8+st*R*.1);c.moveTo(R*.4,R*.3);c.lineTo(R*.4,R*.8-st*R*.1);c.stroke();
 c.translate(0,-Math.abs(st)*R*.15);c.lineWidth=Math.max(1.2,s*.04);
 c.fillStyle=F('#b08060');c.beginPath();c.roundRect(-R,-R*.7,R*2,R*1.3,R*.2);c.fill();c.stroke();
 c.fillStyle=F(teamCol);c.fillRect(-R+1,-R*.05,R*2-2,R*.22);
 c.beginPath();c.moveTo(-R*.3,-R*.7);c.quadraticCurveTo(0,-R*1.1,R*.3,-R*.7);c.stroke();
 eye(c,-R*.35,-R*.35,R*.22,0,0,F);eye(c,R*.35,-R*.35,R*.22,0,0,F);
 c.restore()}
// Base do Sr. Mala: agência dos correios com bandeira do time
function drawBase(c,x,y,s,teamCol,t,flash){const F=flash?(()=>'#fff'):(v=>v),R=s*.45;
 c.save();c.translate(x,y);c.fillStyle='rgba(50,25,10,.3)';c.beginPath();c.ellipse(R*.1,R*.95,R*1.1,R*.35,0,0,P2);c.fill();
 c.strokeStyle=OUT;c.lineWidth=Math.max(1.5,s*.05);c.lineJoin='round';
 c.fillStyle=F('#6d4c41');c.beginPath();c.rect(-R*.85,-R*.3,R*1.7,R*1.2);c.fill();c.stroke();
 c.fillStyle=F('#a1887f');c.beginPath();c.moveTo(-R,-R*.25);c.lineTo(0,-R*.95);c.lineTo(R,-R*.25);c.closePath();c.fill();c.stroke();
 c.fillStyle=F('#ffd54f');c.beginPath();c.rect(-R*.3,R*.15,R*.6,R*.75);c.fill();c.stroke();
 c.fillStyle=F('#3e2723');c.fillRect(-R*.2,R*.3,R*.4,R*.08);
 c.beginPath();c.moveTo(R*.6,-R*.5);c.lineTo(R*.6,-R*1.5);c.stroke();
 const w=Math.sin(t*6)*R*.1;c.fillStyle=F(teamCol);c.beginPath();c.moveTo(R*.6,-R*1.5);c.quadraticCurveTo(R*.9,-R*1.45+w,R*1.15,-R*1.35);c.lineTo(R*.6,-R*1.1);c.closePath();c.fill();c.stroke();
 c.restore()}

// ---------- PARTÍCULAS (só visuais) ----------
const PARTS=[];
function part(x,y,vx,vy,life,size,col,o){if(PARTS.length>700)return;PARTS.push({x,y,vx,vy,life,max:life,size,col,g:o&&o.g||0,glow:o&&o.glow,drag:o&&o.drag||.9,shrink:o&&o.shrink!==false,star:o&&o.star})}
function burst(x,y,n,col,sp,life,size,o){for(let i=0;i<n;i++){const a=Math.random()*P2,v=sp*(.3+Math.random()*.7);part(x,y,Math.cos(a)*v,Math.sin(a)*v,life*(.6+Math.random()*.6),size*(.6+Math.random()*.6),Array.isArray(col)?col[i%col.length]:col,o)}}
function stepParts(dt){for(let i=PARTS.length-1;i>=0;i--){const p=PARTS[i];p.life-=dt;if(p.life<=0){PARTS.splice(i,1);continue}
 const d=Math.pow(p.drag,dt*30);p.vx*=d;p.vy*=d;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt}}
function drawParts(c,s){
 for(const p of PARTS){const k=p.life/p.max,r=p.size*s*(p.shrink?k:1);if(r<.3)continue;
  c.globalAlpha=Math.min(1,k*1.5);
  if(p.glow){glow(c,p.glow,p.x*s,p.y*s,r*3,Math.min(1,k*1.5)*.8)}
  c.fillStyle=p.col;c.beginPath();
  if(p.star){c.moveTo(p.x*s,p.y*s-r*1.6);c.lineTo(p.x*s+r*.4,p.y*s-r*.4);c.lineTo(p.x*s+r*1.6,p.y*s);c.lineTo(p.x*s+r*.4,p.y*s+r*.4);c.lineTo(p.x*s,p.y*s+r*1.6);c.lineTo(p.x*s-r*.4,p.y*s+r*.4);c.lineTo(p.x*s-r*1.6,p.y*s);c.lineTo(p.x*s-r*.4,p.y*s-r*.4);c.closePath()}
  else c.arc(p.x*s,p.y*s,r,0,P2);
  c.fill()}
 c.globalAlpha=1}
// transforma os efeitos do jogo (G.fx) e o que está voando em partículas
function emitParts(dt){
 for(const f of G.fx){if(f._p)continue;f._p=1;
  if(f.k==='gem'){burst(f.x,f.y,14,['#e1a8ff','#c86bff','#ffffff'],4,.6,.09,{star:true,glow:GLOW.gem});part(f.x,f.y-.2,0,-1.2,.6,.2,'#fff',{star:true,shrink:false,glow:GLOW.gem})}
  else if(f.k==='ring'){burst(f.x,f.y,Math.round(6+f.r*8),[f.c,'#ffffff'],3+f.r*4,.45,.08);burst(f.x,f.y,4,'rgba(255,240,220,.5)',1.2,.5,.25,{drag:.85})}
  else if(f.k==='num'){burst(f.x,f.y+.5,6,['#ffffff','#ffe082',f.c],5,.3,.06)}
  else if(f.k==='die'){burst(f.x,f.y,22,[f.c,'#ffffff','#ffd54f'],6,.7,.1,{g:6});burst(f.x,f.y,8,'rgba(120,100,90,.45)',1.5,.9,.35,{drag:.85,shrink:false})}
  else if(f.k==='tri'){for(let i=0;i<3;i++){const a=f.p[i],b=f.p[(i+1)%3];for(let j=0;j<6;j++){const q=Math.random();part(a.x+(b.x-a.x)*q,a.y+(b.y-a.y)*q,(Math.random()-.5)*4,(Math.random()-.5)*4,.35,.08,j%2?'#fff59d':'#ffffff',{glow:GLOW.zap})}}}
 }
 const k=Math.min(1,dt*60);
 for(const p of G.proj){if(Math.random()>.7*k)continue;
  if(p.k==='torp')part(p.x-p.vx*.03,p.y-p.vy*.03,(Math.random()-.5),(Math.random()-.5),.5,.09,'rgba(225,245,255,.9)',{drag:.8});
  else part(p.x,p.y+.15,(Math.random()-.5)*.6,(Math.random()-.5)*.6,.4,.12,'rgba(200,170,130,.55)',{drag:.8})}
 for(const u of G.units){if(u.dead)continue;
  if(u.charge&&Math.random()<.5*k)part(u.x+(Math.random()-.5)*.8,u.y+(Math.random()-.5)*.8,0,-1,.5,.07,'rgba(200,240,255,.9)');
  if(u.zilla&&Math.random()<.4*k)part(u.x+(Math.random()-.5)*1.2,u.y+(Math.random()-.5)*1.2,0,-.6,.3,.06,'#fff59d',{glow:GLOW.zap});
  if(KINDS[u.kind]&&Math.hypot(u.vx||0,u.vy||0)>.5&&Math.random()<.25*k)part(u.x+(Math.random()-.5)*.3,u.y+.35,(Math.random()-.5)*.5,-.3,.45,.1,'rgba(210,180,130,.55)',{drag:.85})}
 if(Math.random()<.08*k)part(MINE.x+(Math.random()-.5)*1.2,MINE.y+(Math.random()-.5)*.8,0,-.5,.7,.06,'#e6b8ff',{star:true,glow:GLOW.gem});
}
function gem(c,x,y,r,t){glow(c,GLOW.gem,x,y,r*3.2,.55+.2*Math.sin(t*4));
 c.lineJoin='round';c.strokeStyle=OUT;c.lineWidth=Math.max(1.2,r*.22);
 c.fillStyle='#a64dff';c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r*.8,y-r*.2);c.lineTo(x,y+r);c.lineTo(x-r*.8,y-r*.2);c.closePath();c.fill();c.stroke();
 c.fillStyle='#d9a6ff';c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r*.8,y-r*.2);c.lineTo(x,y-r*.05);c.lineTo(x-r*.8,y-r*.2);c.closePath();c.fill();
 c.fillStyle='#ffffffcc';c.beginPath();c.moveTo(x-r*.2,y-r*.7);c.lineTo(x+r*.05,y-r*.45);c.lineTo(x-r*.4,y-r*.25);c.closePath();c.fill()}
function healthBar(c,x,y,w,h,v,col){c.fillStyle=OUT;c.beginPath();c.roundRect(x-2,y-2,w+4,h+4,h/2+2);c.fill();
 c.fillStyle='#3a2a40';c.beginPath();c.roundRect(x,y,w,h,h/2);c.fill();
 if(v>0){c.fillStyle=col;c.beginPath();c.roundRect(x,y,Math.max(h,w*v),h,h/2);c.fill();c.fillStyle='rgba(255,255,255,.35)';c.fillRect(x+h/2,y+1,Math.max(0,w*v-h),h*.3)}}

let lastFrame=performance.now();
function render(){
 const now=performance.now(),fdt=Math.min(.05,(now-lastFrame)/1000),T=now/1000;lastFrame=now;
 const c=cx,cw=cv.width,ch=cv.height;
 c.fillStyle='#2b1d47';c.fillRect(0,0,cw,ch);
 // câmera
 let s,cam;
 if(G.me){s=Math.min(cw/13,ch/19);const me=G.me;G.cam.x+=(me.x-G.cam.x)*.15;G.cam.y+=(me.y-G.cam.y)*.15;const hw=cw/s/2,hh=ch/s/2;cam={x:hw*2>=W?W/2:clamp(G.cam.x,hw,W-hw),y:hh*2>=H?H/2:clamp(G.cam.y,hh,H-hh)}}
 else{s=Math.min(cw/W,ch/H)*.96;cam={x:W/2,y:H/2}}
 const ox=Math.round(cw/2-cam.x*s),oy=Math.round(ch/2-cam.y*s);G.view={s,ox,oy};
 if(!MAPC||MAPS!==s){MAPC=buildMap(s);MAPS=s}
 if(!G.over)emitParts(fdt);stepParts(fdt);
 c.save();c.translate(ox,oy);
 c.drawImage(MAPC,-PAD*s,-PAD*s);
 // brilho da mina
 glow(c,GLOW.gem,MINE.x*s,MINE.y*s,s*1.3,.35+.15*Math.sin(T*3));
 // gemas
 for(const g of G.gems)gem(c,g.x*s,(g.y-.12-Math.sin(T*4+g.x*3)*.06)*s,s*.22,T);
 // linhas/zona do trio e bichinhos que estão fora
 for(const u of G.units)if(u.kind==='trio'&&!u.dead)for(const f of u.frogs){if(f.s==='home')continue;let fx,fy,h=0;
  if(f.s==='air'){const t=Math.min(1,f.t/f.d);fx=f.fx+(f.tx-f.fx)*t;fy=f.fy+(f.ty-f.fy)*t;h=Math.sin(t*Math.PI)*.8;
   c.strokeStyle='#ffffff70';c.lineWidth=2;c.beginPath();c.arc(f.tx*s,f.ty*s,.9*s,0,P2);c.stroke()}else{fx=f.x;fy=f.y}
  if(f.s==='land'){c.strokeStyle=u.team?'#ff8a80cc':'#82b1ffcc';c.setLineDash([s*.12,s*.16]);c.lineWidth=s*.06;c.beginPath();c.moveTo(u.x*s,u.y*s);c.lineTo(fx*s,fy*s);c.stroke();c.setLineDash([])}
  c.fillStyle='rgba(50,25,10,.3)';c.beginPath();c.ellipse(fx*s,(fy+.18)*s,s*.16,s*.06,0,0,P2);c.fill();
  c.strokeStyle=TEAMC[u.team];c.lineWidth=s*.04;c.beginPath();c.ellipse(fx*s,(fy+.18)*s,s*.2,s*.08,0,0,P2);c.stroke();
  const i=f===u.frogs[0]?1:2;salamander(c,fx*s,fy*s,s*.2,SAL[i],u.ax<0?-1:1,T,i*2,u.ax,u.ay,v=>v,h*s)}
 // mira do jogador
 const me=G.me;
 if(me&&!me.dead){const k=KINDS[me.kind];c.fillStyle='#ffffff30';c.strokeStyle='#ffffff80';c.lineWidth=2;
  if(me.kind==='bolha'){const f=me.charge?Math.min(1,me.charge.t/1.6):0,r=1.67+f*1.66;c.beginPath();c.arc((me.x+me.ax*r*.8)*s,(me.y+me.ay*r*.8)*s,r*s,0,P2);c.fill();c.stroke()}
  else{let L=me.zilla?5:k.range;if(!touchMode&&(me.kind==='trio'||me.zilla)){const w=toWorld(mouse.x,mouse.y);L=Math.min(L,Math.hypot(w.x-me.x,w.y-me.y))}
   c.beginPath();c.moveTo(me.x*s,me.y*s);c.lineTo((me.x+me.ax*L)*s,(me.y+me.ay*L)*s);c.lineWidth=s*.3;c.strokeStyle='#ffffff40';c.stroke();
   if(me.kind!=='mala'||me.zilla){c.beginPath();c.arc((me.x+me.ax*L)*s,(me.y+me.ay*L)*s,s*(me.zilla?1.6:.9),0,P2);c.lineWidth=2;c.strokeStyle='#ffffff90';c.stroke()}}}
 // projéteis
 for(const p of G.proj){c.save();c.translate(p.x*s,p.y*s);c.strokeStyle=OUT;c.lineWidth=Math.max(1.2,s*.04);c.lineJoin='round';
  if(p.k==='mala'){c.rotate(T*14);c.fillStyle='#7b4a2a';c.beginPath();c.roundRect(-s*.2,-s*.14,s*.4,s*.28,s*.05);c.fill();c.stroke();c.fillStyle='#ffd54f';c.fillRect(-s*.05,-s*.05,s*.1,s*.08)}
  else{c.rotate(Math.atan2(p.vy,p.vx));c.fillStyle='#ff7043';c.beginPath();c.ellipse(0,0,s*.3,s*.13,0,0,P2);c.fill();c.stroke();
   c.fillStyle='#ffab91';c.beginPath();c.moveTo(-s*.22,0);c.lineTo(-s*.36,-s*.14);c.lineTo(-s*.36,s*.14);c.closePath();c.fill();c.stroke();
   c.fillStyle='#fff';c.beginPath();c.arc(s*.15,-s*.03,s*.045,0,P2);c.fill();c.fillStyle=OUT;c.beginPath();c.arc(s*.16,-s*.03,s*.022,0,P2);c.fill()}
  c.restore()}
 for(const b of G.boom)if(b.k==='mala2'){const t=b.t/b.d;const x=b.fx+(b.x-b.fx)*t,y=b.fy+(b.y-b.fy)*t,h=Math.sin(t*Math.PI)*1.2;
  c.fillStyle='rgba(50,25,10,.25)';c.beginPath();c.ellipse(x*s,(y+.15)*s,s*.2,s*.08,0,0,P2);c.fill();
  c.save();c.translate(x*s,(y-h)*s);c.rotate(T*14);c.fillStyle='#7b4a2a';c.strokeStyle=OUT;c.lineWidth=Math.max(1.2,s*.04);c.beginPath();c.roundRect(-s*.2,-s*.14,s*.4,s*.28,s*.05);c.fill();c.stroke();c.restore();
  c.strokeStyle='#ff7043aa';c.lineWidth=2;c.beginPath();c.arc(b.x*s,b.y*s,s,0,P2);c.stroke()}
 // unidades (ordenadas por y)
 const vis=G.units.filter(u=>!u.dead).sort((a,b)=>a.y-b.y);
 const viewTeam=me?me.team:null;
 for(const u of vis){
  if(viewTeam!==null&&hidden(u,viewTeam))continue;
  const alpha=bush(u.x,u.y)&&(viewTeam===null||u.team===viewTeam)?.55:1;
  c.globalAlpha=alpha;
  const flash=G.t-u.lastHurt<.12;
  if(u.kind==='base')drawBase(c,u.x*s,u.y*s,s,TEAMC[u.team],T,flash);
  else if(u.kind==='porter')drawPorter(c,u.x*s,u.y*s,s,TEAMC[u.team],T,flash,u.id);
  else{
   const o={t:T,move:Math.hypot(u.vx||0,u.vy||0),flash,id:u.id,charge:u.charge?Math.min(1,u.charge.t/1.6):0,frogs:u.frogs};
   const sz=s*u.r/.45*1.15;
   if(u.zilla&&u.zilla.jump){const j=u.zilla.jump,t=Math.min(1,j.t/j.d);o.lift=Math.sin(t*Math.PI)*s*.9;o.move=0;
    c.strokeStyle='#ffffff90';c.lineWidth=2;c.beginPath();c.arc(j.tx*s,j.ty*s,(j.n===3?2:1.6)*s,0,P2);c.stroke()}
   drawBody(c,u.kind,u.x*s,u.y*s,sz,TEAMC[u.team],u.ax,u.ay,!!u.zilla,o);
   if(u.charge){const f=Math.min(1,u.charge.t/1.6),r=1.67+f*1.66;c.fillStyle='#b3e5fc40';c.strokeStyle='#e1f5fe';c.lineWidth=2;c.beginPath();c.arc((u.x+u.ax*r*.8)*s,(u.y+u.ay*r*.8)*s,r*s*.55,0,P2);c.fill();c.stroke()}
  }
  // vida e nome
  const bw=s*.9,bx=u.x*s-bw/2,by=u.y*s-s*(u.r+.55);
  healthBar(c,bx,by,bw,Math.max(4,s*.12),Math.max(0,u.hp/u.maxhp),u===me?'#66ff7a':u.team===(viewTeam??0)?'#4caf50':'#e53935');
  if(KINDS[u.kind]){c.font=`800 ${Math.max(11,s*.26)}px "Baloo 2",sans-serif`;c.textAlign='center';c.strokeStyle=OUT;c.lineWidth=3;c.lineJoin='round';
   const label=u===me?'Você':KINDS[u.kind].name;c.strokeText(label,u.x*s,by-4);c.fillStyle='#fff';c.fillText(label,u.x*s,by-4);
   if(u.gems){const gy=u.y*s+s*(u.r+.55);gem(c,u.x*s-s*.18,gy-s*.08,s*.13,T);c.textAlign='left';c.strokeText(u.gems,u.x*s-s*.02,gy);c.fillStyle='#f3d9ff';c.fillText(u.gems,u.x*s-s*.02,gy)}}
  c.globalAlpha=1;
 }
 // efeitos
 for(const f of G.fx){const t=f.t/f.d;
  if(f.k==='ring'){c.globalAlpha=1-t;c.strokeStyle=f.c;c.lineWidth=s*.12;c.beginPath();c.arc(f.x*s,f.y*s,f.r*s*(.6+.4*t),0,P2);c.stroke();c.fillStyle=f.c+'44';c.fill()}
  if(f.k==='tri'){c.globalAlpha=1-t;c.strokeStyle='#fff59d';c.lineWidth=s*.14;c.beginPath();f.p.forEach((p,i)=>{const jx=(i?rnd(-.1,.1):0);i?c.lineTo((p.x+jx)*s,p.y*s):c.moveTo(p.x*s,p.y*s)});c.closePath();c.stroke();c.fillStyle='#fff59d33';c.fill()}
  if(f.k==='num'){c.globalAlpha=1-t;c.font=`800 ${Math.max(12,s*.3)}px "Baloo 2",sans-serif`;c.textAlign='center';c.fillStyle=f.c;c.strokeStyle=OUT;c.lineWidth=3;c.strokeText(f.v,f.x*s,(f.y-t*.6)*s);c.fillText(f.v,f.x*s,(f.y-t*.6)*s)}
  c.globalAlpha=1}
 drawParts(c,s);
 c.restore();
 // controles de toque
 if(touchMode&&me){c.save();c.scale(DPR,DPR);
  for(const k of['L','R']){const t=sticks[k];if(!t)continue;c.fillStyle='#ffffff22';c.beginPath();c.arc(t.ox,t.oy,60,0,P2);c.fill();c.fillStyle='#ffffff88';c.beginPath();c.arc(t.ox+t.dx*60,t.oy+t.dy*60,26,0,P2);c.fill()}
  supBtn.x=innerWidth-70;supBtn.y=innerHeight-170;
  c.fillStyle=me.sup>=1?'#ffd23f':'#ffffff33';c.beginPath();c.arc(supBtn.x,supBtn.y,supBtn.r,0,P2);c.fill();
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
