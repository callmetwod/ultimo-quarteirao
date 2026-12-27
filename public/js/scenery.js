'use strict';
// Cenário: céu, chão, mato, postes, telhados, árvores e carros. Só enfeite, sem colisão própria.

const SOUTH = 33; // rua de baixo
let roofs = [],
  sky = null,
  seed = 7;
// sorteio fixo: o bairro tem sempre a mesma cara
const fix = (a, b) => a + ((seed = (seed * 16807) % 2147483647) / 2147483647) * (b - a);

function onRoad(x, z) {
  return (
    Math.abs(x) < 2.6 ||
    Math.abs(z - 2) < 2.1 ||
    Math.abs(z - SOUTH) < 2.1 ||
    Math.abs(Math.abs(x) - AVENIDAS) < 2.3 ||
    Math.abs(Math.abs(z) - AVENIDAS) < 2.3 ||
    Math.abs(Math.abs(x) - ESTRADA) < 2.3 ||
    Math.abs(Math.abs(z) - RUA_NOVA) < 2.3
  );
}
const indoors = (x, z, pad) =>
  HOUSES.some((h) => x > h.x0 - pad && x < h.x1 + pad && z > h.z0 - pad && z < h.z1 + pad);

/* muitas cópias de uma peça só, em um desenho só */
/* small = detalhe miúdo, que só aparece de perto (LOD) */
function scatter(geo, color, count, place, side, small) {
  const material = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      flatShading: true,
      roughness: 1,
      side,
    }),
    o = new THREE.Object3D(),
    blocks = new Map(); // um InstancedMesh por bloco do mapa
  let n = 0;
  for (let tries = 0; n < count && tries < count * 3; tries++) {
    o.position.set(0, 0, 0);
    o.rotation.set(0, 0, 0);
    o.scale.set(1, 1, 1);
    if (!place(o)) continue;
    o.updateMatrix();
    // cor única ou uma lista: assim várias cores saem num desenho só
    const tone = Array.isArray(color) ? color[n % color.length] : color,
      c = new THREE.Color(tone).multiplyScalar(fix(0.8, 1.2)),
      key = chunkKey(o.position.x, o.position.z);
    if (!blocks.has(key)) blocks.set(key, []);
    blocks.get(key).push({ matrix: o.matrix.clone(), at: o.position.clone(), c });
    n++;
  }
  for (const [key, list] of blocks) {
    // mesma forma, mas com uma esfera própria para a câmera poder descartar o bloco
    const shape = new THREE.BufferGeometry();
    for (const name in geo.attributes) shape.setAttribute(name, geo.attributes[name]);
    shape.setIndex(geo.index);
    const bounds = new THREE.Box3();
    for (const item of list) bounds.expandByPoint(item.at);
    bounds.expandByScalar(4); // tamanho da peça maior (arbusto da mata)
    shape.boundingSphere = bounds.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.InstancedMesh(shape, material, list.length);
    list.forEach((item, i) => {
      m.setMatrixAt(i, item.matrix);
      m.setColorAt(i, item.c);
    });
    m.receiveShadow = true;
    const chunk = chunkFor(key);
    (small ? chunk.small : chunk.group).add(m);
    chunk.box.union(bounds);
  }
}

function tuftGeometry() {
  const v = [];
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26,
      x = Math.cos(a) * 0.09,
      z = Math.sin(a) * 0.09;
    v.push(x - 0.035, 0, z, x + 0.035, 0, z, x * 2.2, 0.2 + (i % 3) * 0.07, z * 2.2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

function ground() {
  const area = (N / 80) ** 2; // mesma densidade em mapa maior
  const flat = new THREE.CircleGeometry(1, 7).rotateX(-Math.PI / 2);
  const anywhere = (o, pad) => {
    const x = fix(-N, N),
      z = fix(-N, N);
    if (onRoad(x, z) || indoors(x, z, pad)) return false;
    // praça calçada não tem mato
    if (x > 22 && x < 46 && z > -59 && z < -45) return false;
    o.position.set(x, 0, z);
    return true;
  };
  // manchas de terra e grama seca
  scatter(flat, [0x4a4a30, 0x4b4334, 0x37452c], 1440 * area, (o) => {
    if (!anywhere(o, 2.2)) return false;
    o.position.y = fix(0.002, 0.006);
    o.scale.setScalar(fix(0.6, 1.9));
    return true;
  });
  scatter(
    tuftGeometry(),
    0x66703c,
    10000 * area,
    (o) => {
      if (!anywhere(o, 0.2)) return false;
      o.rotation.y = fix(0, 6);
      o.scale.setScalar(fix(0.6, 1.5));
      return true;
    },
    THREE.DoubleSide,
    true,
  );
  scatter(
    new THREE.DodecahedronGeometry(0.12, 0),
    0x6b6a62,
    1000 * area,
    (o) => {
      if (!anywhere(o, 0.3)) return false;
      o.position.y = 0.04;
      o.scale.set(fix(0.5, 1.6), fix(0.4, 0.9), fix(0.5, 1.6));
      o.rotation.y = fix(0, 6);
      return true;
    },
    undefined,
    true,
  );
  // lixo espalhado no asfalto e nas calçadas
  const plate = new THREE.BoxGeometry(0.2, 0.012, 0.14);
  scatter(
    plate,
    [0x9a9384, 0x5e4b3a, 0x3d5560],
    600 * area,
    (o) => {
      const along = fix(-N, N),
        across = fix(-3.4, 3.4);
      o.position.set(across, 0.025, along);
      if (fix(0, 1) < 0.5) o.position.set(along, 0.028, 2 + across * 0.8);
      o.rotation.y = fix(0, 6);
      return true;
    },
    undefined,
    true,
  );
  // rachaduras
  scatter(
    new THREE.BoxGeometry(0.9, 0.006, 0.035),
    0x17181a,
    380 * area,
    (o) => {
      o.position.set(fix(-1.8, 1.8), 0.019, fix(-N, N));
      if (fix(0, 1) < 0.5) o.position.set(fix(-N, N), 0.022, 2 + fix(-1.3, 1.3));
      o.rotation.y = fix(0, 6);
      return true;
    },
    undefined,
    true,
  );
  // faixas e calçadas
  for (let i = -N + 1; i < N; i += 3) {
    if (Math.abs(i - 2) > 2.5) box(0.14, 0.006, 1.3, 0x9c8c52, 0, 0.022, i).castShadow = false;
    if (Math.abs(i) > 2.5) box(1.3, 0.006, 0.14, 0x9c8c52, i, 0.025, 2).castShadow = false;
  }
  for (let i = -N + 1; i < N; i += 3)
    if (Math.abs(i) > 2.5) box(1.3, 0.006, 0.14, 0x9c8c52, i, 0.026, SOUTH).castShadow = false;
  for (const s of [-2.4, 2.4])
    for (const [z, len] of [
      [(-N + 0.2) / 2, N + 0.2],
      [(N + 3.8) / 2, N - 3.8],
    ])
      box(0.7, 0.05, len, 0x5b5b57, s, 0.025, z).castShadow = false;
}

function poles() {
  for (let z = -52; z <= 52; z += 13) {
    if (Math.abs(z - SOUTH) < 4) continue;
    if (Math.abs(z - 2) < 4) continue;
    cyl(0.07, 0.1, 4.4, 0x3b332a, 3, 2.2, z);
    box(1, 0.08, 0.08, 0x3b332a, 3, 4.15, z);
    box(0.5, 0.07, 0.12, 0x2a2e31, 2.55, 3.85, z);
    box(0.22, 0.05, 0.14, 0xd8c98a, 2.35, 3.8, z);
    aabb(3, z, 0.25, 0.25, { sight: true });
  }
  for (const x of [2.6, 3.4]) {
    const wire = box(0.015, 0.015, 104, 0x111214, x, 4.18, 0);
    wire.castShadow = false;
  }
}

/* coisas de rua brasileira */
function orelhao(x, z, rot) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  cyl(0.06, 0.06, 1.5, 0x8a8d90, 0, 0.75, -0.2, g);
  // a concha
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(0.52, 10, 8, Math.PI * 0.92, Math.PI * 1.16),
    new THREE.MeshStandardMaterial({ color: 0xd8701e, flatShading: true, side: THREE.DoubleSide }),
  );
  shell.position.set(0, 1.62, 0);
  shell.scale.y = 1.15;
  g.add(shell);
  box(0.22, 0.34, 0.1, 0x2f5f9a, 0, 1.42, -0.2, g);
  box(0.06, 0.2, 0.08, 0x17181a, 0.16, 1.4, -0.14, g);
  S.add(g);
  aabb(x, z, 0.4, 0.4, {});
}
function busStop(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  for (const d of [-0.9, 0.9]) box(0.08, 2.1, 0.08, 0x3a4046, d, 1.05, 0, g);
  box(2.2, 0.08, 1, 0x3d6a8a, 0, 2.14, 0.2, g);
  box(1.6, 0.08, 0.4, 0x8a6a45, 0, 0.46, 0.12, g);
  box(1.9, 0.9, 0.05, 0x9a9384, 0, 1.2, -0.04, g);
  bake(g);
  S.add(g);
  aabb(x, z, 2, 0.3, {});
}
function barTable(x, z) {
  const g = new THREE.Group(),
    red = 0xb0302a;
  g.position.set(x, 0, z);
  box(0.62, 0.04, 0.62, red, 0, 0.68, 0, g);
  cyl(0.03, 0.03, 0.66, 0xd8d0b8, 0, 0.34, 0, g);
  for (const s of [-1, 1]) {
    box(0.36, 0.04, 0.36, red, s * 0.6, 0.42, 0, g);
    box(0.04, 0.45, 0.36, red, s * 0.76, 0.66, 0, g);
    for (const a of [-0.15, 0.15])
      for (const b of [-0.15, 0.15]) box(0.04, 0.42, 0.04, red, s * 0.6 + a, 0.21, b, g);
  }
  cyl(0.035, 0.045, 0.2, 0x5a3a1a, 0.1, 0.8, 0.08, g);
  bake(g);
  S.add(g);
}
function streetSign(text, x, z, rot) {
  cyl(0.04, 0.04, 2.3, 0x6e7276, x, 1.15, z);
  signBoard(text, '#1d4e8a', x, 2.45, z, rot);
  const [face, back] = S.children.slice(-2);
  face.scale.set(0.55, 0.55, 1);
  back.scale.set(0.55, 0.55, 1);
  // a placa de rua se lê dos dois lados
  const other = face.clone();
  other.rotation.y += Math.PI;
  other.position.x -= Math.sin(rot) * 0.1;
  other.position.z -= Math.cos(rot) * 0.1;
  S.add(other);
}
function streetLife() {
  orelhao(-3.3, 8, Math.PI / 2);
  orelhao(3.6, -19, -Math.PI / 2);
  busStop(10, -0.4);
  streetSign('RUA DAS MANGUEIRAS', -3.1, -0.3, 0);
  streetSign('AV. BRASIL', 3.1, 30.6, Math.PI);
  signBoard('BAR DO ZÉ', '#8a2f26', -24.5, 2.48, 25.62, 0);
  for (const x of [-26.5, -22.5]) barTable(x, 26.6);
  for (const [x, z] of [
    [0, 12],
    [0, -26],
  ]) {
    for (let i = -2; i <= 2; i++)
      box(0.8, 0.05, 0.5, i % 2 ? 0x3a3c3f : 0xc9a82e, i * 0.8, 0.02, z);
  }
  // meio-fio pintado de branco
  for (const s of [-2.05, 2.05])
    for (let z = -N + 1; z < N; z += 2)
      if (Math.abs(z - 2) > 2.5 && Math.abs(z - SOUTH) > 2.5)
        box(0.12, 0.09, 1, 0xb9b6a8, s, 0.045, z).castShadow = false;
}

/* telhado de duas águas com beiral; some quando você entra */
/* caixa d'água azul: some junto com o telhado */
function waterTank(g, m, x, y, z) {
  const blue = m.clone();
  blue.color.setHex(0x2f6fa8);
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.46, 0.7, 10), blue),
    lid = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.6, 0.16, 10), blue);
  tank.position.set(x, y + 0.35, z);
  lid.position.set(x, y + 0.78, z);
  g.add(tank, lid);
  return blue;
}
function slab(h) {
  const w = h.x1 - h.x0 + 1.1,
    d = h.z1 - h.z0 + 1.1,
    g = new THREE.Group(),
    m = new THREE.MeshStandardMaterial({
      color: 0x8c867a,
      flatShading: true,
      roughness: 1,
      transparent: true,
    });
  const add = (bw, bh, bd, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    g.add(mesh);
  };
  add(w, 0.16, d, 0, 0.08, 0);
  for (const s of [-1, 1]) {
    add(w, 0.36, 0.14, 0, 0.3, (s * d) / 2);
    add(0.14, 0.36, d, (s * w) / 2, 0.3, 0);
  }
  // vergalhão esperando o segundo andar
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      add(0.26, 0.6, 0.26, sx * (w / 2 - 0.2), 0.45, sz * (d / 2 - 0.2));
      for (const k of [-0.07, 0.07])
        add(0.03, 0.5, 0.03, sx * (w / 2 - 0.2) + k, 0.98, sz * (d / 2 - 0.2) - k);
    }
  add(1, 0.3, 1, -w / 4, 0.3, -d / 4);
  const blue = waterTank(g, m, -w / 4, 0.45, -d / 4);
  g.position.set((h.x0 + h.x1) / 2, WH, (h.z0 + h.z1) / 2);
  S.add(g);
  roofs.push({ h, g, m, extra: [blue] });
}
function roof(h, color, tank) {
  const w = h.x1 - h.x0 + 0.9,
    d = h.z1 - h.z0 + 0.9,
    alongX = w >= d,
    len = alongX ? w : d,
    span = alongX ? d : w,
    top = Math.min(1.7, span * 0.24),
    g = new THREE.Group(),
    m = new THREE.MeshStandardMaterial({
      color,
      flatShading: true,
      roughness: 1,
      side: THREE.DoubleSide,
      transparent: true,
    });
  const a = len / 2,
    b = span / 2,
    v = [
      [-a, 0, -b],
      [a, 0, -b],
      [a, top, 0],
      [-a, 0, -b],
      [a, top, 0],
      [-a, top, 0],
      [-a, top, 0],
      [a, top, 0],
      [a, 0, b],
      [-a, top, 0],
      [a, 0, b],
      [-a, 0, b],
      [-a, 0, -b],
      [-a, top, 0],
      [-a, 0, b],
      [a, 0, -b],
      [a, 0, b],
      [a, top, 0],
    ],
    geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, m);
  mesh.castShadow = true;
  g.add(mesh);
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(len, 0.1, 0.18), m);
  ridge.position.y = top;
  g.add(ridge);
  // fiadas de telha
  for (const side of [-1, 1])
    for (let k = 1; k < 4; k++) {
      const row = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.07), m);
      row.position.set(0, (top * k) / 4 + 0.02, side * b * (1 - k / 4));
      g.add(row);
    }
  const extra = tank ? [waterTank(g, m, a * 0.45, top * 0.5, -b * 0.4)] : [];
  g.position.set((h.x0 + h.x1) / 2, WH, (h.z0 + h.z1) / 2);
  if (!alongX) g.rotation.y = Math.PI / 2;
  S.add(g);
  roofs.push({ h, g, m, extra });
}

function leafBall(g, r, color, x, y, z, sy = 0.75) {
  const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), mat(color));
  m.position.set(x, y, z);
  m.scale.y = sy;
  m.rotation.y = fix(0, 6);
  m.castShadow = true;
  g.add(m);
}
function fronds(g, n, len, color, y, droop) {
  for (let i = 0; i < n; i++) {
    const arm = new THREE.Group();
    arm.position.y = y;
    arm.rotation.y = (i / n) * 6.28 + fix(0, 0.5);
    g.add(arm);
    box(len * 0.55, 0.05, 0.34, color, len * 0.27, 0.12, 0, arm).rotation.z = 0.35;
    box(len * 0.55, 0.05, 0.22, shade(color, 0.85), len * 0.72, 0.02, 0, arm).rotation.z = -droop;
  }
}
/* nada de árvore no asfalto, na calçada, na porta de ninguém nem em cima de muro */
const badTree = (x, z) =>
  Math.abs(x) < 3.6 ||
  Math.abs(z - 2) < 2.9 ||
  Math.abs(z - SOUTH) < 2.9 ||
  indoors(x, z, 1.6) ||
  Math.abs(Math.abs(x) - AVENIDAS) < 3 ||
  Math.abs(Math.abs(z) - AVENIDAS) < 3 ||
  Math.abs(Math.abs(x) - ESTRADA) < 3 ||
  Math.abs(Math.abs(z) - RUA_NOVA) < 3 ||
  CLEARINGS.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1) ||
  doors.some((o) => Math.hypot(o.x - x, o.z - z) < 3) ||
  LOTS.some(
    ([x0, x1, z0, z1]) =>
      x > x0 - 1 &&
      x < x1 + 1 &&
      z > z0 - 1 &&
      z < z1 + 1 &&
      !(x > x0 + 0.9 && x < x1 - 0.9 && z > z0 + 0.9 && z < z1 - 0.9),
  );
function tree(x, z) {
  const k = fix(0.85, 1.25),
    kind = fix(0, 1),
    g = new THREE.Group();
  if (badTree(x, z)) return;
  g.position.set(x, 0, z);
  if (kind < 0.35 && inLot(x, z)) {
    // bananeira, só em quintal
    for (const [dx, dz, s] of [
      [0, 0, 1],
      [0.35, 0.2, 0.7],
      [-0.25, 0.3, 0.55],
    ]) {
      const p = new THREE.Group();
      p.position.set(dx, 0, dz);
      p.scale.setScalar(s * k);
      g.add(p);
      cyl(0.09, 0.14, 1.5, 0x6d7a3a, 0, 0.75, 0, p);
      fronds(p, 5, 1.35, 0x5d8a34, 1.5, 0.75);
    }
  } else {
    // mangueira: tronco curto e copa cheia
    cyl(0.18, 0.28, 1.6 * k, 0x4a3626, 0, 0.8 * k, 0, g);
    const green = [0x2c4a26, 0x37552a, 0x425a2c][fix(0, 3) | 0];
    leafBall(g, 1.25 * k, green, 0, 2.35 * k, 0);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + fix(0, 1);
      leafBall(
        g,
        0.75 * k,
        shade(green, 0.9 + i * 0.07),
        Math.cos(a) * 0.85 * k,
        fix(2, 2.9) * k,
        Math.sin(a) * 0.85 * k,
      );
    }
  }
  bake(g);
  S.add(g);
  aabb(x, z, 0.6, 0.6, { sight: true });
}

let cars = []; // onde estão, pro alarme
function car(x, z, color, type = 'sedan') {
  cars.push({ x, z });
  carModel(x, z, color, type, 0);
  aabb(x, z, 2, 3, { sight: true });
}

function horizon() {
  // mata fechada do lado de fora da cerca
  const bush = new THREE.DodecahedronGeometry(2.1, 0);
  scatter(bush, 0x24361f, (1060 * N) / 80, (o) => {
    const t = fix(-N - 6, N + 6),
      out = N + fix(1.4, 7),
      side = fix(0, 4) | 0;
    o.position.set(side < 2 ? t : side == 2 ? out : -out, 1.2, side < 2 ? (side ? out : -out) : t);
    o.scale.setScalar(fix(0.7, 1.4));
    return true;
  });
  const g = new THREE.SphereGeometry(70, 16, 10),
    pos = g.attributes.position,
    colors = [];
  for (let i = 0; i < pos.count; i++) {
    const k = clamp(pos.getY(i) / 40, 0, 1),
      v = 1 - k * 0.45;
    colors.push(v, v, v);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  sky = new THREE.Mesh(
    g,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }),
  );
  sky.scale.setScalar(0.72);
  sky.userData.global = true;
  S.add(sky);
  // a neblina fecha nos 42 m: não adianta desenhar o que está muito além
  C.far = 54;
  C.updateProjectionMatrix();
}

function buildScenery() {
  seed = 7;
  roofs = [];
  ground();
  poles();
  streetLife();
  const clay = [0x9a4a32, 0x8c4230, 0xa8563a, 0x7e3e2e],
    lajes = [1, 3, 11, 14, 16];
  HOUSES.forEach((h, i) => {
    if (lajes.includes(i)) slab(h);
    // comércio grande usa telha de fibrocimento
    else if (h.name && h.name != 'Delegacia') roof(h, 0x72767a, false);
    else roof(h, clay[i % clay.length], i % 2 == 0);
  });
  horizon();
}

function sceneryTick(dt) {
  if (!sky) return;
  sky.position.set(C.position.x, 0, C.position.z);
  sky.material.color.copy(S.fog.color);
  for (const r of roofs) {
    const hide =
      C.position.y > WH - 0.1 &&
      C.position.x > r.h.x0 - 0.6 &&
      C.position.x < r.h.x1 + 0.6 &&
      C.position.z > r.h.z0 - 0.6 &&
      C.position.z < r.h.z1 + 0.6;
    const o = clamp(r.m.opacity + (hide ? -dt * 8 : dt * 3), 0, 1);
    r.m.opacity = o;
    for (const e of r.extra) e.opacity = o;
    r.g.visible = o > 0.02;
  }
}
