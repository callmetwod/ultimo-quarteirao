'use strict';
// Prévia da história "o do interior": um vilarejo inspirado em Ravena, distrito de Sabará (MG).
// Igreja num largo, adro com muro baixo de pedra e cemitério, casario colonial, rua de pedra,
// estrada de barro e, lá longe, a cidade queimando. A geografia é inventada: a vista é licença nossa.

let MAP = 'bairro';
let farCity = null;
const BARRO = 0x8c5a3a,
  CAL = 0xeee8da,
  TELHA = [0x9a4a32, 0x8c4230, 0xa8563a, 0x7e3e2e],
  MADEIRA = [0x2f5a8a, 0x3d6e4a, 0x8a3a2e, 0x9a7a2a];

/* calçamento de pedra: milhares de pedras, um desenho só */
function cobbles(x0, x1, z0, z1) {
  const cols = Math.floor((x1 - x0) / 0.5),
    rows = Math.floor((z1 - z0) / 0.4);
  let i = 0;
  box(x1 - x0, 0.012, z1 - z0, 0x4f4a42, (x0 + x1) / 2, 0.006, (z0 + z1) / 2).castShadow = false;
  scatter(new THREE.BoxGeometry(0.44, 0.05, 0.34), 0x8a857a, cols * rows, (o) => {
    const c = i % cols,
      r = (i / cols) | 0;
    i++;
    o.position.set(
      x0 + 0.25 + c * 0.5 + (r % 2) * 0.22 + fix(-0.03, 0.03),
      0.012 + fix(0, 0.012),
      z0 + 0.2 + r * 0.4,
    );
    o.rotation.y = fix(-0.14, 0.14);
    return true;
  });
}
const road = (x0, x1, z0, z1) =>
  (box(x1 - x0, 0.014, z1 - z0, BARRO, (x0 + x1) / 2, 0.007, (z0 + z1) / 2).castShadow = false);

/* casa colonial fechada: cal na parede, barrado, portas e janelas pintadas, telha de barro */
function colonial(x, z, w, d, front, i, wall = CAL) {
  const g = new THREE.Group(),
    trim = MADEIRA[i % MADEIRA.length],
    f = (front * d) / 2;
  g.position.set(x, 0, z);
  put(g, w, WH, d, wall, 0, WH / 2, 0);
  put(g, w + 0.06, 0.5, d + 0.06, trim, 0, 0.25, 0);
  const n = Math.max(2, Math.floor(w / 1.8)),
    door = (i % (n - 1)) + 0;
  for (let k = 0; k < n; k++) {
    const u = -w / 2 + (w / n) * (k + 0.5),
      isDoor = k == door,
      h = isDoor ? 2.0 : 1.1,
      y = isDoor ? 1.0 : 1.45;
    put(g, 0.92, h + 0.14, 0.06, trim, u, y, f + front * 0.02);
    put(g, 0.72, h - 0.06, 0.08, isDoor ? shade(trim, 0.7) : 0x2b3138, u, y, f + front * 0.03);
    if (!isDoor) {
      put(g, 0.05, h - 0.06, 0.1, trim, u, y, f + front * 0.04);
      put(g, 1.0, 0.09, 0.2, 0xb9b2a2, u, y - h / 2 - 0.08, f + front * 0.08);
    }
  }
  bake(g);
  S.add(g);
  aabb(x, z, w, d, { sight: true, wall: true });
  roof(
    { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 },
    TELHA[i % TELHA.length],
    false,
  );
}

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

/* varanda de sítio: esteios de madeira e uma água de telha */
function porch(x0, x1, z) {
  const g = new THREE.Group(),
    w = x1 - x0;
  for (let x = x0 + 0.3; x <= x1; x += (w - 0.6) / 4)
    put(g, 0.14, 2.3, 0.14, 0x4a3626, x, 1.15, z - 1.5);
  put(g, w, 0.12, 0.14, 0x4a3626, x0 + w / 2, 2.34, z - 1.5);
  bake(g);
  S.add(g);
  const tiles = new THREE.Group();
  for (let r = 0; r < 4; r++)
    put(tiles, w + 0.4, 0.07, 0.46, TELHA[r % 2], x0 + w / 2, 2.4 + r * 0.11, z - 1.62 + r * 0.42);
  bake(tiles);
  S.add(tiles);
}

/* muro baixo de pedra, com vão pro portão */
function stoneWall(x0, z0, x1, z1) {
  const along = z0 == z1,
    len = along ? x1 - x0 : z1 - z0,
    g = new THREE.Group();
  for (let i = 0; i < len / 0.5; i++)
    for (let r = 0; r < 3; r++) {
      const t = i * 0.5 + 0.25 + (r % 2) * 0.12;
      if (t > len - 0.1) continue;
      put(
        g,
        along ? 0.48 : 0.34,
        0.26,
        along ? 0.34 : 0.48,
        shade(0x8d877a, 0.75 + speck(i, r, x0 + z0) * 0.45),
        along ? x0 + t : x0,
        0.14 + r * 0.27,
        along ? z0 : z0 + t,
      );
    }
  bake(g);
  S.add(g);
  aabb((x0 + x1) / 2, (z0 + z1) / 2, along ? len : 0.34, along ? 0.34 : len, { sight: false });
}
function grave(x, z, i) {
  const g = new THREE.Group(),
    c = shade(0xb9b4a6, 0.8 + speck(x, z, 1) * 0.3);
  g.position.set(x, 0, z);
  g.rotation.y = (speck(x, z, 2) - 0.5) * 0.14;
  if (i % 3) {
    put(g, 0.7, 0.18, 1.3, c, 0, 0.09, 0);
    put(g, 0.7, 0.55, 0.12, c, 0, 0.3, -0.66);
  } else {
    put(g, 0.6, 0.1, 1.1, shade(BARRO, 0.9), 0, 0.05, 0.1);
    put(g, 0.09, 0.85, 0.09, c, 0, 0.42, -0.5);
    put(g, 0.42, 0.09, 0.09, c, 0, 0.62, -0.5);
  }
  bake(g);
  S.add(g);
}
function plant(x, z, banana) {
  const g = new THREE.Group(),
    k = fix(0.85, 1.25);
  g.position.set(x, 0, z);
  if (banana) {
    cyl(0.09, 0.14, 1.5, 0x6d7a3a, 0, 0.75, 0, g);
    fronds(g, 5, 1.35, 0x5d8a34, 1.5, 0.75);
  } else {
    cyl(0.18, 0.28, 1.6 * k, 0x4a3626, 0, 0.8 * k, 0, g);
    leafBall(g, 1.25 * k, 0x37552a, 0, 2.35 * k, 0);
    for (let i = 0; i < 4; i++)
      leafBall(
        g,
        0.75 * k,
        0x2c4a26,
        Math.cos(i * 1.57) * 0.85 * k,
        fix(2, 2.9) * k,
        Math.sin(i * 1.57) * 0.85 * k,
      );
  }
  bake(g);
  S.add(g);
  aabb(x, z, 0.5, 0.5, { sight: true });
}

/* o horizonte acompanha a câmera, então fica sempre longe: serra em volta e a capital a oeste */
function buildFar() {
  const root = new THREE.Group(),
    flat = (c, o) => new THREE.MeshBasicMaterial({ color: c, fog: false, ...o }),
    mesh = (geo, m, x, y, z, p = root) => {
      const q = new THREE.Mesh(geo, m);
      q.position.set(x, y, z);
      p.add(q);
      return q;
    },
    // ângulo 0 = oeste, pra onde a rua aponta
    at = (a, r) => [-Math.cos(a) * r, Math.sin(a) * r];
  const ridge = flat(0x3d4352),
    hill = flat(0x2f3a36),
    tower = flat(0x1c2029),
    light = flat(0xe8b45a),
    fire = flat(0xff7a1a),
    smoke = flat(0x23232a, { transparent: true, opacity: 0.82, depthWrite: false });
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2,
      city = Math.cos(a) > 0.45,
      h = city ? 6 + speck(i, 1, 1) * 2 : 7 + speck(i, 2, 2) * 7,
      [x, z] = at(a, 67);
    mesh(
      new THREE.ConeGeometry(9 + speck(i, 3, 3) * 4, h, 5),
      city ? ridge : hill,
      x,
      h / 2 - 1.5,
      z,
    );
  }
  // o pico ao norte, com a capela branca lá em cima
  mesh(new THREE.ConeGeometry(14, 21, 6), hill, 6, 8.5, -65);
  mesh(new THREE.BoxGeometry(1.1, 0.9, 0.6), flat(0xd8d4c8), 6, 19.2, -63.5);
  // a capital: prédios, janelas acesas e focos de incêndio
  const COUNT = 150,
    towers = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), tower, COUNT),
    lights = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.2, 0.05), light, COUNT * 4),
    o = new THREE.Object3D(),
    win = new THREE.Object3D();
  let lit = 0;
  for (let i = 0; i < COUNT; i++) {
    const a = (speck(i, 4, 4) - 0.5) * 2,
      r = 54 + speck(i, 5, 5) * 11,
      h = 4 + speck(i, 6, 6) * (Math.abs(a) < 0.4 ? 15 : 8),
      w = 1 + speck(i, 7, 7) * 1.8,
      [x, z] = at(a, r);
    o.position.set(x, h / 2 - 1, z);
    o.rotation.set(0, Math.atan2(-x, -z), 0);
    o.scale.set(w, h, w);
    o.updateMatrix();
    towers.setMatrixAt(i, o.matrix);
    for (let k = 0; k < 4; k++)
      if (speck(i, k, 8) > 0.5) {
        win.position.set(
          (speck(i, k, 9) - 0.5) * w * 0.8,
          (speck(i, k, 10) - 0.5) * h * 0.9,
          w / 2 + 0.03,
        );
        win.position.applyEuler(o.rotation).add(o.position);
        win.rotation.copy(o.rotation);
        win.updateMatrix();
        lights.setMatrixAt(lit++, win.matrix);
      }
  }
  lights.count = lit;
  towers.frustumCulled = lights.frustumCulled = false;
  root.add(towers, lights);
  const flames = [],
    puffs = [];
  for (let c = 0; c < 7; c++) {
    const a = [-0.78, -0.45, -0.19, 0.03, 0.24, 0.5, 0.81][c],
      [x, z] = at(a, 54),
      base = 2.5 + speck(c, 1, 9) * 4;
    for (const [r, o] of [
      [2.2, 0.22],
      [4.5, 0.1],
    ]) {
      const halo = mesh(
        new THREE.CircleGeometry(r, 12),
        flat(0xff6a1a, {
          transparent: true,
          opacity: o,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
        x,
        base + 0.4,
        z,
      );
      halo.lookAt(0, base + 0.4, 0);
    }
    for (let k = 0; k < 4; k++)
      flames.push(
        mesh(
          new THREE.DodecahedronGeometry(0.55 + speck(c, k, 3) * 0.5, 0),
          fire,
          x + (k - 1.5) * 0.6,
          base + speck(c, k, 4),
          z + (speck(c, k, 5) - 0.5),
        ),
      );
    for (let k = 0; k < 9; k++)
      puffs.push({
        m: mesh(new THREE.DodecahedronGeometry(1, 0), smoke, x, base, z),
        x,
        z,
        base,
        k,
        c,
      });
  }
  const helis = [0, 1].map((i) => {
    const h = new THREE.Group(),
      m = flat(0x14171c);
    mesh(new THREE.BoxGeometry(1.5, 0.55, 0.6), m, 0, 0, 0, h);
    mesh(new THREE.BoxGeometry(1.3, 0.14, 0.14), m, -1.3, 0.1, 0, h);
    mesh(new THREE.BoxGeometry(0.1, 0.5, 0.08), m, -1.95, 0.25, 0, h);
    const rotor = mesh(new THREE.BoxGeometry(3, 0.04, 0.16), m, 0, 0.4, 0, h),
      lamp = mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), flat(0xff3b30), 0.2, -0.36, 0, h);
    root.add(h);
    return { h, rotor, lamp, i };
  });
  root.userData.global = true;
  S.add(root);
  farCity = { root, flames, puffs, helis, t: 0 };
}
function ravenaTick(dt) {
  if (MAP != 'ravena' || !farCity) return;
  const f = farCity;
  f.t += dt;
  f.root.position.set(C.position.x, 0, C.position.z);
  f.flames.forEach((m, i) =>
    m.scale.setScalar(0.8 + Math.sin(f.t * 9 + i * 2.3) * 0.22 + Math.sin(f.t * 23 + i) * 0.1),
  );
  for (const p of f.puffs) {
    const y = (f.t * 0.7 + p.k * 1.9 + p.c) % 17;
    p.m.position.set(p.x + y * y * 0.02, p.base + y, p.z + y * 0.22);
    p.m.scale.setScalar(0.5 + y * 0.14);
    p.m.rotation.y = f.t * 0.2 + p.k;
  }
  for (const h of f.helis) {
    const a = f.t * (0.09 + h.i * 0.03) + h.i * 3.3,
      cx = -44 + h.i * 6,
      rx = 9 + h.i * 3,
      rz = 16 - h.i * 5;
    h.h.position.set(cx + Math.cos(a) * rx, 12 + h.i * 3 + Math.sin(a * 2) * 0.6, Math.sin(a) * rz);
    h.h.rotation.y = Math.atan2(-Math.cos(a) * rz, -Math.sin(a) * rx);
    h.rotor.rotation.y = f.t * 24;
    h.lamp.visible = f.t % 1 < 0.5;
  }
}

function buildRavena() {
  seed = 11;
  fixtures = [];
  traps = [];
  homeDecor = [];
  roofs = [];
  survivors = [];
  gen = { on: false, fuel: 0, x: 0, z: 0 };
  lamp = null;
  HOUSES.length = 0;
  HOUSES.push(
    { x0: -23, x1: -12, z0: 23, z1: 32, tag: 'Sítio' },
    { x0: -6, x1: 5, z0: 13, z1: 22, tag: 'Casa da Dona Cida' },
    { x0: 13, x1: 24, z0: -8, z1: 1, tag: 'Casa paroquial' },
  );
  P.seen = HOUSES.map((h, i) => 'c' + i);

  box(96 + 40, 0.2, 96 + 40, 0x4b5230, 0, -0.11, 0);
  cobbles(-34, 34, 4, 10); // rua principal
  cobbles(-11, 11, -4, 4); // largo
  road(-19, -15.6, 10, 27); // estrada de barro até o sítio
  road(-19, -12, 25.4, 29);
  road(-48, -34, 5, 9);
  road(34, 48, 5, 9);
  road(9, 12, 10, 40);
  box(16.4, 0.016, 15, BARRO, 0, 0.008, -11.5).castShadow = false; // chão do adro
  fence(true, 48);
  // moita baixa na beirada oeste: fecha o caminho sem tapar a vista
  scatter(new THREE.DodecahedronGeometry(0.7, 0), 0x2f4426, 260, (o) => {
    o.position.set(-48 - fix(-0.3, 2.5), 0.25, fix(-48, 48));
    if (o.position.z > 4.5 && o.position.z < 9.5) return false;
    o.scale.set(fix(0.8, 1.5), fix(0.5, 1), fix(0.8, 1.5));
    return true;
  });
  RADIOS.ravena.forEach(([x, z, face]) => radioSet(x, z, face));

  church(0.8, -13);
  stoneWall(-8, -4.2, -1.4, -4.2);
  stoneWall(1.4, -4.2, 9, -4.2);
  stoneWall(-8, -19, -8, -4.2);
  stoneWall(9, -19, 9, -4.2);
  stoneWall(-8, -19, 9, -19);
  for (const x of [-1.5, 1.5]) {
    box(0.34, 1.5, 0.34, 0x8d877a, x, 0.75, -4.2);
    box(0.46, 0.14, 0.46, CAL, x, 1.55, -4.2);
  }
  [-6.6, -5.2, 6, 7.5].forEach((x, c) => {
    for (let r = 0; r < 4; r++) if (speck(c, r, 6) > 0.2) grave(x, -16.5 + r * 2.9, c + r);
  });
  // cruzeiro no largo
  box(0.9, 0.35, 0.9, 0x8d877a, 7.4, 0.17, 1.4);
  box(0.18, 3, 0.18, 0x4a3626, 7.4, 1.8, 1.4);
  box(1.2, 0.18, 0.18, 0x4a3626, 7.4, 2.7, 1.4);
  aabb(7.4, 1.4, 0.9, 0.9, {});

  // casas que dá pra entrar
  home(-23, 23, 0xeee2c4, 'n', 'A', true);
  porch(-23, -12, 23);
  home(-6, 13, 0x8fa8c0, 'n', 'B', false);
  home(13, -8, 0xd8b88a, 's', 'A', false);
  for (const d of homeDecor) decor(...d);
  HOUSES.forEach((h, i) => roof(h, TELHA[(i + 1) % TELHA.length], false));

  // casario na beira da rua
  [
    [-14, 0.4, 6, 5, 1, CAL],
    [-21.5, 0.4, 7, 5, 1, 0xe6c78f],
    [-29, 0.4, 6, 5, 1, 0xc9d8d0],
    [-13, 13.6, 5.4, 5, -1, 0xd8a890],
    [-27, 13.6, 6, 5, -1, CAL],
    [15.5, 13.6, 6, 5, -1, CAL],
    [23, 13.6, 7, 5, -1, 0xc8b8d0],
    [30.5, 13.6, 6, 5, -1, 0xe6c78f],
    [28.5, 0.4, 6, 5, 1, CAL],
    [-15, -11, 6, 6, 1, 0xc9d8d0],
    [-23, -12, 6, 6, 1, 0xd8a890],
    [17, -16, 7, 6, 1, CAL],
  ].forEach(([x, z, w, d, front, wall], i) => colonial(x, z, w, d, front, i, wall));
  signBoard('VENDA DO SEU BENTO', '#5a3a2a', 15.5, 2.45, 11.02, Math.PI);

  // quintais, mato e pedra
  [
    [-10, 11.5],
    [8, 12],
    [-20, -6],
    [-28, -6],
    [12, -14],
    [25, -12],
    [-12, -20],
    [3, -23],
    [-25, 20],
    [-9, 30],
    [-26, 34],
    [15, 24],
    [6, 27],
    [20, 32],
    [30, 24],
    [-33, -14],
    [34, -10],
    [-4, 34],
    [-18, 38],
    [2, -28],
  ].forEach(([x, z], i) => plant(x, z, i % 3 == 0));
  const free = (o, pad) => {
    const x = fix(-48, 48),
      z = fix(-48, 48);
    if ((z > 3.6 && z < 10.4) || (Math.abs(x) < 11.4 && z > -4.4 && z < 4.4) || indoors(x, z, pad))
      return false;
    if ((x > -19 && x < -15.6 && z > 10 && z < 27) || (x > -8 && x < 9 && z > -19 && z < -4))
      return false;
    o.position.set(x, 0, z);
    return true;
  };
  scatter(
    tuftGeometry(),
    0x6a7436,
    3800,
    (o) => free(o, 0.2) && ((o.rotation.y = fix(0, 6)), o.scale.setScalar(fix(0.6, 1.5)), true),
    THREE.DoubleSide,
  );
  scatter(
    new THREE.DodecahedronGeometry(0.12, 0),
    0x7a6a58,
    320,
    (o) =>
      free(o, 0.3) &&
      (o.position.setY(0.04), o.scale.set(fix(0.5, 1.6), fix(0.4, 0.9), fix(0.5, 1.6)), true),
  );
  scatter(new THREE.DodecahedronGeometry(2.1, 0), 0x24361f, 560, (o) => {
    const t = fix(-48 - 6, 48 + 6),
      out = 48 + fix(1.4, 7),
      side = fix(0, 4) | 0;
    if (side == 3 && Math.abs(t) < 40) return false; // a oeste fica aberto, pra vista
    o.position.set(side < 2 ? t : side == 2 ? out : -out, 1.2, side < 2 ? (side ? out : -out) : t);
    o.scale.setScalar(fix(0.7, 1.4));
    return true;
  });
  // céu de fim de tarde
  const dome = new THREE.SphereGeometry(70, 16, 10),
    pos = dome.attributes.position,
    colors = [];
  for (let i = 0; i < pos.count; i++) {
    const west = clamp(-pos.getX(i) / 70, 0, 1),
      low = 1 - clamp(pos.getY(i) / 34, 0, 1),
      c = new THREE.Color(0x3b4258).lerp(new THREE.Color(0xc8744a), low * (0.35 + west * 0.65));
    colors.push(c.r, c.g, c.b);
  }
  dome.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  sky = new THREE.Mesh(
    dome,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    }),
  );
  sky.renderOrder = -1;
  S.add(sky);
  buildFar();
  S.fog.near = 22;
  S.fog.far = 62;

  Object.assign(P, { x: -5, z: 6.6, yaw: -Math.PI / 2 });
  camYaw = -Math.PI / 2;
  camPitch = opts.fp ? -0.06 : 0.08;
}
