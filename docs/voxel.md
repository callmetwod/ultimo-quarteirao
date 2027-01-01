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

| cena, em cubos         | otimizado | sem otimizar |
| ---------------------- | --------- | ------------ |
| 9 quadras, 20 zumbis   | 52 fps    | não medido   |
| 9 quadras, 120 zumbis  | 44 fps    | 24 fps       |
| 25 quadras, 120 zumbis | 40 fps    | 26 fps       |

## O boneco escolhido

**O voxel com barba (`voxPerson`)**, o dos botões "De hoje / Sem barba / Com barba". O David voltou pra ele
depois de ver o detalhado, os quatro desenhos e a pegada sombria: todos descartados (ficam no histórico).
Na jaqueta: tronco reto, cinto dando a volta e alças pintadas no peito.

## Estudo no nível das referências (`voxel-ref.html`)

Três bonecos lado a lado (David, mecânica, zumbi) em voxel fino, ~64 cubos de altura, com oclusão por vértice e
sombra suave, seguindo as referências que o David mandou em 01/01/2027. É só estudo: não está no jogo.

- Custo: ~53 mil triângulos os três (com pedestal), perto de 10x o `voxPerson` (~1,7 mil cada).
- Falta, se for aprovado: separar nas juntas pra animar, assar a textura (`Baker`) pra cortar triângulos e ter
  uma versão simples pra horda e pra longe.

### A mecânica medida na referência (`voxel-mec.html`)

O David achou os três bonecos infantis e pediu foco só na mecânica. Ela foi refeita com ~130 cubos de altura,
modelada em coordenadas de pixel da própria referência, em três versões (fiel, adulta, dura). ~75 mil
triângulos com o pedestal: serve pra estudo e close, ainda não pro jogo. Descartada pelo David no mesmo dia (voxel demais): o boneco continua sendo o `voxPerson`.

### Mecânica na resolução do jogo (`voxel-mec32.html`)

~48 cubos de altura (o mesmo do `voxPerson`), medida na frente e no perfil da referência "32³" do David, nas
mesmas cinco vistas. Assada em textura daria ~1,7 mil triângulos (estimativa pela junção de faces). Conclusão
do teste: o que faltava era modelagem medida em referência, não mais voxels. Ainda não anima nem está no jogo.

### Dez bonecos originais (`voxel-elenco.html`)

Depois de ver a mecânica copiada (corpo bom, rosto quadrado), o David pediu modelos próprios para ir guiando.
`voxelizar()` descreve cada um em formas redondas e gera em três níveis (0,7 / 1 / 1,35): rosto oval com
queixo afinando, sem sombra dura no rosto. Estimativa de 1 a 3 mil triângulos assados. Esperando a escolha.

### Um personagem em 20 construções (`voxel-var20.html`)

Os dez bonecos foram recusados: eram personagens diferentes, quando o pedido era variar o mesmo, e tinham
cara de brinquedo. Referência nova: SurrounDead (que é low poly da Synty, não voxel). O que foi trazido dele:
proporção de adulto (~7 cabeças), olho sem branco, cor apagada, luz lateral, sem base. As variações mudam
tamanho e formato do cubo, detalhe, porte e pintura; 17 e 18 são blocos lisos (não são voxel), 19 é misto.

### Você e o zumbi (itens 21 e 22 do `voxel-var20.html`)

O David escolheu a mistura do 7 (micro voxel, cubo de 0,62) com o 20 (sombrio surrado), com sujeira mais
leve. O zumbi usa o mesmo esqueleto: corcunda, cabeça caída, um braço esticado, um pé sem bota. Parados,
ainda sem animação e fora do jogo.
