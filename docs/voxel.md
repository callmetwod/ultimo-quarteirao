# Teste de voxel (branch `voxel`)

Abrir `public/voxel.html`. Não está no jogo, só compara.

- Personagens: o de hoje × esculpido em cubos de 3,3 cm, nas mesmas juntas (o andar é o do jogo).
- Mundo: liso, tudo em cubos de 10 cm (faces iguais juntas) ou misto.

Triângulos medidos na cena de teste (sem contar sombra):

| | liso / hoje | misto | tudo em cubos |
|---|---|---|---|
| cenário | 2,5 mil | 4,3 mil | 7,3 mil |

Boneco de hoje: cerca de 1 mil. Boneco voxel: 10 a 14 mil (o custo está aqui).
Sem otimizar, o cenário em cubos passaria de 1 milhão.

Antes de levar pro jogo: boneco simples para zumbi longe, reaproveitar a malha entre zumbis e medir no celular.
