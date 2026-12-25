'use strict';
// Mapa, casas, móveis e loot

const N = 48;
let furnitureCount = 0,
  solids = [],
  conts = [],
  doors = [],
  drops = [],
  zombies = [];
function solid(o) {
  solids.push(o);
  return o;
}
const aabb = (x, z, w, d, extra) => solid(Object.assign({ x, z, hw: w / 2, hd: d / 2 }, extra));

function opening(x, z, horiz, type, col, out, gate, side, barred) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  if (!horiz) g.rotation.y = Math.PI / 2;
  S.add(g);
  const o = {
    x,
    z,
    hw: 0.5,
    hd: 0.5,
    type,
    g,
    planks: 0,
    open: false,
    broken: false,
    hp: type == 'door' ? 90 : 35,
    sight: type == 'window',
    out,
    gate,
    side,
    barred,
  };
  if (gate) gateModel(o);
  else if (type == 'door') doorModel(o, col);
  else windowModel(o, col);
  solid(o);
  doors.push(o);
}

/* casas e comércios com grade nas janelas (índice em HOUSES) */
const BARRED = [1, 5, 6, 12, 14, 16];
const PAINT = [0xded4bc, 0xc9dcd3, 0xe8d3bd, 0xd5d8c4, 0xd9ccd8];
/* style: 'wood' (tábuas), 'brick' (tijolo) ou 'plaster' (reboco) */
function house(x0, z0, w, d, col, doorAt, windows, style = 'wood', tiles = false) {
  const shell = new THREE.Group(),
    n = houseAt(x0, z0),
    shop = !!HOUSES[n].name,
    paint = shop ? 0xd8d8d0 : PAINT[n % PAINT.length],
    cx = x0 + (w - 1) / 2,
    cz = z0 + (d - 1) / 2,
    doubles = [];
  floorBoards(shell, x0, z0, w, d, tiles === true ? 'frio' : tiles);
  // forro e lâmpada no teto
  put(shell, w - 1, 0.05, d - 1, 0xc9c3b2, cx, WH - 0.01, cz);
  for (let i = x0 + 1.5; i < x0 + w - 2; i += 1.5) put(shell, 0.07, 0.04, d - 1, 0x9a8f7a, i, WH - 0.05, cz);
  put(shell, 0.03, 0.22, 0.03, 0x2a2d31, cx, WH - 0.13, cz);
  put(shell, 0.14, 0.14, 0.14, 0xf2e6b0, cx, WH - 0.29, cz);
  for (let i = 0; i < w; i++)
    for (let j = 0; j < d; j++) {
      if (!(i == 0 || j == 0 || i == w - 1 || j == d - 1)) continue;
      const k = i + ',' + j,
        x = x0 + i,
        z = z0 + j,
        horiz = j == 0 || j == d - 1;
      if (doorAt.includes(k)) {
        const side = doorAt.includes(i + 1 + ',' + j) ? 1 : doorAt.includes(i - 1 + ',' + j) ? -1 : 0;
        opening(x, z, horiz, 'door', col, 0, false, side);
        if (side) doubles.push(doors[doors.length - 1]);
      } else if (windows.includes(k))
        opening(x, z, horiz, 'window', col, horiz ? (j ? 1 : -1) : i ? 1 : -1, false, 0, BARRED.includes(n));
      else {
        const out = [];
        if (i == 0) out.push([-1, 0]);
        if (i == w - 1) out.push([1, 0]);
        if (j == 0) out.push([0, -1]);
        if (j == d - 1) out.push([0, 1]);
        const inn = [],
          corner = out.length > 1;
        if (!corner) {
          if (i == 0) inn.push([1, 0]);
          if (i == w - 1) inn.push([-1, 0]);
          if (j == 0) inn.push([0, 1]);
          if (j == d - 1) inn.push([0, -1]);
        }
        // azulejo na parede da cozinha (a do fundo das casas) e nos comércios de comida
        const tile = (!shop && j == 0 && i <= w / 2) || n == 4 || n == 5 ? 0x9fbfc4 : 0;
        wallBlock(shell, x, z, col, out, style, inn, paint, tile);
        aabb(x, z, 1, 1, { wall: true });
      }
    }
  for (let i = 0; i + 1 < doubles.length; i += 2) {
    doubles[i].pair = doubles[i + 1];
    doubles[i + 1].pair = doubles[i];
  }
  bake(shell);
  S.add(shell);
}

/* móveis: face = direção da porta (rotação em y) */
const KIND = {
  geladeira: {
    n: 'Geladeira',
    w: 0.85,
    h: 1.8,
    c: 0xaab1b4,
    cap: 24,
    grid: [6, 4],
    empty: 0.6,
    loot: ['agua', 'refri', 'maca', 'marmita'],
  },
  cozinha: {
    n: 'Armário da cozinha',
    w: 0.9,
    h: 1.3,
    c: 0x6e4a2c,
    cap: 24,
    grid: [6, 4],
    empty: 0.5,
    loot: ['feijao', 'barra', 'faca', 'agua', 'arroz', 'garrafa', 'isqueiro'],
  },
  roupa: {
    n: 'Guarda-roupa',
    w: 0.9,
    h: 1.9,
    c: 0x523826,
    cap: 30,
    grid: [6, 5],
    empty: 0.45,
    loot: ['jaqueta', 'moletom', 'cargo', 'luvas', 'taco', 'jeans', 'trilha', 'lencol'],
  },
  banheiro: {
    n: 'Armário do banheiro',
    w: 0.8,
    h: 1.1,
    c: 0xb9b4a6,
    cap: 8,
    grid: [4, 2],
    empty: 0.55,
    loot: ['atadura', 'atadura', 'kit'],
  },
  ferramentas: {
    n: 'Armário de ferramentas',
    w: 0.9,
    h: 1.5,
    c: 0x6b3430,
    cap: 30,
    grid: [6, 5],
    empty: 0.4,
    loot: ['pregos', 'pedecabra', 'luvas', 'machado', 'faca', 'taco', 'cartucho'],
  },
  comoda: {
    n: 'Cômoda',
    w: 0.9,
    h: 0.9,
    c: 0x7a5a3a,
    cap: 15,
    grid: [5, 3],
    move: true,
    empty: 0.65,
    loot: ['barra', 'luvas', 'atadura', 'refri', 'pregos', 'lencol'],
  },
  prateleira: {
    n: 'Prateleira',
    w: 0.95,
    h: 1.5,
    c: 0x8b8f94,
    cap: 24,
    grid: [6, 4],
    empty: 0.45,
    loot: ['feijao', 'barra', 'arroz', 'refri', 'agua', 'garrafa', 'isqueiro'],
  },
  farmacia: {
    n: 'Armário da farmácia',
    w: 0.9,
    h: 1.6,
    c: 0xc7cfc8,
    cap: 16,
    grid: [4, 4],
    empty: 0.35,
    loot: ['atadura', 'atadura', 'kit', 'agua'],
  },
  armario: {
    n: 'Armário da polícia',
    w: 0.9,
    h: 1.8,
    c: 0x39424f,
    cap: 30,
    grid: [6, 5],
    empty: 0.3,
    loot: ['municao', 'cartucho', 'atadura', 'jaqueta'],
  },
  sofa: { n: 'Sofá', w: 0.95, h: 0.7, c: 0x5e3434, cap: 0, move: true, loot: [] },
  estante: {
    n: 'Estante',
    w: 0.95,
    h: 1.7,
    c: 0x4f3a28,
    cap: 18,
    grid: [6, 3],
    move: true,
    empty: 0.65,
    loot: ['barra', 'agua', 'faca', 'feijao'],
  },
};
function furniture(kind, x, z, face, must, glass) {
  const k = KIND[kind],
    g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = face;
  S.add(g);
  // o sofá é comprido: a colisão acompanha o lado pra onde está virado
  const side = Math.abs(Math.sin(face)) > 0.5,
    long = kind == 'sofa' ? 0.67 : k.w / 2,
    deep = kind == 'sofa' ? 0.4 : k.w / 2;
  const o = {
    x,
    z,
    hw: side ? deep : long,
    hd: side ? long : deep,
    glassDoor: glass,
    show: glass || kind == 'prateleira' || kind == 'estante',
    kind,
    k,
    g,
    items: [],
    open: false,
    hp: 80,
    sight: k.h < 1.3,
  };
  if (kind == 'sofa') sofaModel(g, k.c);
  else cabinetModel(o, kind);
  if (kind == 'cozinha') clayFilter(g, k.h);
  bake(g);
  solid(o);
  o.id = furnitureCount++;
  conts.push(o);
  if (k.cap) {
    const roll = Math.random(),
      n = Math.random() < k.empty ? 0 : roll < 0.75 ? 1 : roll < 0.95 ? 2 : 3;
    for (let i = 0; i < n; i++) add2(o, mk(pick(k.loot)));
    (must || []).forEach((id) => {
      o.items = o.items.filter((i) => i.id != id);
      o.items.unshift(mk(id));
    });
  }
  if (o.show) restock(o);
  return o;
}
function add2(o, it) {
  return insert(o.items, o.k.grid, it);
}

function itemMesh(id) {
  const d = D[id],
    g = new THREE.Group(),
    a = new THREE.Group();
  g.add(a);
  if (ITEM_MODELS[id]) ITEM_MODELS[id](a);
  else if (TOOLS[id]) {
    // deitado no chão ou na prateleira, centralizado
    TOOLS[id](a);
    if (d.gun) a.rotation.set(0, Math.PI / 2, Math.PI / 2);
    else a.rotation.z = -Math.PI / 2;
    const b = new THREE.Box3().setFromObject(a),
      mid = b.getCenter(new THREE.Vector3());
    a.position.set(-mid.x, -b.min.y, -mid.z);
  } else if (['agua', 'suja', 'garrafa'].includes(id)) bottleModel(d.c, a);
  else if (id == 'refri' || id == 'feijao') canModel(id == 'refri' ? d.c : 0x8a4a2a, a);
  else if (id == 'maca') {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.08, 0), mat(d.c));
    m.position.y = 0.08;
    a.add(m);
    box(0.012, 0.04, 0.012, 0x4a3420, 0, 0.17, 0, a);
  } else if (id == 'tabua') box(1.1, 0.08, 0.22, d.c, 0, 0.05, 0, a);
  else if (d.wear == 'back') packModel(d.c, a).scale.setScalar(id == 'trilha' ? 0.78 : 0.62);
  else box(0.14, 0.09, 0.11, d.c, 0, 0.045, 0, a);
  return bake(g);
}
function restock(o) {
  if (!o.stock) return;
  while (o.stock.children.length) o.stock.remove(o.stock.children[0]);
  o.items.forEach((it, i) => {
    const m = itemMesh(it.id),
      n = o.shelves.length;
    m.position.set(
      ((((i / n) | 0) % 3) - 1) * 0.25,
      o.shelves[i % n] + 0.03,
      i >= n * 3 ? -0.14 : 0.05,
    );
    if (D[it.id].s >= 4) {
      m.scale.setScalar(0.55);
    }
    m.scale.multiplyScalar(1.3);
    m.userData.i = i;
    o.stock.add(m);
  });
}

function dropItem(it, x, z) {
  const m = itemMesh(it.id);
  x += rnd(-0.25, 0.25);
  z += rnd(-0.25, 0.25);
  m.position.set(x, 0.05, z);
  m.rotation.y = rnd(0, 6);
  box(0.34, 0.01, 0.34, 0xc9a45c, 0, -0.02, 0, m).material = new THREE.MeshBasicMaterial({
    color: 0xc9a45c,
    transparent: true,
    opacity: 0.25,
  });
  S.add(m);
  drops.push({ it, x, z, m });
}
function unDrop(d) {
  S.remove(d.m);
  drops.splice(drops.indexOf(d), 1);
}

/* zona nova: mercado, farmácia, delegacia e mais uma casa */
function buildTown() {
  house(
    -30,
    -28,
    12,
    9,
    0x8a8f96,
    ['5,8', '6,8'],
    ['2,8', '9,8', '0,4', '11,4', '3,0', '8,0'],
    'plaster',
    true,
  );
  signBoard('MERCADINHO SÃO JORGE', '#8a3b2f', -24.5, 2.48, -19.42, 0);
  for (const x of [-28, -26, -24, -22]) furniture('prateleira', x, -27, 0);
  furniture('prateleira', -27, -24, 0);
  furniture('geladeira', -21, -27, 0, ['agua', 'refri', 'agua'], true);
  house(20, -28, 8, 7, 0xa9b3a8, ['3,6'], ['1,6', '5,6', '0,3', '7,3'], 'plaster', true);
  signBoard('DROGARIA POPULAR', '#2f6b45', 23.5, 2.48, -21.42, 0);
  furniture('farmacia', 21, -27, 0, ['atadura', 'kit']);
  furniture('farmacia', 23, -27, 0, ['atadura']);
  furniture('farmacia', 25, -27, 0);
  house(18, 20, 10, 9, 0x5d6878, ['4,0'], ['2,0', '7,0', '0,4', '9,4'], 'brick', true);
  signBoard('POLÍCIA CIVIL', '#2a3a5a', 22.5, 2.48, 19.42, Math.PI);
  furniture('armario', 20, 27, Math.PI, ['pistola', 'municao']);
  furniture('armario', 23, 27, Math.PI, ['espingarda', 'cartucho']);
  furniture('armario', 26, 27, Math.PI, ['municao']);
  furniture('comoda', 26, 22, -Math.PI / 2, ['isqueiro']);
  house(-28, 18, 8, 8, 0xc4817a, ['4,0'], ['2,0', '6,0', '0,4', '7,4'], 'plaster', 'ceramica');
  furniture('geladeira', -27, 24, Math.PI);
  furniture('cozinha', -25, 24, Math.PI);
  furniture('roupa', -23, 24, Math.PI);
  furniture('sofa', -25, 21, 0);
  for (const [x, z] of [
    [-27, -8],
    [-26, 6],
    [-29, 29],
    [-8, 27],
    [6, 28],
    [29, 5],
    [27, -12],
    [8, -27],
    [-8, -28],
    [12, 24],
    [-19, 28],
    [28, -2],
    [-25, -15],
    [2, -20],
  ])
    tree(x, z);
}

/* cerca em volta do mapa, em pedaços pra desenhar só o que está na tela */
function fence() {
  for (let side = 0; side < 4; side++)
    for (let from = -N; from <= N; from += 16) {
      const g = new THREE.Group();
      for (let i = from; i < from + 16 && i <= N; i++) {
        const x = side < 2 ? i : side == 2 ? -N : N,
          z = side < 2 ? (side ? N : -N) : i,
          along = side < 2,
          tall = 1.75 + speck(x, z, 4) * 0.18;
        put(g, 0.2, tall, 0.2, 0x4a4238, x, tall / 2, z);
        for (const y of [0.6, 1.4])
          put(g, along ? 1 : 0.08, 0.13, along ? 0.08 : 1, 0x5c5044, x, y, z);
        for (const d of [-0.3, 0.02, 0.33])
          put(
            g,
            along ? 0.2 : 0.05,
            1.45 + speck(x, z, d) * 0.25,
            along ? 0.05 : 0.2,
            0x55493b,
            x + (along ? d : 0),
            0.82,
            z + (along ? 0 : d),
          );
        aabb(x, z, 1, 1, { sight: true });
      }
      bake(g);
      S.add(g);
    }
}

function build() {
  seed = 7;
  box(2 * N + 14, 0.2, 2 * N + 14, 0x3f4a30, 0, -0.11, 0);
  box(4, 0.02, 2 * N, 0x2e3033, 0, 0.005, 0);
  box(2 * N, 0.02, 3, 0x2e3033, 0, 0.008, 2);
  box(2 * N, 0.02, 3, 0x2e3033, 0, 0.009, SOUTH);
  fence();
  /* casa 1 (abrigo) */
  house(-12, -11, 9, 7, 0xc9b48a, ['4,6'], ['2,6', '6,6', '0,3', '8,3', '4,0'], 'plaster', 'ceramica');
  furniture('geladeira', -11, -10, 0, ['agua']);
  furniture('cozinha', -10, -10, 0, ['isqueiro', 'arroz']);
  furniture('roupa', -5, -10, 0, ['escolar']);
  furniture('sofa', -8, -7, Math.PI);
  furniture('comoda', -11, -6, Math.PI / 2, ['lencol']);
  furniture('estante', -5, -7, -Math.PI / 2);
  /* casa 2 */
  house(5, -12, 8, 8, 0xa85c38, ['0,4'], ['0,2', '3,7', '5,7', '7,4', '3,0'], 'brick', 'claro');
  furniture('geladeira', 6, -11, 0);
  furniture('cozinha', 7, -11, 0);
  furniture('banheiro', 11, -11, 0);
  furniture('roupa', 11, -6, Math.PI);
  furniture('comoda', 8, -7, 0);
  /* casa 3 */
  house(6, 7, 9, 8, 0x6f9a8c, ['3,0'], ['1,0', '6,0', '0,4', '8,4', '4,7'], 'plaster', 'claro');
  furniture('roupa', 7, 13, Math.PI);
  furniture('cozinha', 13, 13, Math.PI);
  furniture('banheiro', 13, 8, -Math.PI / 2);
  furniture('estante', 10, 13, Math.PI);
  furniture('sofa', 9, 10, 0);
  /* galpão */
  house(-13, 8, 6, 6, 0x8a5038, ['3,0'], ['5,3'], 'brick');
  furniture('ferramentas', -12, 12, Math.PI / 2, ['martelo', 'pregos']);
  furniture('ferramentas', -9, 12, Math.PI);
  for (let i = 0; i < 5; i++) dropItem(mk('tabua'), -11, 10);
  for (let i = 0; i < 3; i++) dropItem(mk('tabua'), -9, -2);
  dropItem(mk('pedecabra'), -5, 6);
  dropItem(mk('galao'), -10, 12);
  dropItem(mk('galao'), 11, 4);
  buildShelter();
  spawnSurvivors();
  buildTown();
  buildOutskirts(); // sempre por último: o save guarda móveis e portas pela ordem
  /* carros e árvores */
  [
    [3, 9, 0x3d6a8a, 'fusca'],
    [-3, -15, 0x39506a, 'picape'],
    [13, 3, 0x3f7a68, 'kombi'],
  ].forEach(([x, z, c, t]) => car(x, z, c, t));
  [
    [-17, -16],
    [-18, 2],
    [-16, 17],
    [-4, 15],
    [3, 18],
    [17, 17],
    [18, -4],
    [16, -17],
    [2, -7],
    [-5, 0],
    [17, 8],
  ].forEach(([x, z]) => tree(x, z));
  extraFurniture();
  decorate();
  buildWalls();
}

/* lotes das casas: [x0, x1, z0, z1, lado do portão, posição do portão].
   A ordem é a dos portões no save: casa nova entra sempre no fim */
const LOTS = [
  [-16, -3, -13, -1, 's', -8],
  [5, 17, 5, 16, 'n', 9],
  [-24, -13, 35, 45, 'n', -19],
  [5, 16, 35, 45, 'n', 10],
  [-46, -35, 36, 46, 'n', -41],
  [-18, -7, -47, -38, 's', -13],
  [6, 17, -47, -37, 's', 11],
  [3, 16, -14, -3, 'w', -8],
  [18, 29, 36, 46, 'n', 23],
  [32, 43, 20, 30, 'n', 37],
];
const WALL_COLORS = [0xb8a47e, 0x8aa49a, 0x8298ac, 0xc2a664, 0x97ad85, 0xb98a84, 0x9a90ae];
const inLot = (x, z) => LOTS.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1);

/* muro em volta do terreno, com um portão de grade na frente */
function muro([x0, x1, z0, z1, gateSide, gate], col) {
  const g = new THREE.Group();
  const piece = (x, z, along, side) => {
    if (side == gateSide && (along ? x : z) == gate) {
      opening(x, z, along, 'door', col, 0, true);
      const o = doors[doors.length - 1];
      o.open = true;
      o.leaf.rotation.y = doorAngle(o);
      return;
    }
    const w = along ? 1 : 0.24,
      d = along ? 0.24 : 1;
    if (solids.some((s) => !s.lot && Math.abs(x - s.x) < s.hw + w / 2 - 0.15 && Math.abs(z - s.z) < s.hd + d / 2 - 0.15))
      return;
    put(g, w, 1.25, d, shade(col, 0.9 + speck(x, z, 1) * 0.16), x, 0.62, z);
    put(g, along ? 1.02 : 0.32, 0.1, along ? 0.32 : 1.02, 0x6e6a62, x, 1.3, z);
    if (speck(x, z, 2) < 0.22) put(g, along ? 0.4 : 0.27, 0.3, along ? 0.27 : 0.4, 0xa85c38, x, 0.5, z);
    aabb(x, z, along ? 1 : 0.3, along ? 0.3 : 1, { sight: true, lot: true });
  };
  for (let x = x0; x <= x1; x++) {
    piece(x, z0, true, 'n');
    piece(x, z1, true, 's');
  }
  for (let z = z0 + 1; z < z1; z++) {
    piece(x0, z, false, 'w');
    piece(x1, z, false, 'e');
  }
  bake(g);
  S.add(g);
}
function buildWalls() {
  LOTS.forEach((lot, i) => muro(lot, WALL_COLORS[i % WALL_COLORS.length]));
}

/* arredores: posto, escola, oficina, ruas novas e um acampamento */
function buildOutskirts() {
  house(34, -12, 8, 7, 0xa8904f, ['3,6'], ['1,6', '6,6', '0,3', '7,3'], 'plaster', true);
  signBoard('POSTO 48', '#7a5a22', 37.5, 2.48, -5.42, 0);
  furniture('prateleira', 36, -11, 0, ['refri']);
  furniture('prateleira', 38, -11, 0, ['barra']);
  furniture('geladeira', 40, -11, 0, ['refri', 'agua'], true);
  furniture('ferramentas', 35, -8, Math.PI / 2, ['isqueiro']);
  pumps(37, -2.5);
  dropItem(mk('galao'), 41, -3);
  dropItem(mk('galao'), 33, -6);

  house(
    -46,
    -18,
    14,
    10,
    0x9a5a44,
    ['6,9', '7,9'],
    ['2,9', '4,9', '9,9', '11,9', '0,4', '13,4', '3,0', '10,0'],
    'brick',
    true,
  );
  signBoard('ESCOLA MUNICIPAL', '#2f4a6b', -39.5, 2.48, -8.42, 0);
  for (const x of [-44, -42, -37, -35]) furniture('armario', x, -17, 0);
  furniture('estante', -45, -14, Math.PI / 2);
  furniture('estante', -34, -14, -Math.PI / 2);
  furniture('farmacia', -45, -11, Math.PI / 2, ['atadura']);
  furniture('comoda', -40, -13, 0);
  furniture('comoda', -38, -13, 0);

  house(-45, 10, 10, 8, 0x60665a, ['4,0', '5,0'], ['2,0', '7,0', '0,4', '9,4'], 'wood', true);
  signBoard('OFICINA DO TONHO', '#5a3a2a', -40.5, 2.48, 9.42, Math.PI);
  for (const x of [-43, -41, -39]) furniture('ferramentas', x, 16, Math.PI);
  furniture('prateleira', -37, 16, Math.PI, ['pregos']);
  furniture('sofa', -43, 12, Math.PI / 2);
  carModel(-32, 13, 0x44505a, 'sedan', 0);
  aabb(-32, 13, 2, 3, { sight: true });
  for (let i = 0; i < 4; i++) dropItem(mk('tabua'), -37, 12);

  home(-22, 37, 0x6f93b0);
  home(7, 37, 0xd0ab55);
  home(20, 38, 0xa85c38, false, 'brick');
  home(-44, 38, 0x8fae78);
  home(-16, -46, 0xc4817a, true);
  home(8, -45, 0x8b7fa8, true);
  home(34, 22, 0xd3c9b0);

  camp(38, -38);
  for (const [x, z, c, t] of [
    [2, 40, 0x50565c, 'picape'],
    [-30, 34, 0x8a3a2e, 'fusca'],
    [42, 3, 0x9a4a34, 'kombi'],
    [-44, 1, 0x4a5a3a, 'sedan'],
    [-2, -41, 0xb09a4a, 'fusca'],
  ])
    car(x, z, c, t);
  for (let i = 0; i < 110; i++) {
    const x = Math.round(fix(2 - N, N - 2)),
      z = Math.round(fix(2 - N, N - 2));
    // só na faixa de fora, longe de rua e de construção
    if (Math.max(Math.abs(x), Math.abs(z)) < 31 || onRoad(x, z) || indoors(x, z, 2)) continue;
    if (Math.hypot(x - 38, z + 38) < 6) continue;
    tree(x, z);
  }
}
/* casa pequena dos arredores; back = porta virada pro sul */
function home(x, z, col, south, style = 'plaster') {
  house(
    x,
    z,
    8,
    7,
    col,
    [south ? '3,6' : '3,0'],
    [south ? '1,6' : '1,0', south ? '5,6' : '5,0', '0,3', '7,3'],
    style,
    x % 2 ? 'ceramica' : 'claro',
  );
  const far = south ? z + 1 : z + 5,
    face = south ? 0 : Math.PI;
  const one = (list, k) => list[(speck(x, z, k) * list.length) | 0];
  furniture(one(['geladeira', 'cozinha'], 1), x + 1, far, face);
  furniture(one(['cozinha', 'banheiro'], 2), x + 3, far, face);
  furniture(one(['roupa', 'estante', 'comoda'], 3), x + 6, far, face);
  furniture('sofa', x + 5, z + 3, face);
}
function pumps(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  put(g, 6.4, 0.06, 2.2, 0x55585c, 0, 0.03, 0);
  for (const d of [-3, 3]) {
    put(g, 0.18, 2.9, 0.18, 0x8a8d90, d, 1.45, 0);
    aabb(x + d, z, 0.3, 0.3, { sight: true });
  }
  put(g, 6.8, 0.22, 2.6, 0xa8452f, 0, 3, 0);
  put(g, 6.82, 0.08, 2.62, 0xe1cf9c, 0, 2.92, 0);
  for (const d of [-1.3, 1.3]) {
    put(g, 0.55, 1.25, 0.4, 0xb03a2e, d, 0.68, 0);
    put(g, 0.6, 0.12, 0.45, 0xd8d0b8, d, 1.36, 0);
    put(g, 0.34, 0.28, 0.02, 0x1d2a30, d, 1.02, 0.21);
    put(g, 0.06, 0.5, 0.12, 0x17181a, d + 0.32, 0.8, 0);
    aabb(x + d, z, 0.6, 0.45, { sight: true });
  }
  bake(g);
  S.add(g);
}
// barracas e fogueira apagada: alguém passou por aqui
function camp(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  for (const [dx, dz, c, rot] of [
    [-2.4, -1, 0x5a6b42, 0.5],
    [2.2, -1.6, 0x7a5a3a, -0.6],
    [0.4, 2.6, 0x3d5560, 3.1],
  ]) {
    const t = new THREE.Group();
    t.position.set(dx, 0, dz);
    t.rotation.y = rot;
    g.add(t);
    for (const s of [-1, 1]) put(t, 0.06, 1.35, 2, c, s * 0.46, 0.55, 0).rotation.z = s * 0.72;
    put(t, 1.2, 1.1, 0.05, shade(c, 0.6), 0, 0.45, -0.95).scale.set(0.8, 0.9, 1);
    put(t, 1.1, 0.04, 1.9, 0x2a2d31, 0, 0.03, 0);
    aabb(x + dx, z + dz, 1.4, 1.4, { sight: true });
  }
  for (let i = 0; i < 7; i++)
    put(g, 0.2, 0.14, 0.2, 0x6b6a62, Math.sin(i * 0.9) * 0.5, 0.07, Math.cos(i * 0.9) * 0.5);
  for (const r of [0.4, -0.7, 1.9]) put(g, 0.7, 0.1, 0.12, 0x2a1d14, 0, 0.1, 0).rotation.y = r;
  bake(g);
  S.add(g);
  dropItem(mk('feijao'), x + 1, z);
  dropItem(mk('isqueiro'), x - 0.8, z + 0.6);
  dropItem(mk('lencol'), x - 1, z - 2.6);
}
