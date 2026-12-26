# Otimização e tamanho do mapa

Como o jogo desenha um mundo aberto no celular, o que foi medido e até onde o mapa pode crescer.

## Resumo

- Mapa atual: **320 × 320 m** (desde a beta 0.19). É o teto recomendado hoje.
- O limite deixou de ser o desenho e passou a ser o **tempo de carregamento**.
- Os números abaixo são de computador. Falta confirmar no celular.

## Técnicas usadas

O código está em `public/js/chunks.js`.

| Técnica | O que faz |
| --- | --- |
| Mundo em blocos de 32 m | Blocos além da neblina saem da cena |
| Recorte pela câmera (_frustum culling_) | O que está fora da tela não é desenhado |
| Nível de detalhe (_LOD_) | Mato, pedrinha, lixo e rachadura só aparecem até 24 m |
| Junção de peças (_bake_) e instâncias | Muitas peças iguais ou paradas viram um desenho só |
| Colisão por células de 8 m | Testa só os sólidos em volta, não os do mapa inteiro |

A neblina fecha em 42 m, e é ela que esconde o liga e desliga dos blocos.

## Antes e depois (mapa de 160 m)

| Medida | Beta 0.17 | Beta 0.18 |
| --- | --- | --- |
| Triângulos por quadro | 170 a 190 mil | 57 a 76 mil |
| Chamadas de desenho | 67 a 121 | 95 a 149 |
| Lógica do jogo por quadro | 1,0 ms | 0,14 ms |
| Montagem do mapa | 1,5 s | 1,5 s |

As chamadas de desenho subiram um pouco porque o cenário agora é dividido em blocos. Continuam
baixas, e em troca vêm menos da metade dos triângulos.

## Até onde dá pra crescer

Mapas de teste com a mesma densidade de vegetação e uma casa extra a cada 32 m na área nova.

| Lado do mapa | Triângulos | Chamadas | Montagem | Save |
| --- | --- | --- | --- | --- |
| 160 m | 57 a 76 mil | 95 a 149 | 1,5 s | 62 KB |
| **320 m** | 66 a 116 mil | 91 a 172 | **3,1 s** | 123 KB |
| 400 m | 49 a 80 mil | 90 a 149 | 5,1 s | 210 KB |
| 480 m | 47 a 82 mil | 90 a 149 | 7,6 s | 294 KB |

O custo por quadro fica quase igual em qualquer tamanho. O que cresce é o tempo pra montar o mapa e
o tamanho do save, e um celular médio pode levar de 2 a 3 vezes o tempo do computador (estimativa).
Por isso o teto recomendado é 320 m.

## Como foi medido

Chromium sem tela, com renderização por software, janela de 844 × 390, em 5 pontos do mapa.
Triângulos e chamadas vêm de `renderer.info`. Os tempos servem pra comparar versões, não pra prever
FPS.

## Beta 0.19 já em 320 m

Com o conteúdo de verdade: 66 a 119 mil triângulos, 94 a 178 chamadas, 3,4 s de montagem e save de
114 KB (computador).

No celular, a beta 0.18 rodou lisa, com um engasgo no começo. Por isso a 0.19 mostra um aviso
enquanto monta o mapa e prepara os materiais antes do primeiro quadro (`R.compile`).

## Memória no celular (correção da beta 0.20)

O mapa de 320 m travava e deixava a tela preta em celular. A causa mais provável era memória: os
modelos juntados ocupavam cerca de 190 MB. Agora cada modelo é guardado indexado, sem vértice
repetido, com normal em 8 bits e cor em 8 bits: **37 MB** de geometria e a memória do JavaScript caiu
de 253 para cerca de 125 MB. Se ainda assim o aparelho derrubar o desenho, o jogo salva e mostra um
botão pra voltar.

## Opções de gráfico

| Opção | O que alivia |
| --- | --- |
| Sombras | O segundo desenho da cena, usado pra calcular a sombra |
| Mato e sujeira | Os detalhes miúdos perto do personagem |
| Distância de visão | Neblina mais perto, menos blocos ligados |
| Nitidez | Menos pixels na tela |

## Se precisar de mais mapa

1. Montar os blocos aos poucos, enquanto o jogador anda (_streaming_).
2. Salvar só o que mudou nos móveis, em vez de todos.
3. Separar o mundo em mapas (bairro, roça, cidade grande), que é o plano do [ROADMAP](../ROADMAP.md).

## Cuidados ao programar

- Objeto do cenário que for **removido ou movido** durante o jogo precisa ficar fora dos blocos (veja
  a lista `keep` em `chunkify()`).
- Sólido que mudar de lugar precisa chamar `solidsMoved()`.
- Todos os scripts dividem o mesmo escopo: evite nomes genéricos de função. Um `show()` repetido
  chegou a desligar o recorte inteiro sem dar erro.
