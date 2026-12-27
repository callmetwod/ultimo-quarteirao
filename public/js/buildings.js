'use strict';
// Visual das construções, móveis e carros (caixote detalhado). Sem colisão: isso fica no world.js

const put = (p, w, h, d, c, x, y, z) => box(w, h, d, c, x, y, z, p);
const speck = (x, z, k) => Math.abs(Math.sin(x * 127.1 + z * 311.7 + k * 74.7) * 43758.5453) % 1;

const WH = 2.7; // pé-direito
/* um bloco de parede; out = lados que dão pra rua, inn = lados de dentro (pintados) */
function wallBlock(p, x, z, col, out, style, inn = [], paint, tile) {
  const dark = shade(col, 0.66),
    light = shade(col, 1.16);
  put(p, 1, WH, 1, col, x, WH / 2, z);
  put(p, 1.04, 0.24, 1.04, shade(col, 0.5), x, 0.12, z);
  put(p, 1.04, 0.12, 1.04, dark, x, WH - 0.04, z);
  // por dentro: parede pintada, rodapé e, em cozinha e comércio, meia parede de azulejo
  for (const [dx, dz] of inn) {
    const lay = (h, c, y, t) =>
      put(p, dz ? 1 : t, h, dz ? t : 1, c, x + dx * (0.5 + t / 2), y, z + dz * (0.5 + t / 2));
    lay(WH, paint, WH / 2, 0.012);
    lay(0.12, shade(paint, 0.55), 0.06, 0.03);
    if (tile)
      for (let r = 0; r < 4; r++)
        for (let i = 0; i < 4; i++)
          put(
            p,
            dz ? 0.23 : 0.02,
            0.27,
            dz ? 0.02 : 0.23,
            (r + i) % 2 ? tile : shade(tile, 1.12),
            x + dx * 0.525 + (dz ? -0.375 + i * 0.25 : 0),
            0.27 + r * 0.29,
            z + dz * 0.525 + (dz ? 0 : -0.375 + i * 0.25),
          );
  }
  for (const [dx, dz] of out) {
    // peça encostada na face: larga ao longo da parede, fina pra fora
    const face = (w, h, c, along, y, t = 0.025) =>
      put(
        p,
        dz ? w : t,
        h,
        dz ? t : w,
        c,
        x + dx * (0.5 + t / 2) + (dz ? along : 0),
        y,
        z + dz * (0.5 + t / 2) + (dz ? 0 : along),
      );
    if (style == 'brick')
      for (let row = 0; row < 8; row++)
        for (let i = 0; i < 2; i++) {
          const k = speck(x, z, row * 2 + i);
          face(
            0.44,
            0.23,
            shade(col, 0.85 + k * 0.3),
            -0.24 + i * 0.48 + (row % 2 ? 0.06 : -0.06),
            0.39 + row * 0.29,
          );
        }
    else if (style == 'plaster') {
      // barrado pintado embaixo, reboco descascado mostrando o tijolo
      face(1, 0.62, shade(col, 0.58), 0, 0.55, 0.03);
      face(1, 0.05, shade(col, 1.3), 0, 0.88, 0.035);
      if (speck(x, z, 1) < 0.16) {
        const a = speck(x, z, 2) * 0.4 - 0.2;
        face(0.42, 0.36, 0x9a8f80, a, 1.35, 0.012);
        face(0.3, 0.24, 0xb0603a, a, 1.33, 0.02);
      }
    } else
      for (let row = 0; row < 7; row++)
        face(1, 0.3, shade(col, 0.92 + speck(x, z, row) * 0.18), 0, 0.42 + row * 0.355, 0.03);
    if (speck(x, z, 9) < 0.12)
      face(0.2, 0.5, shade(col, 0.6), speck(x, z, 8) * 0.6 - 0.3, 0.5, 0.04);
  }
  if (out.length > 1) put(p, 1.1, WH, 1.1, light, x, WH / 2, z).scale.set(0.985, 0.999, 0.985);
}

const FLOORS = {
  frio: [0x9a978c, 0x7d7a72],
  ceramica: [0xb5825a, 0xa5744f],
  claro: [0xc4bba4, 0xb3aa92],
};
function floorBoards(p, x0, z0, w, d, tiles) {
  if (tiles) {
    const [a, c] = FLOORS[tiles] || FLOORS.frio;
    for (let i = 0; i < (w - 1) * 2; i++)
      for (let j = 0; j < (d - 1) * 2; j++)
        put(p, 0.485, 0.04, 0.485, (i + j) % 2 ? a : c, x0 + 0.25 + i / 2, 0.03, z0 + 0.25 + j / 2);
    put(p, w - 1, 0.02, d - 1, 0x4a443a, x0 + (w - 1) / 2, 0.012, z0 + (d - 1) / 2);
    return;
  }
  for (let j = 0; j < (d - 1) * 3; j++) {
    const z = z0 + (j + 0.5) / 3,
      cut = 0.2 + speck(x0, j, 3) * 0.6,
      len = w - 1;
    put(
      p,
      len * cut - 0.03,
      0.04,
      0.31,
      shade(0x6a4f37, 0.85 + speck(x0, j, 1) * 0.3),
      x0 + (len * cut) / 2,
      0.03,
      z,
    );
    put(
      p,
      len * (1 - cut),
      0.04,
      0.31,
      shade(0x6a4f37, 0.85 + speck(x0, j, 2) * 0.3),
      x0 + len * cut + (len * (1 - cut)) / 2,
      0.03,
      z,
    );
  }
  put(p, w - 1, 0.02, d - 1, 0x241a12, x0 + (w - 1) / 2, 0.012, z0 + (d - 1) / 2);
}

/* placa com letreiro em cima da porta */
const signs = [];
function signBoard(text, color, x, y, z, rot) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 112;
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.fillRect(0, 0, 512, 112);
  g.strokeStyle = '#d8d0b8';
  g.lineWidth = 6;
  g.strokeRect(9, 9, 494, 94);
  g.fillStyle = '#e8e0c8';
  let size = 62;
  do g.font = '700 ' + size + 'px system-ui, sans-serif';
  while (g.measureText(text).width > 468 && --size > 24);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 256, 60);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 0.57),
    new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), roughness: 1 }),
  );
  m.position.set(x, y, z);
  m.rotation.y = rot;
  S.add(m);
  const back = put(
    S,
    2.7,
    0.66,
    0.06,
    0x23201c,
    x - Math.sin(rot) * 0.05,
    y,
    z - Math.cos(rot) * 0.05,
  );
  back.rotation.y = rot;
  if (y > 2.46) signs.push({ m, back, x, z, rot });
}
/* quem está logo atrás de uma fachada não vê a placa na frente da câmera */
function hideSigns() {
  for (const s of signs) {
    const dx = P.x - s.x,
      dz = P.z - s.z,
      front = dx * Math.sin(s.rot) + dz * Math.cos(s.rot);
    s.m.visible = s.back.visible = !(front < 0 && Math.hypot(dx, dz) < 3.2);
  }
}

/* ---------- portas e janelas ---------- */
function gateModel(o) {
  const iron = 0x2a3236;
  for (const d of [-1, 1]) put(o.g, 0.14, 1.5, 0.3, 0x8a857a, d * 0.52, 0.75, 0);
  o.leaf = new THREE.Group();
  o.leaf.position.x = -0.45;
  o.leaf.userData.keep = true;
  o.g.add(o.leaf);
  for (let i = 0; i < 7; i++) {
    put(o.leaf, 0.045, 1.3, 0.045, iron, 0.04 + i * 0.137, 0.72, 0);
    put(o.leaf, 0.07, 0.07, 0.07, iron, 0.04 + i * 0.137, 1.4, 0).rotation.z = 0.78;
  }
  for (const y of [0.18, 1.2]) put(o.leaf, 0.9, 0.06, 0.06, iron, 0.45, y, 0);
  bake(o.leaf);
  bake(o.g);
}
function doorModel(o, col) {
  const wood = o.inner ? 0x8a6a4a : 0x6a472e,
    frame = o.inner ? 0x5a4432 : shade(col, 0.55),
    deep = o.inner ? 0.18 : 0.3,
    s = o.side || 1; // 1 = dobradiça à esquerda; -1 = à direita (porta dupla)
  // na porta dupla não existe batente no meio
  for (const d of [-1, 1]) if (o.side !== d) put(o.g, 0.07, 2.16, deep, frame, d * 0.5, 1.08, 0);
  put(o.g, o.side ? 1 : 1.06, 0.16, deep + 0.04, frame, 0, 2.12, 0);
  if (o.inner) put(o.g, 1.14, WH - 2.2, 0.14, o.inner, 0, (WH + 2.2) / 2, 0);
  else {
    put(o.g, 1, WH - 2.2, 0.5, shade(col, 0.92), 0, (WH + 2.2) / 2, 0);
    put(o.g, 1.02, 0.12, 0.54, shade(col, 0.66), 0, WH - 0.04, 0);
    put(o.g, 1, 0.05, 0.6, 0x5a564e, 0, 0.025, 0);
  }
  o.leaf = new THREE.Group();
  o.leaf.position.x = -0.48 * s;
  o.leaf.userData.keep = true;
  o.g.add(o.leaf);
  put(o.leaf, 0.95, 2.0, 0.1, wood, 0.48 * s, 1.02, 0);
  for (const y of [0.52, 1.46])
    for (const x of [0.26, 0.7]) put(o.leaf, 0.3, 0.66, 0.13, shade(wood, 0.78), x * s, y, 0);
  put(o.leaf, 0.07, 0.07, 0.22, 0xc9b26a, 0.85 * s, 1, 0);
  put(o.leaf, 0.05, 0.14, 0.16, 0x3a3a38, 0.85 * s, 0.84, 0);
  bake(o.leaf);
  bake(o.g);
}
function windowModel(o, col) {
  // grade de ferro só onde tem: segura qualquer um do lado de fora
  if (o.barred) {
    for (const x of [-0.36, -0.22, -0.08, 0.08, 0.22, 0.36])
      put(o.g, 0.032, 0.84, 0.032, 0x23282b, x, 1.36, o.out * 0.3);
    for (const y of [0.98, 1.36, 1.74]) put(o.g, 0.88, 0.035, 0.04, 0x23282b, 0, y, o.out * 0.3);
  }
  const wall = shade(col, 0.92),
    frame = 0xb5ad98;
  put(o.g, 1, 0.9, 0.5, wall, 0, 0.45, 0);
  put(o.g, 1.02, 0.24, 0.54, shade(col, 0.5), 0, 0.12, 0);
  put(o.g, 1, WH - 1.8, 0.5, wall, 0, (WH + 1.8) / 2, 0);
  put(o.g, 1.02, 0.12, 0.54, shade(col, 0.66), 0, WH - 0.04, 0);
  put(o.g, 1.06, 0.08, 0.66, frame, 0, 0.93, 0);
  put(o.g, 1.02, 0.07, 0.56, frame, 0, 1.79, 0);
  for (const d of [-1, 1]) put(o.g, 0.07, 0.9, 0.56, frame, d * 0.47, 1.35, 0);
  o.glass = new THREE.Group();
  o.glass.userData.keep = true;
  o.g.add(o.glass);
  const pane = put(o.glass, 0.9, 0.82, 0.04, 0x9fc4d4, 0, 1.36, 0);
  pane.material = new THREE.MeshStandardMaterial({
    color: 0x9fc4d4,
    transparent: true,
    opacity: 0.3,
  });
  pane.castShadow = false;
  put(o.glass, 0.045, 0.82, 0.07, frame, 0, 1.36, 0);
  put(o.glass, 0.9, 0.045, 0.07, frame, 0, 1.4, 0);
  bake(o.g);
}
// cacos que sobram na moldura
function shards(o) {
  [
    [-0.34, 1.05, 0.7],
    [0.3, 1.02, -0.5],
    [0.36, 1.68, 2.6],
    [-0.3, 1.7, 3.5],
    [0.05, 1.01, 0.1],
  ].forEach(([x, y, r]) => {
    const s = put(o.g, 0.2, 0.09, 0.03, 0x9fc4d4, x, y, 0);
    s.rotation.z = r;
  });
}

/* ---------- móveis ---------- */
const GLASS = new THREE.MeshStandardMaterial({
  color: 0xbfe0ea,
  transparent: true,
  opacity: 0.16,
  depthWrite: false,
});
/* filtro de barro */
function clayFilter(g, y) {
  const clay = 0xb0663f;
  cyl(0.13, 0.11, 0.2, clay, -0.18, y + 0.1, 0, g, 9);
  cyl(0.12, 0.13, 0.2, shade(clay, 1.12), -0.18, y + 0.3, 0, g, 9);
  cyl(0.05, 0.13, 0.07, shade(clay, 0.8), -0.18, y + 0.44, 0, g, 9);
  box(0.03, 0.03, 0.08, 0xd8d0b8, -0.18, y + 0.07, 0.14, g);
}
function cabinetModel(o, kind) {
  const k = o.k,
    w = k.w,
    h = k.h,
    dp = 0.6,
    c = k.c,
    g = o.g,
    dk = shade(c, 0.72),
    lt = shade(c, 1.2),
    open = o.show;
  put(g, w, h, 0.07, dk, 0, h / 2, -dp / 2);
  for (const d of [-1, 1]) put(g, 0.07, h, dp, c, (d * w) / 2, h / 2, 0);
  put(g, w + 0.04, 0.07, dp + 0.04, lt, 0, h, 0);
  put(g, w, 0.09, dp, dk, 0, 0.05, 0);
  o.shelves = h > 1.6 ? [0.12, 0.62, 1.12] : h > 1 ? [0.12, 0.62] : [0.12, 0.45];
  o.shelves.slice(1).forEach((y) => put(g, w - 0.08, 0.04, dp - 0.08, lt, 0, y, 0));
  if (kind == 'cozinha') {
    put(g, w + 0.1, 0.08, dp + 0.12, 0x8d8a80, 0, h + 0.05, 0.02);
    put(g, 0.42, 0.03, 0.32, 0x55585c, -0.12, h + 0.095, 0);
    put(g, 0.04, 0.22, 0.04, 0xb8bec4, -0.12, h + 0.2, -0.2);
    put(g, 0.04, 0.04, 0.16, 0xb8bec4, -0.12, h + 0.31, -0.13);
    put(g, 0.16, 0.14, 0.16, 0x8c3a2f, 0.26, h + 0.16, -0.08);
  } else if (kind == 'roupa') {
    put(g, w + 0.12, 0.1, dp + 0.1, dk, 0, h + 0.08, 0);
    put(g, 0.44, 0.18, 0.34, 0x8a6a45, 0.16, h + 0.22, 0);
  } else if (kind == 'ferramentas') {
    put(g, 0.5, 0.18, 0.26, 0xb03a2e, -0.14, h + 0.13, 0);
    put(g, 0.3, 0.04, 0.05, 0x2a2d31, -0.14, h + 0.25, 0);
    put(g, 0.14, 0.14, 0.14, 0x6c7176, 0.26, h + 0.11, 0.05);
  } else if (kind == 'militar') {
    for (const d of [-0.28, 0.28]) put(g, 0.08, h + 0.02, dp + 0.08, 0x2f3822, d, h / 2 + 0.05, 0);
    put(g, 0.3, 0.02, 0.3, 0xe8e2cc, 0, h + 0.045, 0);
  } else if (kind == 'comoda') {
    put(g, 0.14, 0.24, 0.14, 0xd8c98a, -0.22, h + 0.16, 0);
    put(g, 0.04, 0.1, 0.04, 0x3a3a38, -0.22, h + 0.06, 0);
    put(g, 0.3, 0.05, 0.22, 0x3d5560, 0.18, h + 0.06, 0.04);
  } else if (kind == 'estante')
    [0x8c3a2f, 0x3d5560, 0x6d7a3a, 0xc9a45c, 0x5a3a5e, 0x8c3a2f].forEach((col, i) =>
      put(
        g,
        0.085,
        0.24 + (i % 3) * 0.04,
        0.22,
        col,
        -0.32 + i * 0.1,
        h + 0.16 + (i % 3) * 0.02,
        -0.05,
      ),
    );
  else if (kind == 'geladeira') {
    put(g, w + 0.02, 0.14, dp, c, 0, h + 0.08, 0);
    put(g, w - 0.2, 0.08, 0.02, 0x3a3f44, 0, 0.05, dp / 2 + 0.02);
  }

  o.door = new THREE.Group();
  o.door.position.set(-w / 2, 0, dp / 2 + 0.03);
  o.door.userData.keep = true;
  g.add(o.door);
  const door = (dw, dh, dd, col, x, y, z = 0) => put(o.door, dw, dh, dd, col, w / 2 + x, y, z);
  if (open) {
    // só a moldura: dá pra ver o que tem dentro
    for (const d of [-1, 1]) door(0.06, h, 0.05, dk, (d * (w - 0.06)) / 2, h / 2);
    for (const y of [0.04, h - 0.04]) door(w, 0.08, 0.05, dk, 0, y);
    if (o.glassDoor) {
      door(0.05, 0.7, 0.07, 0x3a3f44, w / 2 - 0.1, h * 0.55, 0.05);
      door(w, 0.18, 0.06, 0x2f8a46, 0, h - 0.12, 0.01);
    }
  } else {
    door(w, h, 0.06, c, 0, h / 2);
    if (kind == 'geladeira') {
      door(w, 0.025, 0.08, 0x55595e, 0, h * 0.68);
      for (const [y, len] of [
        [h * 0.82, 0.26],
        [h * 0.48, 0.46],
      ])
        door(0.05, len, 0.07, 0x3a3f44, w / 2 - 0.1, y, 0.05);
      door(0.09, 0.07, 0.02, 0xb03a2e, -0.2, h * 0.86, 0.04);
      door(0.07, 0.09, 0.02, 0xc9a227, -0.06, h * 0.8, 0.04);
      door(0.16, 0.2, 0.012, 0xe8e4da, -0.14, h * 0.52, 0.036);
    } else if (kind == 'comoda') {
      for (const y of [0.24, 0.5, 0.74]) {
        door(w - 0.12, 0.2, 0.025, lt, 0, y, 0.035);
        door(0.18, 0.035, 0.04, 0x17181a, 0, y, 0.065);
      }
    } else {
      for (const d of [-1, 1]) {
        door(w / 2 - 0.08, h - 0.2, 0.025, lt, (d * w) / 4, h / 2, 0.035);
        door(0.035, 0.18, 0.04, 0x17181a, d * 0.06, h * 0.55, 0.065);
      }
      if (kind == 'farmacia' || kind == 'banheiro') {
        const cross = kind == 'farmacia' ? 0x3f8f55 : 0xb03a2e;
        door(0.22, 0.07, 0.02, cross, 0, h * 0.78, 0.06);
        door(0.07, 0.22, 0.02, cross, 0, h * 0.78, 0.062);
      }
      if (kind == 'armario' || kind == 'ferramentas')
        for (const d of [-1, 1])
          for (let i = 0; i < 3; i++)
            door(0.18, 0.025, 0.02, 0x14161a, (d * w) / 4, h - 0.24 - i * 0.07, 0.056);
    }
  }
  o.stock = new THREE.Group();
  o.stock.userData.keep = true;
  g.add(o.stock);
  bake(o.door);
  if (o.glassDoor) {
    const pane = put(o.door, w - 0.1, h - 0.28, 0.02, 0xbfe0ea, w / 2, h / 2 - 0.09, 0);
    pane.material = GLASS;
    pane.castShadow = false;
  }
}
function sofaModel(g, c) {
  const dk = shade(c, 0.75),
    lt = shade(c, 1.18);
  put(g, 1.6, 0.26, 0.74, dk, 0, 0.21, 0);
  for (const d of [-1, 1]) {
    put(g, 0.66, 0.16, 0.56, c, d * 0.34, 0.41, 0.07);
    put(g, 0.66, 0.4, 0.16, lt, d * 0.34, 0.7, -0.22).rotation.x = -0.15;
    put(g, 0.16, 0.4, 0.78, c, d * 0.8, 0.44, 0);
    for (const z of [-0.3, 0.3]) put(g, 0.08, 0.1, 0.08, 0x2a2019, d * 0.74, 0.05, z);
  }
  put(g, 1.6, 0.64, 0.16, c, 0, 0.58, -0.34);
  put(g, 0.24, 0.24, 0.1, 0xc9a45c, 0.5, 0.6, -0.1).rotation.set(-0.2, 0.2, 0.5);
  put(g, 0.66, 0.02, 0.2, 0xe8e2d0, -0.34, 0.92, -0.3); // paninho de crochê
}

/* ---------- carros ---------- */
function carModel(x, z, color, type, rot) {
  if (type == 'fusca') return fuscaModel(x, z, color, rot);
  const g = new THREE.Group(),
    dk = shade(color, 0.7),
    glass = 0x2b3b45,
    p = (w, h, d, c, px, py, pz) => put(g, w, h, d, c, px, py, pz);
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  p(1.66, 0.2, 3.06, 0x23262a, 0, 0.42, 0);
  p(1.6, 0.4, 3, color, 0, 0.68, 0);
  p(1.5, 0.12, 0.9, color, 0, 0.93, -0.98); // capô
  p(0.05, 0.02, 0.8, dk, 0, 1.0, -0.98);
  if (type == 'kombi') {
    // saia da cor, parte de cima creme
    for (const sz of [-1.51, 1.51]) p(1.5, 0.14, 0.03, 0xe2dcc6, 0, 0.82, sz);
    type = 'van';
    p(1.62, 0.1, 3.02, 0xe2dcc6, 0, 0.92, 0);
    p(1.5, 0.1, 1.9, 0xe2dcc6, 0, 1.68, 0.45);
  }
  const cab =
    type == 'van' ? [1.98, 0.72, 0.42] : type == 'picape' ? [0.95, 0.54, -0.1] : [1.5, 0.52, 0.2];
  const [len, tall, cz] = cab,
    base = 0.88;
  if (type == 'van') p(1.56, tall, len * 0.62, color, 0, base + tall / 2, cz + len * 0.19);
  p(1.42, tall - 0.04, len - 0.1, glass, 0, base + tall / 2, cz);
  if (type == 'van') p(1.56, tall, len * 0.6, color, 0, base + tall / 2, cz + len * 0.2);
  p(1.52, 0.09, len, color, 0, base + tall + 0.02, cz);
  for (const sx of [-0.73, 0.73])
    for (const sz of [-len / 2 + 0.05, 0, len / 2 - 0.05])
      p(0.07, tall, 0.1, color, sx, base + tall / 2, cz + sz);
  if (type == 'picape') {
    for (const sx of [-0.75, 0.75]) p(0.1, 0.3, 1.1, color, sx, 1.02, 0.93);
    p(1.6, 0.3, 0.1, color, 0, 1.02, 1.45);
    p(1.36, 0.02, 1.02, 0x2a2d31, 0, 0.9, 0.92);
    p(0.6, 0.3, 0.5, 0x8a6a45, -0.25, 1.06, 0.9).rotation.y = 0.3;
  } else if (type != 'van') p(1.5, 0.12, 0.5, color, 0, 0.93, 1.2);
  for (const d of [-1, 1]) {
    p(1.7, 0.16, 0.16, 0x55595e, 0, 0.46, d * 1.55); // para-choques
    p(0.42, 0.11, 0.02, 0xd8d4c0, 0, 0.5, d * 1.64);
  }
  p(0.8, 0.18, 0.04, 0x17181a, 0, 0.7, -1.51);
  for (let i = -3; i <= 3; i++) p(0.025, 0.16, 0.02, 0x77797c, i * 0.11, 0.7, -1.535);
  for (const sx of [-0.6, 0.6]) {
    p(0.28, 0.15, 0.05, 0xd9d2b0, sx, 0.72, -1.52);
    p(0.2, 0.2, 0.05, 0x8c2f25, sx, 0.72, 1.52);
  }
  for (const sx of [-1, 1]) {
    p(0.14, 0.11, 0.09, dk, sx * 0.88, 1.02, cz - len / 2 + 0.06); // retrovisor
    p(0.012, 0.36, 0.02, dk, sx * 0.806, 0.68, cz - 0.1);
    p(0.02, 0.04, 0.14, 0x17181a, sx * 0.81, 0.8, cz + 0.06);
  }
  p(0.02, 0.22, 0.5, 0x6a3f28, 0.806, 0.62, -0.7); // ferrugem
  p(0.5, 0.02, 0.4, 0x6a3f28, -0.35, 0.995, -1.1);
  for (const a of [-0.8, 0.8])
    for (const b of [-1, 1]) {
      p(0.1, 0.12, 0.82, dk, a * 1.01, 0.74, b); // paralama
      cyl(0.34, 0.34, 0.24, 0x141517, a, 0.34, b, g, 10).rotation.z = Math.PI / 2;
      cyl(0.17, 0.17, 0.26, 0x8a8d90, a, 0.34, b, g, 8).rotation.z = Math.PI / 2;
      cyl(0.06, 0.06, 0.29, 0x3a3f44, a, 0.34, b, g, 6).rotation.z = Math.PI / 2;
    }
  bake(g);
  S.add(g);
}

function fuscaModel(x, z, color, rot) {
  const g = new THREE.Group(),
    glass = 0x2b3b45,
    p = (w, h, d, c, px, py, pz) => put(g, w, h, d, c, px, py, pz);
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  p(1.44, 0.46, 1.9, color, 0, 0.66, 0.05);
  // capô e traseira em degraus, pra parecer redondo
  p(1.24, 0.34, 0.42, color, 0, 0.64, -1.1);
  p(1, 0.22, 0.3, color, 0, 0.56, -1.42);
  p(1.3, 0.34, 0.4, color, 0, 0.66, 1.18);
  p(1.08, 0.2, 0.26, color, 0, 0.58, 1.46);
  p(1.34, 0.36, 1.34, glass, 0, 1.06, 0.14);
  for (const sz of [-0.5, 0.18, 0.8])
    for (const sx of [-0.67, 0.67]) p(0.08, 0.38, 0.1, color, sx, 1.06, sz);
  p(1.36, 0.14, 1.24, color, 0, 1.3, 0.16);
  p(1.18, 0.1, 0.94, color, 0, 1.4, 0.16);
  for (const sx of [-1, 1]) {
    p(0.16, 0.06, 1.1, 0x23262a, sx * 0.8, 0.42, 0.02); // estribo
    for (const sz of [-1, 1]) {
      p(0.3, 0.14, 0.66, shade(color, 0.85), sx * 0.74, 0.74, sz * 0.98);
      cyl(0.32, 0.32, 0.22, 0x141517, sx * 0.76, 0.32, sz * 0.98, g, 10).rotation.z = Math.PI / 2;
      cyl(0.14, 0.14, 0.25, 0xb8bcc0, sx * 0.76, 0.32, sz * 0.98, g, 8).rotation.z = Math.PI / 2;
    }
    cyl(0.11, 0.11, 0.08, 0xd9d2b0, sx * 0.48, 0.76, -1.34, g, 8).rotation.x = Math.PI / 2;
    p(0.16, 0.14, 0.05, 0x8c2f25, sx * 0.5, 0.7, 1.4);
  }
  for (const d of [-1, 1]) p(1.3, 0.09, 0.09, 0xb8bcc0, 0, 0.44, d * 1.62);
  p(0.42, 0.11, 0.02, 0xd8d4c0, 0, 0.5, 1.6);
  bake(g);
  S.add(g);
}
