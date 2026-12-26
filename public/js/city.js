'use strict';
// O resto da cidade: a faixa de fora do bairro antigo, com centro, vila, roça e baixada.
// Tudo que entra aqui é acrescentado no fim das listas, pra partida salva continuar valendo.

const AVENIDAS = 62; // as quatro avenidas novas ficam em ±62
/* casas: [x0, z0, cor, frente, planta, espelhada, estilo, muro] */
const CITY_HOMES = [
  // centro, lado de baixo da Av. Central
  [-44, -58, 0xc9b48a, 'n', 'A', false, 'plaster', 0],
  [-28, -58, 0x8aa49a, 'n', 'B', true, 'brick', 0],
  // vila (leste)
  [49, -32, 0xa85c38, 's', 'B', false, 'brick', 1],
  [66, -32, 0x6f93b0, 's', 'A', true, 'plaster', 0],
  [49, -8 - 6, 0xd0ab55, 'n', 'A', false, 'plaster', 1],
  [66, -14, 0x8b7fa8, 'n', 'B', false, 'plaster', 1],
  [49, 14, 0x8fae78, 's', 'A', true, 'plaster', 0],
  [66, 14, 0xc4817a, 's', 'B', true, 'brick', 1],
  [66, 42, 0xd3c9b0, 'n', 'A', false, 'plaster', 1],
  // roça (oeste)
  [-77, -36, 0xd3c9b0, 's', 'A', false, 'wood', 0],
  [-77, 40, 0x6f9a8c, 'n', 'B', false, 'wood', 0],
  // baixada (sul)
  [-48, 50, 0xb98a84, 's', 'A', false, 'brick', 1],
  [-28, 50, 0x97ad85, 's', 'B', true, 'plaster', 1],
  [10, 50, 0xc2a664, 's', 'A', true, 'plaster', 1],
  [-44, 67, 0x8298ac, 'n', 'B', false, 'plaster', 0],
  [-14, 67, 0xa85c38, 'n', 'A', false, 'brick', 0],
  [30, 67, 0x9a90ae, 'n', 'B', true, 'plaster', 0],
];
/* prédios de um cômodo: comércio e serviço */
const CITY_SHOPS = [
  {
    name: 'Padaria',
    sign: 'PADARIA PÃO QUENTE',
    tone: '#8a5a22',
    at: [-48, -76, 9, 8],
    col: 0xc2a664,
    door: ['4,7'],
    win: ['1,7', '7,7', '0,3', '8,3'],
    style: 'plaster',
    stuff: [
      ['prateleira', -46, -75, 0, ['barra']],
      ['prateleira', -44, -75, 0],
      ['cozinha', -42, -75, 0, ['arroz', 'feijao']],
      ['geladeira', -47, -71, Math.PI / 2, ['refri', 'agua']],
    ],
  },
  {
    name: 'Mercadão',
    sign: 'MERCADÃO CENTRAL',
    tone: '#2f6b45',
    at: [-27, -77, 15, 10],
    col: 0x8aa49a,
    door: ['6,9', '7,9'],
    win: ['2,9', '4,9', '10,9', '12,9', '0,4', '14,4', '4,0', '10,0'],
    style: 'plaster',
    stuff: [
      ['prateleira', -25, -75, 0],
      ['prateleira', -23, -75, 0],
      ['prateleira', -21, -75, 0],
      ['prateleira', -19, -75, 0],
      ['prateleira', -17, -75, 0],
      ['prateleira', -23, -72, 0],
      ['prateleira', -17, -72, 0],
      ['geladeira', -15, -75, 0, ['agua', 'refri']],
    ],
  },
  {
    name: 'Material',
    sign: 'MATERIAIS DE CONSTRUÇÃO',
    tone: '#8a3b2f',
    at: [8, -76, 13, 9],
    col: 0xb8a47e,
    door: ['5,8', '6,8'],
    win: ['2,8', '10,8', '0,4', '12,4'],
    style: 'brick',
    stuff: [
      ['ferramentas', 10, -75, 0, ['martelo', 'pregos']],
      ['ferramentas', 12, -75, 0, ['pregos']],
      ['ferramentas', 14, -75, 0],
      ['prateleira', 17, -75, 0, ['pregos']],
      ['prateleira', 19, -75, 0],
    ],
  },
  {
    name: 'Lotérica',
    sign: 'LOTÉRICA SORTE GRANDE',
    tone: '#2a4a8a',
    at: [36, -74, 8, 7],
    col: 0x8298ac,
    door: ['3,6'],
    win: ['1,6', '6,6', '0,3'],
    style: 'plaster',
    stuff: [
      ['comoda', 38, -73, 0, ['isqueiro']],
      ['estante', 41, -73, 0],
    ],
  },
  {
    name: 'Posto de Saúde',
    sign: 'UBS · POSTO DE SAÚDE',
    tone: '#1d6a6a',
    at: [7, -58, 12, 9],
    col: 0xd3c9b0,
    door: ['5,0', '6,0'],
    win: ['2,0', '9,0', '0,4', '11,4', '4,8'],
    style: 'plaster',
    stuff: [
      ['farmacia', 9, -51, Math.PI, ['atadura', 'kit']],
      ['farmacia', 11, -51, Math.PI, ['atadura']],
      ['farmacia', 13, -51, Math.PI],
      ['armario', 16, -51, Math.PI],
      ['sofa', 8, -54, Math.PI / 2],
    ],
  },
  {
    name: 'Roça',
    sign: 'AGROPECUÁRIA BOA TERRA',
    tone: '#4a5a2a',
    at: [-77, -18, 10, 8],
    col: 0x8a5038,
    door: ['4,7', '5,7'],
    win: ['1,7', '8,7', '0,3', '9,3'],
    style: 'brick',
    stuff: [
      ['ferramentas', -75, -17, 0, ['martelo']],
      ['ferramentas', -73, -17, 0, ['pregos']],
      ['prateleira', -70, -17, 0, ['feijao']],
    ],
  },
  {
    name: 'Borracharia',
    sign: 'BORRACHARIA DO LAÉRCIO',
    tone: '#3a3a3a',
    at: [30, 50, 9, 8],
    col: 0x60665a,
    door: ['4,7'],
    win: ['1,7', '7,7', '0,3', '8,3'],
    style: 'wood',
    stuff: [
      ['ferramentas', 32, 51, 0, ['isqueiro']],
      ['prateleira', 35, 51, 0],
    ],
  },
];
/* a ordem de HOUSES é a dos telhados e do mapa lembrado: só acrescentar no fim */
for (const [x0, z0] of CITY_HOMES)
  HOUSES.push({ x0, x1: x0 + HOME_W - 1, z0, z1: z0 + HOME_D - 1 });
for (const s of CITY_SHOPS) {
  const [x0, z0, w, d] = s.at;
  HOUSES.push({ x0, x1: x0 + w - 1, z0, z1: z0 + d - 1, name: s.name });
}
/* terrenos murados, com o portão na frente da porta */
for (const [x0, z0, , front, , mirror, , muro] of CITY_HOMES)
  if (muro)
    LOTS.push([x0 - 2, x0 + HOME_W + 1, z0 - 2, z0 + HOME_D + 1, front, x0 + (mirror ? 7 : 4)]);
/* praça e lavoura: ali não nasce árvore solta */
const CLEARINGS = [
  [22, 46, -59, -44],
  [-79, -66, 6, 30],
];
for (let a = -CORE, i = 0; a < CORE; a += 16, i++) {
  STREETS.push(['n' + i, a, -AVENIDAS, a + 16, -AVENIDAS]);
  STREETS.push(['u' + i, a, AVENIDAS, a + 16, AVENIDAS]);
  STREETS.push(['o' + i, -AVENIDAS, a, -AVENIDAS, a + 16]);
  STREETS.push(['l' + i, AVENIDAS, a, AVENIDAS, a + 16]);
}
/* o que o bairro antigo já desenhava até a borda agora precisa ir além dela */
for (let a = -CORE, i = 0; a < CORE; a += 12, i++) {
  if (a >= -48 && a + 12 <= 48) continue;
  STREETS.push(['xv' + i, 0, a, 0, Math.min(CORE, a + 12)]);
  STREETS.push(['xh' + i, a, 2, Math.min(CORE, a + 12), 2]);
  STREETS.push(['xs' + i, a, SOUTH, Math.min(CORE, a + 12), SOUTH]);
}
/* além do bairro original: as mesmas ruas e avenidas seguem até a borda */
for (let a = CORE, i = 0; a < N; a += 16, i++)
  for (const [k, from] of [
    ['+', a],
    ['-', -a - 16],
  ]) {
    const to = from + 16;
    STREETS.push(['yv' + k + i, 0, from, 0, to]);
    STREETS.push(['yh' + k + i, from, 2, to, 2]);
    STREETS.push(['ys' + k + i, from, SOUTH, to, SOUTH]);
    for (const s of [-AVENIDAS, AVENIDAS]) {
      STREETS.push(['yav' + k + s + i, s, from, s, to]);
      STREETS.push(['yah' + k + s + i, from, s, to, s]);
    }
  }

function avenues() {
  for (const s of [-AVENIDAS, AVENIDAS]) {
    box(2 * N, 0.02, 3.4, 0x2e3033, 0, 0.011, s);
    box(3.4, 0.02, 2 * N, 0x2e3033, s, 0.012, 0);
    for (let i = -N + 1; i < N; i += 3) {
      box(1.3, 0.006, 0.14, 0x9c8c52, i, 0.027, s).castShadow = false;
      box(0.14, 0.006, 1.3, 0x9c8c52, s, 0.028, i).castShadow = false;
    }
  }
}

function square() {
  box(23, 0.04, 14, 0x8d877a, 34, 0.012, -52);
  church(36, -52);
  const g = new THREE.Group();
  for (const [x, z] of [
    [24.5, -57],
    [24.5, -47],
    [44, -57],
    [44, -47],
  ]) {
    put(g, 1.5, 0.1, 0.45, 0x8a6a45, x, 0.45, z);
    put(g, 1.5, 0.4, 0.08, 0x8a6a45, x, 0.72, z - 0.22);
    for (const d of [-0.6, 0.6]) put(g, 0.1, 0.45, 0.4, 0x55585c, x + d, 0.22, z);
    aabb(x, z, 1.5, 0.5, {});
  }
  bake(g);
  S.add(g);
  for (const [x, z] of [
    [23.5, -52],
    [45, -52],
  ])
    tree(x, z);
}

/* milharal: dá pra atravessar, mas não dá pra ver o que tem dentro */
function cornField(x0 = -78, x1 = -67, z0 = 8, z1 = 28) {
  const g = new THREE.Group();
  for (let x = x0; x <= x1; x += 1.6)
    for (let z = z0; z <= z1; z += 1.1) {
      const h = 1.2 + speck(x, z, 2) * 0.5;
      put(g, 0.07, h, 0.07, 0x6d7a3a, x, h / 2, z);
      for (const s of [-1, 1])
        put(g, 0.42, 0.04, 0.12, 0x87903f, x + s * 0.2, h * (0.55 + s * 0.12), z);
      put(g, 0.1, 0.26, 0.1, 0xc9a93e, x + 0.08, h * 0.72, z);
    }
  bake(g);
  S.add(g);
}

/* em etapas (yield) pro carregamento não travar o toque */
function* buildCity() {
  avenues();
  let n = 0;
  for (const [x0, z0, col, front, plan, mirror, style] of CITY_HOMES) {
    home(x0, z0, col, front, plan, mirror, style);
    if (++n % 3 == 0) yield;
  }
  for (const s of CITY_SHOPS) {
    const [x0, z0, w, d] = s.at,
      south = +s.door[0].split(',')[1] > 0;
    house(x0, z0, w, d, s.col, s.door, s.win, s.style, true);
    signBoard(
      s.sign,
      s.tone,
      x0 + (w - 1) / 2,
      2.48,
      south ? z0 + d - 0.38 : z0 - 0.62,
      south ? 0 : Math.PI,
    );
    for (const [kind, x, z, face, must] of s.stuff)
      furniture(kind, x, z, face, must, kind == 'geladeira');
    yield;
  }
  square();
  yield;
  cornField();
  for (let i = 0; i < 16; i++) dropItem(mk('tabua'), 22.5, -70);
  dropItem(mk('galao'), 40, 56);
  dropItem(mk('galao'), -68, -9);
  dropItem(mk('pedecabra'), 21, -68);
  for (const [x, z, c, t] of [
    [-9, -63, 0x8a3a2e, 'fusca'],
    [42, -61, 0x50565c, 'picape'],
    [63, -44, 0x3f7a68, 'kombi'],
    [61, 26, 0x9a4a34, 'sedan'],
    [-61, 12, 0x6a6f4a, 'picape'],
    [-34, 63, 0x3d6a8a, 'sedan'],
    [52, 61, 0xb09a4a, 'fusca'],
    [-2, 68, 0x39506a, 'kombi'],
  ])
    car(x, z, c, t);
  for (let i = 0; i < 260; i++) {
    if (i % 100 == 99) yield;
    const x = Math.round(fix(2 - CORE, CORE - 2)),
      z = Math.round(fix(2 - CORE, CORE - 2));
    if (Math.max(Math.abs(x), Math.abs(z)) < 47 || onRoad(x, z) || indoors(x, z, 2)) continue;
    tree(x, z);
  }
}

/* igreja da praça */
const CAL = 0xeee8da,
  TELHA = [0x9a4a32, 0x8c4230, 0xa8563a, 0x7e3e2e];
function church(cx, cz) {
  const g = new THREE.Group(),
    blue = 0x2f5a8a,
    stone = 0x8d877a;
  g.position.set(cx, 0, cz);
  put(g, 7.2, 4.2, 6.4, CAL, 0, 2.1, 0); // nave
  put(g, 7.34, 0.45, 6.54, stone, 0, 0.22, 0);
  // torre única ao lado da fachada
  put(g, 2.3, 6.2, 2.3, CAL, -4.6, 3.1, 2.1);
  put(g, 2.44, 0.2, 2.44, stone, -4.6, 6.25, 2.1);
  put(g, 2.44, 0.45, 2.44, stone, -4.6, 0.22, 2.1);
  for (const s of [-1, 1]) put(g, 0.6, 0.85, 0.08, 0x1d2126, -4.6, 5.3, 2.1 + s * 1.17);
  put(g, 0.3, 0.42, 0.3, 0x8a6a2a, -4.6, 5.15, 3.25); // sino
  for (let i = 0; i < 4; i++)
    put(g, 2.3 - i * 0.55, 0.3, 2.3 - i * 0.55, TELHA[i % 2], -4.6, 6.5 + i * 0.28, 2.1);
  // frontão em degraus, cruz no alto
  for (let i = 0; i < 4; i++) put(g, 7.2 - i * 1.8, 0.42, 0.35, CAL, 0, 4.4 + i * 0.4, 3.05);
  for (const s of [-1, 1]) put(g, 0.3, 4.2, 0.12, stone, s * 3.45, 2.1, 3.22);
  put(g, 0.12, 0.9, 0.12, 0x3a3a3a, 0, 6.35, 3.05);
  put(g, 0.5, 0.12, 0.12, 0x3a3a3a, 0, 6.5, 3.05);
  // porta grande e janelas do coro
  put(g, 1.9, 2.75, 0.08, blue, 0, 1.37, 3.23);
  put(g, 1.55, 2.5, 0.1, shade(blue, 0.7), 0, 1.26, 3.25);
  put(g, 0.05, 2.5, 0.12, blue, 0, 1.26, 3.27);
  for (const x of [-2.1, 2.1]) {
    put(g, 1.0, 1.25, 0.08, blue, x, 3.15, 3.23);
    put(g, 0.76, 1.0, 0.1, 0x2b3138, x, 3.15, 3.25);
  }
  bake(g);
  S.add(g);
  aabb(cx, cz, 7.2, 6.4, { sight: true, wall: true });
  aabb(cx - 4.6, cz + 2.1, 2.3, 2.3, { sight: true, wall: true });
  roof({ x0: cx - 3.6, x1: cx + 3.6, z0: cz - 3.2, z1: cz + 2.7 }, TELHA[0], false);
  roofs[roofs.length - 1].g.position.y = 4.2;
  roofs.pop(); // telhado da igreja não some
}
