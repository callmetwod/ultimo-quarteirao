'use strict';
// Cenário: céu, chão, mato, postes, telhados, árvores e carros. Só enfeite, sem colisão própria.

let roofs = [],
  sky = null,
  seed = 7;
// sorteio fixo: o bairro tem sempre a mesma cara
const fix = (a, b) => a + ((seed = (seed * 16807) % 2147483647) / 2147483647) * (b - a);

function onRoad(x, z) {
  return Math.abs(x) < 2.6 || Math.abs(z - 2) < 2.1;
}
const indoors = (x, z, pad) =>
  HOUSES.some((h) => x > h.x0 - pad && x < h.x1 + pad && z > h.z0 - pad && z < h.z1 + pad);

/* muitas cópias de uma peça só, em um desenho só */
function scatter(geo, color, count, place, side) {
  const m = new THREE.InstancedMesh(
      geo,
      new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1, side }),
      count,
    ),
    o = new THREE.Object3D(),
    c = new THREE.Color();
  let n = 0;
  for (let tries = 0; n < count && tries < count * 3; tries++) {
    o.position.set(0, 0, 0);
    o.rotation.set(0, 0, 0);
    o.scale.set(1, 1, 1);
    if (!place(o)) continue;
    o.updateMatrix();
    m.setMatrixAt(n, o.matrix);
    c.setHex(color).multiplyScalar(fix(0.8, 1.2));
    m.setColorAt(n++, c);
  }
  m.count = n;
  m.receiveShadow = true;
  m.frustumCulled = false;
  S.add(m);
  return m;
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
  const flat = new THREE.CircleGeometry(1, 7).rotateX(-Math.PI / 2);
  const anywhere = (o, pad) => {
    const x = fix(-N, N),
      z = fix(-N, N);
    if (onRoad(x, z) || indoors(x, z, pad)) return false;
    o.position.set(x, 0, z);
    return true;
  };
  // manchas de terra e grama seca
  for (const [color, y] of [
    [0x4a4a30, 0.002],
    [0x4b4334, 0.004],
    [0x37452c, 0.006],
  ])
    scatter(flat, color, 90, (o) => {
      if (!anywhere(o, 2.2)) return false;
      o.position.y = y;
      o.scale.setScalar(fix(0.6, 1.9));
      return true;
    });
  scatter(
    tuftGeometry(),
    0x66703c,
    2200,
    (o) => {
      if (!anywhere(o, 0.2)) return false;
      o.rotation.y = fix(0, 6);
      o.scale.setScalar(fix(0.6, 1.5));
      return true;
    },
    THREE.DoubleSide,
  );
  scatter(new THREE.DodecahedronGeometry(0.12, 0), 0x6b6a62, 220, (o) => {
    if (!anywhere(o, 0.3)) return false;
    o.position.y = 0.04;
    o.scale.set(fix(0.5, 1.6), fix(0.4, 0.9), fix(0.5, 1.6));
    o.rotation.y = fix(0, 6);
    return true;
  });
  // lixo espalhado no asfalto e nas calçadas
  const plate = new THREE.BoxGeometry(0.2, 0.012, 0.14);
  for (const color of [0x9a9384, 0x5e4b3a, 0x3d5560])
    scatter(plate, color, 70, (o) => {
      const along = fix(-N, N),
        across = fix(-3.4, 3.4);
      o.position.set(across, 0.025, along);
      if (fix(0, 1) < 0.5) o.position.set(along, 0.028, 2 + across * 0.8);
      o.rotation.y = fix(0, 6);
      return true;
    });
  // rachaduras
  scatter(new THREE.BoxGeometry(0.9, 0.006, 0.035), 0x17181a, 130, (o) => {
    o.position.set(fix(-1.8, 1.8), 0.019, fix(-N, N));
    if (fix(0, 1) < 0.5) o.position.set(fix(-N, N), 0.022, 2 + fix(-1.3, 1.3));
    o.rotation.y = fix(0, 6);
    return true;
  });
  // faixas e calçadas
  for (let i = -N + 1; i < N; i += 3) {
    if (Math.abs(i - 2) > 2.5) box(0.14, 0.006, 1.3, 0x9c8c52, 0, 0.022, i).castShadow = false;
    if (Math.abs(i) > 2.5) box(1.3, 0.006, 0.14, 0x9c8c52, i, 0.025, 2).castShadow = false;
  }
  for (const s of [-2.4, 2.4])
    for (const [z, len] of [
      [(-N + 0.2) / 2, N + 0.2],
      [(N + 3.8) / 2, N - 3.8],
    ])
      box(0.7, 0.05, len, 0x5b5b57, s, 0.025, z).castShadow = false;
}

function poles() {
  for (let z = -26; z <= 26; z += 13) {
    if (Math.abs(z - 2) < 4) continue;
    cyl(0.07, 0.1, 4.4, 0x3b332a, 3, 2.2, z);
    box(1, 0.08, 0.08, 0x3b332a, 3, 4.15, z);
    box(0.5, 0.07, 0.12, 0x2a2e31, 2.55, 3.85, z);
    box(0.22, 0.05, 0.14, 0xd8c98a, 2.35, 3.8, z);
    aabb(3, z, 0.25, 0.25, { sight: true });
  }
  for (const x of [2.6, 3.4]) {
    const wire = box(0.015, 0.015, 52, 0x111214, x, 4.18, 0);
    wire.castShadow = false;
  }
}

/* telhado de duas águas com beiral; some quando você entra */
function roof(h, color) {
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
  g.position.set((h.x0 + h.x1) / 2, 2.2, (h.z0 + h.z1) / 2);
  if (!alongX) g.rotation.y = Math.PI / 2;
  S.add(g);
  roofs.push({ h, g, m });
}

function tree(x, z) {
  const roll = fix(0, 1),
    name =
      roll < 0.14
        ? 'CommonTree_Dead_1'
        : roll < 0.3
          ? 'CommonTree_1'
          : ['PineTree_1', 'PineTree_2', 'PineTree_3'][fix(0, 3) | 0],
    m = prop(name, fix(3.6, 5));
  m.position.set(x, 0, z);
  m.rotation.y = fix(0, 6);
  S.add(m);
  aabb(x, z, 0.6, 0.6, { sight: true });
}

function bushes() {
  for (const [name, count] of [
    ['Bush_1', 45],
    ['BushBerries_1', 15],
  ])
    for (let i = 0, tries = 0; i < count && tries < 400; tries++) {
      const x = fix(-N + 1, N - 1),
        z = fix(-N + 1, N - 1);
      if (onRoad(x, z) || indoors(x, z, 0.8)) continue;
      const m = prop(name, fix(0.5, 1.1));
      m.position.set(x, 0, z);
      m.rotation.y = fix(0, 6);
      m.castShadow = false;
      S.add(m);
      i++;
    }
}

function car(x, z, color) {
  const part = (w, h, d, c, px, py, pz) => box(w, h, d, c, x + px, py, z + pz);
  part(1.6, 0.5, 3, color, 0, 0.62, 0);
  part(1.66, 0.18, 3.06, 0x23262a, 0, 0.4, 0);
  part(1.46, 0.5, 1.45, 0x2b343a, 0, 1.1, 0.25);
  part(1.52, 0.09, 1.3, color, 0, 1.39, 0.25);
  for (const sx of [-0.73, 0.73])
    for (const sz of [-0.42, 0.25, 0.92]) part(0.06, 0.5, 0.09, color, sx, 1.1, sz);
  for (const sx of [-0.55, 0.55]) {
    part(0.26, 0.12, 0.05, 0xd9d2b0, sx, 0.68, -1.52);
    part(0.24, 0.12, 0.05, 0x8c2f25, sx, 0.68, 1.52);
  }
  part(0.5, 0.02, 0.6, 0x6a3f28, 0.4, 0.88, -0.9); // ferrugem
  for (const a of [-0.8, 0.8])
    for (const b of [-1, 1]) {
      cyl(0.34, 0.34, 0.24, 0x141517, x + a, 0.34, z + b, 0, 10).rotation.z = Math.PI / 2;
      cyl(0.14, 0.14, 0.26, 0x77797c, x + a, 0.34, z + b, 0, 8).rotation.z = Math.PI / 2;
    }
  aabb(x, z, 2, 3, { sight: true });
}

function horizon() {
  // mata fechada do lado de fora da cerca
  const cone = new THREE.ConeGeometry(1.5, 5, 6);
  scatter(cone, 0x202c24, 420, (o) => {
    const t = fix(-N - 6, N + 6),
      out = N + fix(1.4, 7),
      side = fix(0, 4) | 0;
    o.position.set(side < 2 ? t : side == 2 ? out : -out, 2, side < 2 ? (side ? out : -out) : t);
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
  S.add(sky);
}

function buildScenery() {
  seed = 7;
  roofs = [];
  ground();
  bushes();
  poles();
  const tones = [0x5b3a30, 0x3e454d, 0x4c3d30, 0x45473f, 0x6a3b32, 0x394650, 0x42372f, 0x4d423a];
  HOUSES.forEach((h, i) => roof(h, tones[i % tones.length]));
  horizon();
}

function sceneryTick(dt) {
  if (!sky) return;
  sky.position.set(C.position.x, 0, C.position.z);
  sky.material.color.copy(S.fog.color);
  for (const r of roofs) {
    const inside = (x, z, pad) =>
      x > r.h.x0 - pad && x < r.h.x1 + pad && z > r.h.z0 - pad && z < r.h.z1 + pad;
    const hide =
      inside(P.x, P.z, 1.3) ||
      (C.position.y < 4.5 && inside(C.position.x, C.position.z, 1)) ||
      (openCont && inside(openCont.x, openCont.z, 0));
    const o = clamp(r.m.opacity + (hide ? -dt * 8 : dt * 3), 0, 1);
    r.m.opacity = o;
    r.g.visible = o > 0.02;
  }
}
