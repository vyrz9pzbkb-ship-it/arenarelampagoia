// ---------- MAPA ----------
// Metade de cima do mapa; o resto é espelhado. '#' = parede, 'b' = mato, '.' = chão.
const HALF=[
"...........",
"...........",
"...##......",
"...##......",
"bb........#",
"bbb........",
"bbb....###.",
"...........",
"..##.......",
"..##...bbbb",
"bb.....bbbb",
"bb.........",
"....##.....",
"....##.....",
"...........",
"bb........."];
// (não pode se chamar "top": window.top já existe no navegador)
const TOP_HALF=HALF.map(s=>s+s.slice(0,10).split('').reverse().join(''));
const ROWS=[...TOP_HALF,...TOP_HALF.slice(0,15).reverse()];
const W=21,H=ROWS.length; // 21 x 31
const tile=(x,y)=>(x<0||y<0||x>=W||y>=H)?'#':ROWS[y][x];
const wall=(x,y)=>tile(Math.floor(x),Math.floor(y))==='#';
const bush=(x,y)=>tile(Math.floor(x),Math.floor(y))==='b';
const MINE={x:10.5,y:15.5};
const SPAWN=[{x:10.5,y:29.3},{x:10.5,y:1.7}];
const TEAMC=['#2f7bff','#ff4a3d'];
