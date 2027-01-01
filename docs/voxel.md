# Teste de voxel (branch `voxel`)

Abrir `public/voxel.html`. Não está no jogo.

- **Teu boneco:** o de hoje × três versões (fiel, cubo fino, cabeção), nas mesmas juntas do jogo.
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
