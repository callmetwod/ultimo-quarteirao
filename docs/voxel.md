# Teste de voxel (branch `voxel`)

Abrir `public/voxel.html`. Não está no jogo.

- **Teu boneco:** o de hoje × três versões (sem barba, com barba, camiseta), com o rosto esculpido como o do zumbi, nas mesmas juntas do jogo.
- **Cena:** mundo liso, em cubos de 10 cm ou misto.
- **Teste pesado:** 1, 9 ou 25 quadras e até 120 zumbis, com e sem otimização.

## O que a otimização faz

1. Só as faces que aparecem.
2. Junta faces vizinhas mesmo com cores diferentes; cubos, sombra de canto e tom vão numa textura.
3. Boneco numa malha só com esqueleto (um desenho em vez de uns quinze).
4. Zumbis dividem a mesma malha.
5. Zumbi longe usa o boneco simples.
6. Cada quadra é uma peça; fora da tela não é desenhada.

## Ainda falta

Montar quadras em segundo plano (Web Worker), ferramentas e roupas trocáveis no boneco de malha única,
interiores e portas em cubos, medir memória e tempo de carregamento no celular.

## Fontes

- Textura com faces juntas: https://0fps.net/2013/07
- Junção de faces e atlas (Veloren): https://docs.veloren.net/src/veloren_voxygen/mesh/greedy.rs.html

## Medido no celular do David (01/01/2027, tela limitada a 60 fps)

| cena, em cubos | otimizado | sem otimizar |
|---|---|---|
| 9 quadras, 20 zumbis | 52 fps | não medido |
| 9 quadras, 120 zumbis | 44 fps | 24 fps |
| 25 quadras, 120 zumbis | 40 fps | 26 fps |

## Personagem detalhado (`js/voxel-det.js`)

Proporção de gente, cubo de 1,7 cm, peças em "tubos" e bolas, cabelo em mechas.
6,8 mil triângulos (o voxel anterior: 1,7 mil). Só o jogador; zumbis seguem no estilo de 3,3 cm.
Falta: ferramentas na mão, troca de roupa e mochila, vizinhos e zumbis nesse estilo.
