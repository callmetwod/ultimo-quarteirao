'use strict';
// Área nova do mapa (fora do quadrado de 160 m): bairro novo, vila do leste, roça e a venda.
// Tudo entra no fim das listas, pra partida salva continuar valendo.

/* casas novas: [x0, z0, cor, frente, planta, espelhada, estilo, muro] */
const OUTER_HOMES = [
  // Rua Nova (norte), dos dois lados
  [-52, -126, 0xc9b48a, 's', 'A', false, 'plaster', 1],
  [-34, -126, 0x8aa49a, 's', 'B', true, 'brick', 0],
  [-18, -126, 0xc4817a, 's', 'A', true, 'plaster', 1],
  [8, -126, 0x8298ac, 's', 'B', false, 'plaster', 0],
  [26, -126, 0xd0ab55, 's', 'A', false, 'brick', 1],
  [44, -126, 0x97ad85, 's', 'B', true, 'plaster', 0],
  [-40, -106, 0xb98a84, 'n', 'B', false, 'plaster', 0],
  [-18, -106, 0x9a90ae, 'n', 'A', false, 'plaster', 1],
  [12, -106, 0xa85c38, 'n', 'A', true, 'brick', 0],
  [34, -106, 0xd3c9b0, 'n', 'B', true, 'plaster', 1],
  // Rua de Baixo Nova (sul)
  [-52, 99, 0x6f93b0, 's', 'B', false, 'plaster', 0],
  [-32, 99, 0xc2a664, 's', 'A', true, 'brick', 1],
  [10, 99, 0x8fae78, 's', 'A', false, 'plaster', 1],
  [30, 99, 0xc4817a, 's', 'B', true, 'plaster', 0],
  [-44, 118, 0xd3c9b0, 'n', 'A', false, 'brick', 0],
  [-18, 118, 0x8b7fa8, 'n', 'B', true, 'plaster', 1],
  [20, 118, 0xa85c38, 'n', 'A', true, 'plaster', 0],
  // vila do leste, ao longo da Av. Central
  [90, -12, 0x8298ac, 's', 'A', false, 'plaster', 1],
  [124, -12, 0xc9b48a, 's', 'B', false, 'brick', 0],
  [140, -12, 0x97ad85, 's', 'A', true, 'plaster', 1],
  [90, 7, 0xb98a84, 'n', 'B', true, 'plaster', 0],
  [124, 7, 0xd0ab55, 'n', 'A', false, 'brick', 1],
  [92, 70, 0x9a90ae, 'n', 'A', true, 'plaster', 0],
  [126, -70, 0x6f9a8c, 's', 'B', false, 'brick', 0],
  // sítios da roça (oeste)
  [-106, -52, 0xd3c9b0, 's', 'A', false, 'wood', 0],
  [-146, -62, 0x6f9a8c, 's', 'B', true, 'wood', 0],
  [-146, -13, 0xa8904f, 's', 'A', true, 'wood', 0],
  [-104, 44, 0x8a6a52, 'n', 'B', false, 'wood', 0],
  [-146, 72, 0xc9b48a, 'n', 'A', false, 'wood', 0],
  [-102, 90, 0x8aa49a, 's', 'B', true, 'wood', 0],
];
const OUTER_SHOPS = [
  {
    name: 'Venda do Seu Bento',
    sign: 'VENDA DO SEU BENTO',
    tone: '#6a3a22',
    at: [-101, -11, 11, 8],
    col: 0xb8a47e,
    door: ['5,7'],
    win: ['2,7', '8,7', '0,3', '10,3'],
    style: 'wood',
    stuff: [
      ['prateleira', -99, -10, 0, ['arroz']],
      ['prateleira', -97, -10, 0, ['feijao']],
      ['prateleira', -95, -10, 0, ['barra']],
      ['geladeira', -93, -10, 0, ['agua', 'refri']],
      ['ferramentas', -100, -6, Math.PI / 2, ['isqueiro']],
    ],
  },
  {
    name: 'Celeiro',
    sign: 'CELEIRO SÃO JOSÉ',
    tone: '#4a5a2a',
    at: [-138, 42, 10, 8],
    col: 0x8a5038,
    door: ['4,7', '5,7'],
    win: ['1,7', '8,7', '0,3', '9,3'],
    style: 'wood',
    stuff: [
      ['ferramentas', -136, 43, 0, ['martelo', 'pregos']],
      ['ferramentas', -134, 43, 0],
      ['prateleira', -131, 43, 0, ['feijao']],
    ],
  },
  {
    name: 'Mercadinho',
    sign: 'MERCADINHO DOIS IRMÃOS',
    tone: '#2f6b45',
    at: [70, -126, 12, 9],
    col: 0x8aa49a,
    door: ['5,8', '6,8'],
    win: ['2,8', '9,8', '0,4', '11,4'],
    style: 'plaster',
    stuff: [
      ['prateleira', 72, -125, 0],
      ['prateleira', 74, -125, 0, ['arroz']],
      ['prateleira', 76, -125, 0],
      ['geladeira', 79, -125, 0, ['agua', 'refri']],
    ],
  },
  {
    name: 'Drogaria',
    sign: 'DROGARIA POPULAR',
    tone: '#1d6a6a',
    at: [70, 100, 10, 8],
    col: 0xd3c9b0,
    door: ['4,7'],
    win: ['1,7', '7,7', '0,3', '9,3'],
    style: 'plaster',
    stuff: [
      ['farmacia', 72, 101, 0, ['atadura']],
      ['farmacia', 74, 101, 0, ['kit']],
      ['armario', 77, 101, 0],
    ],
  },
];
/* milharais da roça: [x0, x1, z0, z1] */
const FIELDS = [
  [-146, -126, 10, 30],
  [-108, -88, -94, -70],
  [-150, -126, 96, 116],
  [-104, -88, 14, 28],
];

for (const [x0, z0] of OUTER_HOMES)
  HOUSES.push({ x0, x1: x0 + HOME_W - 1, z0, z1: z0 + HOME_D - 1 });
for (const s of OUTER_SHOPS) {
  const [x0, z0, w, d] = s.at;
  HOUSES.push({ x0, x1: x0 + w - 1, z0, z1: z0 + d - 1, name: s.name });
}
for (const [x0, z0, , front, , mirror, , muro] of OUTER_HOMES)
  if (muro)
    LOTS.push([x0 - 2, x0 + HOME_W + 1, z0 - 2, z0 + HOME_D + 1, front, x0 + (mirror ? 7 : 4)]);
for (const f of FIELDS) CLEARINGS.push(f);

/* ruas da área nova no mapa lembrado */
for (let a = -N, i = 0; a < N; a += 16, i++) {
  const b = Math.min(N, a + 16);
  STREETS.push(['rn' + i, a, -RUA_NOVA, b, -RUA_NOVA]);
  STREETS.push(['rs' + i, a, RUA_NOVA, b, RUA_NOVA]);
  STREETS.push(['ro' + i, -ESTRADA, a, -ESTRADA, b]);
  STREETS.push(['rl' + i, ESTRADA, a, ESTRADA, b]);
}

function outerRoads() {
  for (const s of [-RUA_NOVA, RUA_NOVA]) box(2 * N, 0.02, 3.2, 0x2e3033, 0, 0.013, s);
  box(3.2, 0.02, 2 * N, 0x2e3033, ESTRADA, 0.014, 0);
  box(3.4, 0.02, 2 * N, 0x6b5440, -ESTRADA, 0.015, 0); // estrada de terra da roça
}

/* em etapas (yield) pro carregamento não travar o toque */
function* buildOuter() {
  outerRoads();
  let n = 0;
  for (const [x0, z0, col, front, plan, mirror, style] of OUTER_HOMES) {
    home(x0, z0, col, front, plan, mirror, style);
    if (++n % 3 == 0) yield;
  }
  for (const s of OUTER_SHOPS) {
    const [x0, z0, w, d] = s.at;
    house(x0, z0, w, d, s.col, s.door, s.win, s.style, true);
    signBoard(s.sign, s.tone, x0 + (w - 1) / 2, 2.48, z0 + d - 0.38, 0);
    for (const [kind, x, z, face, must] of s.stuff)
      furniture(kind, x, z, face, must, kind == 'geladeira');
    yield;
  }
  for (const [x0, x1, z0, z1] of FIELDS) cornField(x0 + 1, x1 - 1, z0 + 1, z1 - 1);
  yield;
  yield;
  for (let i = 0; i < 10; i++) dropItem(mk('tabua'), -133, 52);
  dropItem(mk('galao'), -92, -1);
  dropItem(mk('galao'), -130, 50);
  dropItem(mk('pedecabra'), -128, 50);
  for (const [x, z, c, t] of [
    [-90, -1, 0x8a3a2e, 'picape'],
    [-116, 36, 0x6a6f4a, 'picape'],
    [70, -110, 0x3d6a8a, 'fusca'],
    [-8, 114, 0x9a4a34, 'sedan'],
    [114, 40, 0x3f7a68, 'kombi'],
    [104, -1, 0xb09a4a, 'fusca'],
  ])
    car(x, z, c, t);
  // mato mais fechado na roça, árvores soltas no resto
  for (let i = 0; i < 1100; i++) {
    if (i % 100 == 99) yield;
    const west = i < 450,
      x = Math.round(fix(2 - N, west ? -CORE : N - 2)),
      z = Math.round(fix(2 - N, N - 2));
    if (Math.max(Math.abs(x), Math.abs(z)) <= CORE || onRoad(x, z) || indoors(x, z, 2)) continue;
    tree(x, z);
  }
}
