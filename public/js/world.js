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

function wall(x, z, col) {
  const m = box(1, 2.2, 1, col, x, 1.1, z);
  m.scale.set(1, 1, 1);
  m.material = m.material.clone();
  m.material.transparent = true;
  aabb(x, z, 1, 1, { mesh: m, wall: true });
}
function opening(x, z, horiz, type) {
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
  if (type == 'door') {
    o.leaf = new THREE.Group();
    o.leaf.position.x = -0.48;
    g.add(o.leaf);
    box(0.96, 2, 0.12, 0x5d3f29, 0.48, 1, 0, o.leaf);
    box(0.08, 0.08, 0.2, 0xc9b26a, 0.82, 1, 0, o.leaf);
  } else {
    box(1, 0.9, 0.5, 0x6f675a, 0, 0.45, 0, g);
    o.glass = box(1, 0.9, 0.06, 0x9fc4d4, 0, 1.35, 0, g);
    o.glass.material = new THREE.MeshStandardMaterial({
      color: 0x9fc4d4,
      transparent: true,
      opacity: 0.35,
    });
    box(1, 0.4, 0.5, 0x6f675a, 0, 2, 0, g);
  }
  solid(o);
  doors.push(o);
}

function house(x0, z0, w, d, col, doorAt, windows) {
  box(w - 1, 0.04, d - 1, 0x5a4634, x0 + (w - 1) / 2, 0.03, z0 + (d - 1) / 2);
  for (let i = 0; i < w; i++)
    for (let j = 0; j < d; j++) {
      if (!(i == 0 || j == 0 || i == w - 1 || j == d - 1)) continue;
      const k = i + ',' + j,
        x = x0 + i,
        z = z0 + j,
        horiz = j == 0 || j == d - 1;
      if (doorAt.includes(k)) opening(x, z, horiz, 'door');
      else if (windows.includes(k)) opening(x, z, horiz, 'window');
      else wall(x, z, col);
    }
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
  if (kind == 'sofa') {
    g.add(prop('Couch_Medium1', 1.05));
  } else {
    const t = 0.07,
      w = k.w,
      h = k.h,
      dp = 0.6;
    box(w, h, t, k.c, 0, h / 2, -dp / 2, g);
    box(t, h, dp, k.c, -w / 2, h / 2, 0, g);
    box(t, h, dp, k.c, w / 2, h / 2, 0, g);
    box(w, t, dp, k.c, 0, h, 0, g);
    box(w, t, dp, k.c, 0, 0.05, 0, g);
    o.shelves = h > 1.6 ? [0.12, 0.62, 1.12] : h > 1 ? [0.12, 0.62] : [0.12, 0.45];
    o.shelves.slice(1).forEach((y) => box(w - 0.1, 0.04, dp - 0.1, 0x8a8172, 0, y, 0, g));
    o.door = new THREE.Group();
    o.door.position.set(-w / 2, 0, dp / 2 + 0.03);
    g.add(o.door);
    box(w, h, 0.06, k.c, w / 2, h / 2, 0, o.door);
    box(0.05, 0.35, 0.06, 0x17181a, w - 0.12, h * 0.6, 0.05, o.door);
    o.stock = new THREE.Group();
    g.add(o.stock);
  }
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

const ITEM_MODEL = {
  agua: ['WaterBottle_1', 0.32],
  garrafa: ['WaterBottle_2', 0.3],
  suja: ['WaterBottle_3', 0.3],
  refri: ['Can_Red', 0.17],
  feijao: ['Can_Closed', 0.16],
  faca: ['Knife', 0.38, true],
  machado: ['Axe', 0.7, true],
  pistola: ['Pistol_1', 0.34, true],
  espingarda: ['Shotgun_1', 0.85, true],
  kit: ['FirstAidKit_Hard', 0.3],
  atadura: ['Bandages', 0.17],
  galao: ['GasCan', 0.4],
  isqueiro: ['Matchbox', 0.11],
  escolar: ['Backpack', 0.4],
  trilha: ['Backpack', 0.52],
};
function itemMesh(id) {
  const d = D[id],
    g = new THREE.Group(),
    model = ITEM_MODEL[id];
  if (model) {
    const [name, size, lay, flip] = model,
      m = prop(name, size);
    if (lay) {
      // armas e ferramentas ficam compridas no eixo x, como o resto do jogo espera
      const b = PROPS[name].boundingBox,
        s = b.getSize(new THREE.Vector3()),
        turn = new THREE.Group(),
        inner = new THREE.Group();
      m.position.set(0, (-s.y / 2) * size, 0);
      inner.add(m);
      if (s.y >= s.x && s.y >= s.z) inner.rotation.z = -Math.PI / 2;
      else if (s.z > s.x) inner.rotation.y = Math.PI / 2;
      turn.add(inner);
      if (flip) turn.rotation.y = Math.PI;
      turn.position.y = 0.06;
      g.add(turn);
    } else g.add(m);
    return g;
  }
  if (['agua', 'refri', 'feijao'].includes(id)) {
    const h = id == 'agua' ? 0.32 : 0.16;
    cyl(0.075, 0.075, h, d.c, 0, h / 2, 0, g);
    if (id == 'agua') cyl(0.03, 0.03, 0.06, 0x2a5f8a, 0, h + 0.03, 0, g);
  } else if (id == 'maca') {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.08, 0), mat(d.c));
    m.position.y = 0.08;
    g.add(m);
  } else if (d.dmg) {
    const long = d.s >= 4 ? 0.62 : 0.34;
    box(long, 0.05, 0.05, d.c, 0, 0.04, 0, g);
    if (id == 'machado') box(0.12, 0.05, 0.2, 0xb8bec4, long / 2, 0.04, 0.06, g);
    if (id == 'martelo') box(0.08, 0.07, 0.18, 0x777d82, long / 2, 0.05, 0, g);
    if (id == 'faca') box(0.12, 0.04, 0.07, 0x2a2a2a, -long / 2, 0.04, 0, g);
  } else if (id == 'tabua') box(1.1, 0.08, 0.22, d.c, 0, 0.05, 0, g);
  else if (d.wear == 'back') {
    box(0.26, 0.3, 0.16, d.c, 0, 0.16, 0, g);
    box(0.18, 0.12, 0.05, 0x22262a, 0, 0.12, 0.1, g);
  } else if (d.wear) box(0.26, 0.09, 0.24, d.c, 0, 0.05, 0, g);
  else {
    const s = d.s > 2 ? 0.22 : 0.12;
    box(s, s * 0.6, s * 0.8, d.c, 0, s * 0.3, 0, g);
    if (d.heal && id == 'kit') box(0.1, 0.02, 0.03, 0xffffff, 0, s * 0.62, 0, g);
  }
  return g;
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
  house(-30, -28, 12, 9, 0x7d7f86, ['5,8', '6,8'], ['2,8', '9,8', '0,4', '11,4', '3,0', '8,0']);
  for (const x of [-28, -26, -24, -22]) furniture('prateleira', x, -27, 0);
  furniture('prateleira', -27, -24, 0);
  furniture('geladeira', -21, -27, 0, ['agua', 'agua']);
  house(20, -28, 8, 7, 0x9aa39a, ['3,6'], ['1,6', '5,6', '0,3', '7,3']);
  furniture('farmacia', 21, -27, 0, ['atadura', 'kit']);
  furniture('farmacia', 23, -27, 0, ['atadura']);
  furniture('farmacia', 25, -27, 0);
  house(18, 20, 10, 9, 0x56606e, ['4,0'], ['2,0', '7,0', '0,4', '9,4']);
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

function build() {
  seed = 7;
  box(2 * N + 14, 0.2, 2 * N + 14, 0x3f4a30, 0, -0.11, 0);
  box(4, 0.02, 2 * N, 0x2e3033, 0, 0.005, 0);
  box(2 * N, 0.02, 3, 0x2e3033, 0, 0.008, 2);
  for (let i = -N; i <= N; i++)
    for (const [x, z] of [
      [i, -N],
      [i, N],
      [-N, i],
      [N, i],
    ]) {
      box(0.2, 1.8, 0.2, 0x4a4238, x, 0.9, z);
      box(Math.abs(z) == N ? 1 : 0.08, 0.12, Math.abs(z) == N ? 0.08 : 1, 0x5c5044, x, 1.4, z);
      aabb(x, z, 1, 1, { sight: true });
    }
  /* casa 1 (abrigo) */
  house(-12, -11, 9, 7, 0x8a8172, ['4,6'], ['2,6', '6,6', '0,3', '8,3', '4,0']);
  furniture('geladeira', -11, -10, 0, ['agua']);
  furniture('cozinha', -10, -10, 0, ['isqueiro', 'arroz']);
  furniture('roupa', -5, -10, 0, ['escolar']);
  furniture('sofa', -8, -7, Math.PI);
  furniture('comoda', -11, -6, Math.PI / 2, ['lencol']);
  furniture('estante', -5, -7, -Math.PI / 2);
  /* casa 2 */
  house(5, -12, 8, 8, 0x7a6f66, ['0,4'], ['0,2', '3,7', '5,7', '7,4', '3,0']);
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
    [3, 9, 0x5a2f2a],
    [-3, -15, 0x39455a],
    [13, 3, 0x4a4632],
  ].forEach(([x, z, c]) => car(x, z, c));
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
