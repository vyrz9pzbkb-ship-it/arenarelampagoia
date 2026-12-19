// ---------- LUTADORES (nomes e visuais nossos, poderes iguais ao original) ----------
const KINDS={
 bolha:{name:'Bolha',color:'#4fc3f7',hp:5500,spd:2.5,ammo:1,reload:.25,range:4,perHit:.34,
  tag:'Tanque · carga',desc:'Segure o ataque: a bolha cresce e dá de 525 a 2.100 de dano, atravessando parede. Estoura sozinha em 3 s. Não cura enquanto carrega. Super: 6 torpedos em volta (1.320 cada) e cura metade da vida que falta.'},
 mala:{name:'Sr. Mala',color:'#8d6e63',hp:3700,spd:2.4,ammo:3,reload:1.6,range:7,perHit:1/6,
  tag:'Controle · longe',desc:'Joga uma mala (760). Se bater em alguém ou numa parede, quica 3,3 casas pra frente, por cima da parede, e explode de novo (760). Super: base com 2.500 de vida que solta carregadores (1.400 de vida, 260 de dano).'},
 trio:{name:'Trio Faísca',color:'#9ccc65',hp:3500,spd:2.4,ammo:3,reload:1.4,range:6,perHit:.2,
  tag:'Arremessador · triângulo',desc:'Cada ataque manda um bichinho pular (480 onde cai). Com dois fora, o raio fecha um triângulo com você: 1.500 em cima das linhas, 1.050 dentro. Super: viram um gigante que dá 3 pulos, o último mais forte, e cura metade do dano.'}
};
