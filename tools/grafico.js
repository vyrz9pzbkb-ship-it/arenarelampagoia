// Desenha treino/grafico.svg a partir de treino/historico.json: taxa de vitória
// contra a IA original, geração por geração. Uso: node tools/grafico.js
const fs=require('fs'),path=require('path');

function grafico(entrada,saida){
 const h=JSON.parse(fs.readFileSync(entrada,'utf8')),g=h.geracoes;
 const Wd=760,Ht=380,m={l:56,r:190,t:58,b:48},pw=Wd-m.l-m.r,ph=Ht-m.t-m.b;
 const maxG=Math.max(1,g[g.length-1].geracao);
 const X=v=>m.l+v/maxG*pw,Y=v=>m.t+(1-v)*ph;
 const ink='#191919',ink2='#666666',grid='#e7e7e7',axis='#c2c2c2',c1='#257de0',c2='#f47230';
 const line=(k,c)=>`<path d="${g.map((p,i)=>(i?'L':'M')+X(p.geracao).toFixed(1)+' '+Y(p[k]).toFixed(1)).join('')}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
 const dots=(k,c)=>g.map(p=>`<circle cx="${X(p.geracao).toFixed(1)}" cy="${Y(p[k]).toFixed(1)}" r="4" fill="${c}" stroke="#fff" stroke-width="2"><title>Geração ${p.geracao}: ${(p[k]*100).toFixed(1)}%</title></circle>`).join('');
 let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Wd} ${Ht}" width="${Wd}" height="${Ht}" font-family="system-ui,-apple-system,Segoe UI,sans-serif">`;
 s+=`<rect width="${Wd}" height="${Ht}" fill="#ffffff"/>`;
 s+=`<text x="${m.l}" y="24" font-size="16" font-weight="700" fill="${ink}">Taxa de vitória da IA treinada contra a IA original</text>`;
 s+=`<text x="${m.l}" y="43" font-size="12" fill="${ink2}">Por geração · ${g[g.length-1].partidas.toLocaleString('pt-BR')} partidas no treino · campeão final: ${(h.final*100).toFixed(1)}% em partidas novas</text>`;
 for(let v=0;v<=1.0001;v+=.25){s+=`<line x1="${m.l}" x2="${m.l+pw}" y1="${Y(v)}" y2="${Y(v)}" stroke="${v===0?axis:grid}" stroke-width="1"/>`;
  s+=`<text x="${m.l-8}" y="${Y(v)+4}" font-size="11" fill="${ink2}" text-anchor="end">${v*100}%</text>`}
 s+=`<line x1="${m.l}" x2="${m.l+pw}" y1="${Y(.5)}" y2="${Y(.5)}" stroke="${ink2}" stroke-width="1" stroke-dasharray="4 4"/>`;
 s+=`<text x="${m.l+pw+8}" y="${Y(.5)+4}" font-size="11" fill="${ink2}">50% = empate técnico</text>`;
 const step=maxG>20?5:maxG>10?2:1;
 for(let v=0;v<=maxG;v+=step)s+=`<text x="${X(v)}" y="${m.t+ph+18}" font-size="11" fill="${ink2}" text-anchor="middle">${v}</text>`;
 s+=`<text x="${m.l+pw/2}" y="${Ht-10}" font-size="12" fill="${ink2}" text-anchor="middle">Geração (0 = IA original contra ela mesma)</text>`;
 s+=line('treinoMedia',c2)+line('teste',c1)+dots('teste',c1);
 const last=g[g.length-1];
 let ly1=Y(last.teste),ly2=Y(last.treinoMedia);if(Math.abs(ly1-ly2)<30){if(ly1<=ly2)ly2=ly1+30;else ly1=ly2+30}
 s+=`<circle cx="${m.l+pw+12}" cy="${ly1-4}" r="4" fill="${c1}"/><text x="${m.l+pw+20}" y="${ly1}" font-size="12" fill="${ink}">Melhor da geração</text><text x="${m.l+pw+20}" y="${ly1+14}" font-size="11" fill="${ink2}">em partidas novas: ${(last.teste*100).toFixed(0)}%</text>`;
 s+=`<circle cx="${m.l+pw+12}" cy="${ly2-4}" r="4" fill="${c2}"/><text x="${m.l+pw+20}" y="${ly2}" font-size="12" fill="${ink}">Média da população</text><text x="${m.l+pw+20}" y="${ly2+14}" font-size="11" fill="${ink2}">no treino: ${(last.treinoMedia*100).toFixed(0)}%</text>`;
 s+='</svg>\n';
 fs.writeFileSync(saida,s);
}
module.exports=grafico;
if(require.main===module){const R=path.join(__dirname,'..','treino');grafico(path.join(R,'historico.json'),path.join(R,'grafico.svg'));console.log('treino/grafico.svg atualizado')}

// treino/selfplay.svg: taxa de vitória de cada desafiante contra o campeão, com o limiar de troca.
const esc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
grafico.selfplay=function(entrada,saida,limiar=.55){
 if(!fs.existsSync(entrada))return;
 const all=fs.readFileSync(entrada,'utf8').trim().split('\n').filter(Boolean).map(l=>JSON.parse(l));
 if(!all.length)return;
 const g=all.slice(-300),trocas=all.filter(e=>e.aceito).length,last=all[all.length-1];
 const versao=[...all].reverse().find(e=>e.aceito);
 const Wd=760,Ht=360,m={l:56,r:150,t:58,b:48},pw=Wd-m.l-m.r,ph=Ht-m.t-m.b;
 const g0=g[0].geracao,g1=Math.max(g0+1,g[g.length-1].geracao);
 const lo=.3,hi=1,X=v=>m.l+(v-g0)/(g1-g0)*pw,Y=v=>m.t+(1-(Math.min(hi,Math.max(lo,v))-lo)/(hi-lo))*ph;
 const ink='#191919',ink2='#666666',grid='#e7e7e7',axis='#c2c2c2',c1='#257de0',c2='#f47230',gray='#9c9c9c';
 let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Wd} ${Ht}" width="${Wd}" height="${Ht}" font-family="system-ui,-apple-system,Segoe UI,sans-serif">`;
 s+=`<rect width="${Wd}" height="${Ht}" fill="#ffffff"/>`;
 s+=`<text x="${m.l}" y="24" font-size="16" font-weight="700" fill="${ink}">Self-play: desafiante contra o campeão atual</text>`;
 s+=`<text x="${m.l}" y="43" font-size="12" fill="${ink2}">${all.length} gerações · ${trocas} trocas de campeão · campeão atual: versão ${versao?versao.novaVersao:last.campeao}${versao&&versao.contraOriginal!=null?` (vence ${(versao.contraOriginal*100).toFixed(0)}% contra a IA original)`:''}</text>`;
 for(let v=lo;v<=hi+1e-9;v+=.1){s+=`<line x1="${m.l}" x2="${m.l+pw}" y1="${Y(v)}" y2="${Y(v)}" stroke="${Math.abs(v-lo)<1e-9?axis:grid}"/>`;
  s+=`<text x="${m.l-8}" y="${Y(v)+4}" font-size="11" fill="${ink2}" text-anchor="end">${Math.round(v*100)}%</text>`}
 s+=`<line x1="${m.l}" x2="${m.l+pw}" y1="${Y(limiar)}" y2="${Y(limiar)}" stroke="${ink}" stroke-dasharray="5 4"/>`;
 s+=`<text x="${m.l+pw+8}" y="${Y(limiar)+4}" font-size="11" fill="${ink}">${Math.round(limiar*100)}% = vira campeão</text>`;
 const step=Math.max(1,Math.ceil((g1-g0)/8));
 for(let v=g0;v<=g1;v+=step)s+=`<text x="${X(v)}" y="${m.t+ph+18}" font-size="11" fill="${ink2}" text-anchor="middle">${v}</text>`;
 s+=`<text x="${m.l+pw/2}" y="${Ht-10}" font-size="12" fill="${ink2}" text-anchor="middle">Geração</text>`;
 for(const e of g){const x=X(e.geracao).toFixed(1),y=Y(e.desafiante).toFixed(1),tip=`<title>Geração ${e.geracao}: ${(e.desafiante*100).toFixed(1)}% contra v${e.campeao}${e.aceito?` → v${e.novaVersao}`:''}</title>`;
  s+=e.aceito?`<circle cx="${x}" cy="${y}" r="5" fill="${c1}" stroke="#fff" stroke-width="2">${tip}</circle>`:e.motivo?`<circle cx="${x}" cy="${y}" r="4" fill="none" stroke="${c2}" stroke-width="2"><title>Geração ${e.geracao}: ${(e.desafiante*100).toFixed(1)}% contra v${e.campeao}, mas ${esc(e.motivo)}</title></circle>`:`<circle cx="${x}" cy="${y}" r="3.5" fill="none" stroke="${gray}" stroke-width="1.5">${tip}</circle>`}
 const ly=m.t+8;
 s+=`<circle cx="${m.l+pw+14}" cy="${ly}" r="5" fill="${c1}"/><text x="${m.l+pw+24}" y="${ly+4}" font-size="12" fill="${ink}">Virou campeão</text>`;
 s+=`<circle cx="${m.l+pw+14}" cy="${ly+22}" r="3.5" fill="none" stroke="${gray}" stroke-width="1.5"/><text x="${m.l+pw+24}" y="${ly+26}" font-size="12" fill="${ink}">Não passou</text>`;
 s+=`<circle cx="${m.l+pw+14}" cy="${ly+44}" r="4" fill="none" stroke="${c2}" stroke-width="2"/><text x="${m.l+pw+24}" y="${ly+48}" font-size="12" fill="${ink}">Passou, mas piorou</text><text x="${m.l+pw+24}" y="${ly+62}" font-size="11" fill="${ink2}">contra a IA original</text>`;
 s+='</svg>\n';fs.writeFileSync(saida,s);
};
