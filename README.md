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
| `js/bot.js` | IA dos bots, caminhos e os parâmetros ajustáveis (`BOT_GENES`) |
| `js/best-bot.js` | Melhor bot treinado (gerado de `best-bot.json`), usado pelos inimigos |
| `tools/selfplay.js` | Treino contínuo por self-play (roda no GitHub Action a cada 6 horas) |
| `js/render.js` | Desenho no canvas: mapa com textura, personagens animados, partículas e HUD |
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

## IA que aprende (treino evolutivo)

Cada bot segue um conjunto de parâmetros (`BOT_GENES` em `js/bot.js`): agressividade,
quando buscar gemas, quando recuar, quanto antecipar a mira, desvio de tiros, distância
de luta de cada lutador e outros. O treino procura bons valores jogando IA contra IA:

```bash
npm run evoluir -- --geracoes 30
```

A cada geração, cada bot da população joga contra a IA original dos dois lados do mapa,
os melhores passam direto e o resto é feito cruzando e mutando os melhores. O melhor de
cada geração é medido em partidas novas, que ele nunca jogou. O campeão vai para
`best-bot.json` (e `js/best-bot.js`), e o jogo usa esse bot no time inimigo.
O histórico fica em `treino/historico.json`:

![Taxa de vitória por geração](treino/grafico.svg)

## Treino contínuo (self-play)

Depois do treino evolutivo, a IA continua treinando contra ela mesma:

```bash
npm run selfplay -- --minutos 20
```

Cada geração cria desafiantes mutando o campeão atual (`best-bot.json`). O melhor deles joga
200 partidas novas contra o campeão, dos dois lados do mapa, e só vira o novo campeão se
vencer **mais de 55%**. Para não cair em "pedra-papel-tesoura" (um desafiante que só sabe
explorar o campeão), quem passa também é medido contra a IA original e não pode ficar mais
de 4 pontos abaixo do campeão nessa medida.

Cada geração vira uma linha em `treino/selfplay-log.jsonl` (taxa de vitória, partidas, se
virou campeão). O GitHub Action `.github/workflows/treino.yml` roda isso a cada 6 horas
(30 minutos de treino) e faz commit do novo campeão e do log na `main`. Também dá para rodar
na hora em Actions → "Treino da IA (self-play)" → Run workflow.

![Self-play por geração](treino/selfplay.svg)

No navegador, o console também tem `arena.start(null)` e `arena.sim(segundos)`.
