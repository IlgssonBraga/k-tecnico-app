# K-Técnico 27

Jogo de técnico de futebol nas duas ligas coreanas, feito para celular. Só frontend: funciona offline e salva no aparelho.

## Rodar

```bash
npm install
npm run dev -- --host   # abra no celular o endereço "Network", na mesma rede Wi-Fi
npm run build           # gera a pasta dist/
npm test                # regras, temporadas, motor e mods
npm run e2e             # fluxo completo no Chrome, em 390x844 e 360x640
```

Para instalar como aplicativo (ícone na tela inicial, offline), publique `dist/` em uma hospedagem estática com HTTPS.

## Regulamento

Tudo está em `src/data/rules.ts`. A Liga 1 tem 14 times e 39 rodadas. Estes pontos são **suposições**, porque não achei decisão oficial:

- Liga 2 em 3 turnos (42 jogos por time, 45 rodadas)
- acesso e queda no modelo usado até 2025 (1 vaga direta + 2 confrontos)
- regra sub-22 da Liga 1 aplicada também à Liga 2
- empréstimos: vão até dezembro, no máximo 5 recebidos, e o jogador pode enfrentar o clube dono
- Copa: 9 times da K4, prêmio do vice e os 4 primeiros da Liga 1 direto nas oitavas (na vida real, são os clubes da Champions asiática)
- horários de verão e outono, tamanho dos grupos do Sub-18 e formato da Copa Jovem de Verão

Seguem a regra real:

- **Estrangeiros:** 5 na Liga 1 e 4 na Liga 2
- **Janelas:** 1º de janeiro a 31 de março e penúltima semana de julho a 31 de agosto
- **Copa** (Copa Garça da Coreia, nome fictício): jogos únicos com prorrogação e pênaltis, de junho a agosto; quartas, semifinal e final em maio e junho do ano seguinte
- **VAR:** em todos os jogos das ligas; na Copa, só das quartas em diante; nunca no Sub-18
- **Sub-18:** 1º turno em grupos regionais, Copa de Verão e 2º turno com grupos de cima e de baixo. Quem não comanda o jogo deixa com o treinador da base

Desempate: gols marcados, saldo, vitórias e confronto direto.

## Diretoria e patrocínio

- **Foco do ano:** 13 objetivos, de ganhar a liga a escapar do rebaixamento. A diretoria escolhe pela força do clube e muda de um ano para outro; o técnico pode trocar até a 5ª rodada. Regras em `src/core/foco.ts`
- **Marcas:** 40 empresas fictícias em `src/data/sponsors.ts`, sem apostas, álcool ou crédito. São quatro níveis: elite e nacional só na Liga 1; regional e local também na Liga 2
- **Contratos:** máster, manga, material e placas. Dá para negociar valor, bônus, meta e duração, renovar e rescindir. Um apoiador da cidade cobre qualquer espaço vago
- Valores, faixas de reputação e multas são **invenção do jogo**, em `src/core/patrocinio.ts`

## Comissão técnica e orçamento

- **Peso no time:** seis cargos, cada um com efeito nos jogos ou no clube. Nível 55 é neutro, acima ajuda e abaixo atrapalha. Cargo vago vale 20. Efeitos em `src/core/comissao.ts`
- **Contratação:** profissional sem clube chega sem custo; o de outro clube exige multa. Quem é substituído recebe rescisão. Contratos vencem em dezembro
- **Orçamento de salários:** jogadores, base e comissão dividem um teto anual, definido pela diretoria no começo do ano. O dinheiro em caixa aumenta esse teto
- Níveis, salários e multas são **invenção do jogo**

## Entre os jogos

- **Treino da semana:** carga, foco e até 3 treinos individuais. Carga forte evolui mais, mas cansa e pode machucar. O foco melhora em 2% os atributos ligados a ele, só no próximo jogo. O auxiliar decide se você deixar, e é assim nos outros clubes (`treino.ts`)
- **Vestiário:** papel de cada um no elenco, uma conversa por semana, promessas com prazo, capitão e entrosamento, que vale de −2% a +2% em campo (`vestiario.ts`)
- **Seleções:** Coreia, Coreia Sub-23 e estrangeiros convocados nas datas FIFA e na Copa da Ásia (`selecoes.ts`). A Liga 1 folga em quase todas essas datas; a Liga 2 joga desfalcada
- **Datas:** março e junho de 2027 e a Copa da Ásia (23/12/2027 a 21/01/2028) são reais. As outras janelas são **suposições** em `rules.ts`
- **Chuva e neve:** neve só de dezembro a março, mais chuva em julho. Mudam a bola, os passes, o goleiro, o cansaço e o desgaste do gramado (`PISO` em `tuning.ts`). É sorteio por estação, não previsão real

## Simulação e mercado

- **Partidas:** o motor 2D (`engine.ts`) e o simulador das outras partidas (`quickSim.ts`) usam os mesmos efeitos e foram calibrados para dar médias parecidas de gols, chutes, escanteios e cartões
- **Análise:** depois do jogo há mapa de chutes, mapa de calor, gols esperados e o que decidiu. Só os jogos do técnico guardam mapa, até a virada do ano (`analise.ts`)
- **Adversário:** a escalação provável é a mesma conta que o clube usa para jogar (`plano.ts`). Ela muda se houver lesão, suspensão ou cansaço até o dia
- **Transferências:** cada clube procura o que falta no elenco, dentro do caixa e do teto. O jogador pesa minutos, tamanho do clube, moral e rivalidade (`transferencias.ts`)
- **Idade:** muda no dia do aniversário. Sub-22 e Sub-18 seguem o ano de nascimento, como na regra real

## Partida em 2D ou 3D

O botão **3D/2D** na partida troca a visão a qualquer momento, sem mudar o jogo. A escolha fica guardada no aparelho e também está em Clube → Som, save e ajustes. No 3D há três câmeras: Alta, TV e Perto.

- **Leveza:** o three.js só é aberto por quem usa o 3D. Cerca de 40 chamadas de desenho e 29 mil triângulos por quadro; a resolução cai sozinha se o aparelho não acompanhar. Se o 3D falhar, a partida volta ao 2D
- **Replay do gol:** câmera lenta depois da comemoração, com botão de pular. Não aparece em 4x. Escolha todos, só os seus ou nunca. Os gols vistos em 3D podem ser revistos na aba Análise
- **Animações:** calculadas em `src/match/pose.ts` a partir do que o motor decide (corrida, chute, cabeceio, bote, carrinho, queda, mergulho, lateral, cartão, comemoração). A cena está em `src/match/cena3d.ts`
- **Uniformes:** casa e fora em `src/data/kits.ts`, inspirados nos clubes reais, sem marcas nem escudos. A K League pede visitante quase branco. As cores do Paju não foram confirmadas; as de outros clubes podem ser de temporadas anteriores. Cores trocadas por `times.csv` valem também no 3D

## Celular, tablet e PC

- Com pelo menos 740 px de largura e 540 px de altura, o jogo usa a tela inteira: menu lateral, barra do clube no topo e blocos em colunas (`largo.css`). Abaixo disso, inclusive com o celular deitado, vale o visual de celular (`estilo.css`)
- Na partida, a partir de 1100 px aparecem o time, a tática, os números e os lances ao lado do campo. O campo 2D fica deitado
- Teclado na partida: Espaço pausa; 1, 2 e 4 mudam a velocidade; Esc fecha janelas

## Saves

- São 3 espaços no aparelho. O jogo salva a cada mudança, ao sair do aplicativo e no botão de salvar do Início ou de Clube → Som, save e ajustes. Uma partida em andamento só é salva quando a rodada fecha
- O menu inicial mostra o tempo jogado e o último acesso de cada carreira. Em **Opções** dá para salvar em arquivo, copiar para outro espaço ou apagar
- O tempo só conta com o jogo aberto na tela. Fora da partida, para depois de 5 minutos sem toque

## Som

Tudo é sintetizado no aparelho por `src/audio/sons.ts`, sem arquivos de áudio. Há volumes separados para lances, torcida e menus em Clube → Som, save e ajustes, no menu inicial e dentro da partida.

## Mods

Em **Mods**, no menu inicial ou em Clube. Baixe o modelo, edite e importe.

| Arquivo | Conteúdo | Quando vale |
|---|---|---|
| `elencos.csv` | `time_id`, `nome`, `posicao` e `forca` são obrigatórios. Opcionais: `nacionalidade`, `nascimento`, `pe`, `numero`, `potencial`, `salario`, `valor`, `contrato` (ano), `id` e os atributos `vel res fin pas dri des cab gol agr` | novas carreiras |
| `sub18.csv` | garotos da base, até 30 por time. As mesmas colunas, sem salário, valor e contrato | novas carreiras |
| `times.csv` | `time_id`, `nome`, `nome_curto`, `sigla`, `cor1`–`cor3` (`#RRGGBB`), `estadio` | na hora |
| `<time_id>.png`, `k1.png`, `k2.png`, `copa.png`, `jovem.png` | logos dos times e das competições | na hora |
| `jogador_<id>.png` | foto; o código aparece na ficha do jogador | na hora |

`nascimento` aceita `2001-08-17` ou `17/08/2001`. Só o ano também funciona; nesse caso o jogo escolhe o dia.

Posições: GOL, ZAG, LD, LE, VOL, MC, MEI, PD, PE, ATA. Separador `;` ou `,`. Salve o CSV em UTF-8.

## Código

- `src/core`: calendário, tabela, temporada, Copa (`copa.ts`), Sub-18 (`jovem.ts`), mercado, transferências, comissão, idade, finanças, focos (`foco.ts`), patrocínio (`patrocinio.ts`) (sem interface)
- `src/match`: motor 2D, simulador rápido e desenho. Balanceamento em `tuning.ts`
- `src/audio`: sons e reação da torcida
- `src/art`: rostos, escudos e logos em SVG
- `src/mods`, `src/store`, `src/ui`: mods, saves e telas
