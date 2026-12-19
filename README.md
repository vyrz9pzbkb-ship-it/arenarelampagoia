# Arena Relâmpago

Jogo de arena 3 contra 3 no modo pega-gemas, feito em canvas, sem dependências.
Junte 10 gemas e segure por 15 segundos pra ganhar.

## Jogar

Abra `index.html` no navegador (funciona direto do disco ou pelo GitHub Pages).

## Estrutura

| Arquivo | O que tem |
|---|---|
| `index.html` | Página, HUD, menu e tela de fim |
| `css/style.css` | Estilos |
| `js/map.js` | Mapa, paredes, mato, mina e spawns |
| `js/brawlers.js` | Os três lutadores (`KINDS`) |
| `js/game.js` | Estado, dano, ataques, supers, `step()` e `arena.sim` — sem DOM |
| `js/bot.js` | IA dos bots e caminhos |
| `js/render.js` | Desenho no canvas e HUD |
| `js/input.js` | Teclado, mouse, toque, loop e menu |

Os scripts são carregados nessa ordem e compartilham o escopo global. `game.js` e `bot.js`
não usam o navegador, então rodam também no Node.

## Treino headless (IA contra IA)

```bash
npm run treino -- --partidas 50 --seed 1
```

Roda as partidas sem desenhar nada, usando `arena.sim`, e grava `results.json` com o
vencedor, o placar de gemas, a duração e os abates de cada lutador em cada partida.

Opções: `--partidas` (padrão 20), `--max` segundos de jogo por partida antes de contar
empate (padrão 300), `--seed` pra repetir os mesmos resultados, `--saida` pra mudar o arquivo.

No navegador, o console também tem `arena.start(null)` e `arena.sim(segundos)`.
