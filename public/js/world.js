'use strict';
// Mapa, casas, móveis e loot

const N = 32;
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

function opening(x, z, horiz, type, col) {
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
  };
  if (type == 'door') doorModel(o, col);
  else windowModel(o, col);
  solid(o);
  doors.push(o);
}

/* style: 'wood' (tábuas), 'brick' (tijolo) ou 'plaster' (reboco) */
function house(x0, z0, w, d, col, doorAt, windows, style = 'wood', tiles = false) {
  const shell = new THREE.Group();
  floorBoards(shell, x0, z0, w, d, tiles);
  for (let i = 0; i < w; i++)
    for (let j = 0; j < d; j++) {
      if (!(i == 0 || j == 0 || i == w - 1 || j == d - 1)) continue;
      const k = i + ',' + j,
        x = x0 + i,
        z = z0 + j,
        horiz = j == 0 || j == d - 1;
      if (doorAt.includes(k)) opening(x, z, horiz, 'door', col);
      else if (windows.includes(k)) opening(x, z, horiz, 'window', col);
      else {
        const out = [];
        if (i == 0) out.push([-1, 0]);
        if (i == w - 1) out.push([1, 0]);
        if (j == 0) out.push([0, -1]);
        if (j == d - 1) out.push([0, 1]);
        wallBlock(shell, x, z, col, out, style);
        aabb(x, z, 1, 1, { wall: true });
      }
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
    empty: 0.6,
    loot: ['agua', 'refri', 'maca', 'marmita'],
  },
  cozinha: {
    n: 'Armário da cozinha',
    w: 0.9,
    h: 1.3,
    c: 0x6e4a2c,
    cap: 20,
    empty: 0.5,
    loot: ['feijao', 'barra', 'faca', 'agua', 'arroz', 'garrafa', 'isqueiro'],
  },
  roupa: {
    n: 'Guarda-roupa',
    w: 0.9,
    h: 1.9,
    c: 0x523826,
    cap: 30,
    empty: 0.45,
    loot: ['jaqueta', 'moletom', 'cargo', 'luvas', 'taco', 'jeans', 'trilha', 'lencol'],
  },
  banheiro: {
    n: 'Armário do banheiro',
    w: 0.8,
    h: 1.1,
    c: 0xb9b4a6,
    cap: 8,
    empty: 0.55,
    loot: ['atadura', 'atadura', 'kit'],
  },
  ferramentas: {
    n: 'Armário de ferramentas',
    w: 0.9,
    h: 1.5,
    c: 0x6b3430,
    cap: 30,
    empty: 0.4,
    loot: ['pregos', 'pedecabra', 'luvas', 'machado', 'faca', 'taco', 'cartucho'],
  },
  comoda: {
    n: 'Cômoda',
    w: 0.9,
    h: 0.9,
    c: 0x7a5a3a,
    cap: 14,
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
    empty: 0.45,
    loot: ['feijao', 'barra', 'arroz', 'refri', 'agua', 'garrafa', 'isqueiro'],
  },
  farmacia: {
    n: 'Armário da farmácia',
    w: 0.9,
    h: 1.6,
    c: 0xc7cfc8,
    cap: 16,
    empty: 0.35,
    loot: ['atadura', 'atadura', 'kit', 'agua'],
  },
  armario: {
    n: 'Armário da polícia',
    w: 0.9,
    h: 1.8,
    c: 0x39424f,
    cap: 30,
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
    move: true,
    empty: 0.65,
    loot: ['barra', 'agua', 'faca', 'feijao'],
  },
};
function furniture(kind, x, z, face, must) {
  const k = KIND[kind],
    g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = face;
  S.add(g);
  const o = {
    x,
    z,
    hw: k.w / 2,
    hd: k.w / 2,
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
  return o;
}
function add2(o, it) {
  if (used(o.items) + D[it.id].s <= o.k.cap) {
    o.items.push(it);
    return true;
  }
  return false;
}

function itemMesh(id) {
  const d = D[id],
    g = new THREE.Group(),
    a = new THREE.Group();
  g.add(a);
  if (TOOLS[id]) {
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
  else if (d.wear) box(0.26, 0.09, 0.24, d.c, 0, 0.05, 0, a);
  else {
    const s = d.s > 2 ? 0.22 : 0.12;
    box(s, s * 0.6, s * 0.8, d.c, 0, s * 0.3, 0, a);
    if (d.heal && id == 'kit') box(0.1, 0.02, 0.03, 0xffffff, 0, s * 0.62, 0, a);
  }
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
  signBoard('MERCADO', '#8a3b2f', -24.5, 2.3, -19.42, 0);
  for (const x of [-28, -26, -24, -22]) furniture('prateleira', x, -27, 0);
  furniture('prateleira', -27, -24, 0);
  furniture('geladeira', -21, -27, 0, ['agua', 'agua']);
  house(20, -28, 8, 7, 0xa9b3a8, ['3,6'], ['1,6', '5,6', '0,3', '7,3'], 'plaster', true);
  signBoard('FARMÁCIA', '#2f6b45', 23.5, 2.3, -21.42, 0);
  furniture('farmacia', 21, -27, 0, ['atadura', 'kit']);
  furniture('farmacia', 23, -27, 0, ['atadura']);
  furniture('farmacia', 25, -27, 0);
  house(18, 20, 10, 9, 0x5d6878, ['4,0'], ['2,0', '7,0', '0,4', '9,4'], 'brick', true);
  signBoard('DELEGACIA', '#2a3a5a', 22.5, 2.3, 19.42, Math.PI);
  furniture('armario', 20, 27, Math.PI, ['pistola', 'municao']);
  furniture('armario', 23, 27, Math.PI, ['espingarda', 'cartucho']);
  furniture('armario', 26, 27, Math.PI, ['municao']);
  furniture('comoda', 26, 22, -Math.PI / 2, ['isqueiro']);
  house(-28, 18, 8, 8, 0x86705f, ['4,0'], ['2,0', '6,0', '0,4', '7,4']);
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
  fence();
  /* casa 1 (abrigo) */
  house(-12, -11, 9, 7, 0x8a8172, ['4,6'], ['2,6', '6,6', '0,3', '8,3', '4,0']);
  furniture('geladeira', -11, -10, 0, ['agua']);
  furniture('cozinha', -10, -10, 0, ['isqueiro', 'arroz']);
  furniture('roupa', -5, -10, 0, ['escolar']);
  furniture('sofa', -8, -7, Math.PI);
  furniture('comoda', -11, -6, Math.PI / 2, ['lencol']);
  furniture('estante', -5, -7, -Math.PI / 2);
  /* casa 2 */
  house(5, -12, 8, 8, 0x7a6f66, ['0,4'], ['0,2', '3,7', '5,7', '7,4', '3,0'], 'brick');
  furniture('geladeira', 6, -11, 0);
  furniture('cozinha', 7, -11, 0);
  furniture('banheiro', 11, -11, 0);
  furniture('roupa', 11, -6, Math.PI);
  furniture('comoda', 8, -7, 0);
  /* casa 3 */
  house(6, 7, 9, 8, 0x6f7268, ['3,0'], ['1,0', '6,0', '0,4', '8,4', '4,7']);
  furniture('roupa', 7, 13, Math.PI);
  furniture('cozinha', 13, 13, Math.PI);
  furniture('banheiro', 13, 8, -Math.PI / 2);
  furniture('estante', 10, 13, Math.PI);
  furniture('sofa', 9, 10, 0);
  /* galpão */
  house(-13, 8, 6, 6, 0x5c5348, ['3,0'], ['5,3']);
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
  /* carros e árvores */
  [
    [3, 9, 0x6a2f2a, 'sedan'],
    [-3, -15, 0x39506a, 'picape'],
    [13, 3, 0x6a6640, 'van'],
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
}
