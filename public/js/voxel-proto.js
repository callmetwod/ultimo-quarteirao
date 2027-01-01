'use strict';
// Protótipo: personagens em voxel e três jeitos de fazer o mundo. Só na branch `voxel` (voxel.html).
// Reaproveita o boneco, as juntas e o andar do jogo de verdade, pra comparar lado a lado.

/* ---------- grade de cubos ---------- */
const NEAR = [
  // normal, dois eixos da face (u, v) com u × v = normal
  [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  [
    [-1, 0, 0],
    [0, 0, 1],
    [0, 1, 0],
  ],
  [
    [0, 1, 0],
    [0, 0, 1],
    [1, 0, 0],
  ],
  [
    [0, -1, 0],
    [1, 0, 0],
    [0, 0, 1],
  ],
  [
    [0, 0, 1],
    [1, 0, 0],
    [0, 1, 0],
  ],
  [
    [0, 0, -1],
    [0, 1, 0],
    [1, 0, 0],
  ],
];
const key = (x, y, z) => ((x + 512) << 20) | ((y + 512) << 10) | (z + 512);
const noise = (x, y, z) => {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return s - Math.floor(s);
};
class Vox {
  constructor() {
    this.m = new Map();
  }
  set(x, y, z, c) {
    this.m.set(key(x, y, z), [x, y, z, c]);
  }
  del(x, y, z) {
    this.m.delete(key(x, y, z));
  }
  has(x, y, z) {
    return this.m.has(key(x, y, z));
  }
  /* bloco cheio; round tira as quinas em pé e a de cima */
  fill(x, y, z, w, h, d, c, round) {
    for (let i = 0; i < w; i++)
      for (let j = 0; j < h; j++)
        for (let k = 0; k < d; k++) {
          const ex = i == 0 || i == w - 1,
            ez = k == 0 || k == d - 1;
          if (round && ((ex && ez) || (j == h - 1 && (ex || ez)))) continue;
          this.set(x + i, y + j, z + k, c);
        }
    return this;
  }
  /* malha só com as faces que aparecem. greedy junta faces vizinhas da mesma cor;
     sem greedy, cada cubo ganha um tom e sombra nos cantos */
  geometry(size, { greedy = false, jitter = 0.07, noBottom = false } = {}) {
    const pos = [],
      nor = [],
      col = [],
      idx = [],
      C_ = new THREE.Color();
    const quad = (p, u, v, n, c, shades) => {
      const at = pos.length / 3;
      C_.set(c);
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ].forEach(([a, b], i) => {
        for (let e = 0; e < 3; e++) pos.push((p[e] + u[e] * a + v[e] * b) * size);
        nor.push(...n);
        const s = shades[i];
        col.push(C_.r * s, C_.g * s, C_.b * s);
      });
      // a diagonal acompanha a sombra, pra não riscar a face
      if (shades[0] + shades[2] >= shades[1] + shades[3])
        idx.push(at, at + 1, at + 2, at, at + 2, at + 3);
      else idx.push(at + 1, at + 2, at + 3, at + 1, at + 3, at);
    };
    NEAR.forEach(([n, u, v]) => {
      if (noBottom && n[1] < 0) return;
      const axis = n[0] ? 0 : n[1] ? 1 : 2,
        au = u[0] ? 0 : u[1] ? 1 : 2,
        av = 3 - axis - au,
        slices = new Map();
      for (const q of this.m.values()) {
        if (this.has(q[0] + n[0], q[1] + n[1], q[2] + n[2])) continue;
        let s = slices.get(q[axis]);
        if (!s) slices.set(q[axis], (s = new Map()));
        s.set(key(q[0], q[1], q[2]), q);
      }
      for (const s of slices.values()) {
        for (const q of [...s.values()].sort((a, b) => a[av] - b[av] || a[au] - b[au])) {
          if (!s.has(key(q[0], q[1], q[2]))) continue;
          const at = (i, j) => {
            const r = [q[0], q[1], q[2]];
            r[au] += i;
            r[av] += j;
            return s.get(key(r[0], r[1], r[2]));
          };
          let w = 1,
            h = 1;
          if (greedy) {
            const same = (i, j) => {
              const o = at(i, j);
              return o && o[3] == q[3];
            };
            while (same(w, 0)) w++;
            grow: for (;;) {
              for (let i = 0; i < w; i++) if (!same(i, h)) break grow;
              h++;
            }
          }
          for (let i = 0; i < w; i++)
            for (let j = 0; j < h; j++) {
              const o = at(i, j);
              s.delete(key(o[0], o[1], o[2]));
            }
          const p = [q[0], q[1], q[2]];
          if (n[axis] > 0) p[axis]++;
          const U = [0, 0, 0],
            V_ = [0, 0, 0];
          U[au] = w;
          V_[av] = h;
          let shades = [1, 1, 1, 1];
          if (!greedy) {
            const tone = 1 + (noise(q[0], q[1], q[2]) - 0.5) * jitter * 2;
            const solid = (a, b) =>
              this.has(
                q[0] + n[0] + u[0] * a + v[0] * b,
                q[1] + n[1] + u[1] * a + v[1] * b,
                q[2] + n[2] + u[2] * a + v[2] * b,
              );
            shades = [
              [-1, -1],
              [1, -1],
              [1, 1],
              [-1, 1],
            ].map(([a, b]) => {
              const s1 = solid(a, 0),
                s2 = solid(0, b),
                k = s1 && s2 ? 3 : s1 + s2 + solid(a, b);
              return tone * (1 - k * 0.13);
            });
          }
          // U e V_ já apontam pro lado positivo: inverte quando a face olha pro outro
          const flip = u[au] * v[av] < 0 != false;
          quad(p, U, V_, n, q[3], flip ? [shades[0], shades[1], shades[2], shades[3]] : shades);
        }
      }
    });
    // garante que todo triângulo olha pra fora
    const P_ = (i) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    for (let t = 0; t < idx.length; t += 3) {
      const a = P_(idx[t]),
        face = P_(idx[t + 1])
          .sub(a)
          .cross(P_(idx[t + 2]).sub(a));
      const m = idx[t] * 3;
      if (face.x * nor[m] + face.y * nor[m + 1] + face.z * nor[m + 2] < 0)
        [idx[t + 1], idx[t + 2]] = [idx[t + 2], idx[t + 1]];
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    return g;
  }
}
const VOXMAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
function voxMesh(vox, size, parent, x = 0, y = 0, z = 0, opt) {
  const m = new THREE.Mesh(vox.geometry(size, opt), VOXMAT);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

/* ---------- otimizado: junta as faces sem olhar a cor; cubos, sombra e tom vão numa textura ---------- */
class Baker {
  constructor() {
    this.quads = [];
  }
  add(vox, size, off = [0, 0, 0], bone = 0, { jitter = 0.07, noBottom = false, ao = 0.12 } = {}) {
    const C_ = new THREE.Color();
    NEAR.forEach(([n, u, v]) => {
      if (noBottom && n[1] < 0) return;
      const axis = n[0] ? 0 : n[1] ? 1 : 2,
        au = u[0] ? 0 : u[1] ? 1 : 2,
        av = 3 - axis - au,
        slices = new Map();
      for (const q of vox.m.values()) {
        if (vox.has(q[0] + n[0], q[1] + n[1], q[2] + n[2])) continue;
        let s = slices.get(q[axis]);
        if (!s) slices.set(q[axis], (s = new Map()));
        s.set(key(q[0], q[1], q[2]), q);
      }
      for (const s of slices.values()) {
        for (const q of [...s.values()].sort((a, b) => a[av] - b[av] || a[au] - b[au])) {
          if (!s.has(key(q[0], q[1], q[2]))) continue;
          const at = (i, j) => {
            const r = [q[0], q[1], q[2]];
            r[au] += i;
            r[av] += j;
            return s.get(key(r[0], r[1], r[2]));
          };
          let w = 1,
            h = 1;
          while (w < 200 && at(w, 0)) w++;
          grow: for (; h < 200; h++) for (let i = 0; i < w; i++) if (!at(i, h)) break grow;
          // 2x2 pontos por face de cubo, cada um com a sombra do seu canto
          const W = w * 2,
            px = new Uint8Array(W * h * 2 * 3);
          for (let i = 0; i < w; i++)
            for (let j = 0; j < h; j++) {
              const o = at(i, j),
                tone = 1 + (noise(o[0], o[1], o[2]) - 0.5) * jitter * 2;
              s.delete(key(o[0], o[1], o[2]));
              C_.set(o[3]);
              const solid = (a, b) =>
                vox.has(
                  o[0] + n[0] + u[0] * a + v[0] * b,
                  o[1] + n[1] + u[1] * a + v[1] * b,
                  o[2] + n[2] + u[2] * a + v[2] * b,
                );
              for (let a = 0; a < 2; a++)
                for (let b = 0; b < 2; b++) {
                  const s1 = solid(a ? 1 : -1, 0),
                    s2 = solid(0, b ? 1 : -1),
                    k = s1 && s2 ? 3 : s1 + s2 + solid(a ? 1 : -1, b ? 1 : -1),
                    f = tone * (1 - k * ao) * 255,
                    p = ((j * 2 + b) * W + i * 2 + a) * 3;
                  px[p] = Math.min(255, C_.r * f);
                  px[p + 1] = Math.min(255, C_.g * f);
                  px[p + 2] = Math.min(255, C_.b * f);
                }
            }
          const p = [q[0], q[1], q[2]];
          if (n[axis] > 0) p[axis]++;
          const U = [0, 0, 0],
            V_ = [0, 0, 0];
          U[au] = w;
          V_[av] = h;
          const pts = [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ].map(([a, b]) => [0, 1, 2].map((e) => (p[e] + U[e] * a + V_[e] * b) * size + off[e]));
          this.quads.push({ pts, n, bone, W, H: h * 2, px });
        }
      }
    });
    return this;
  }
  build({ skinned = false } = {}) {
    // arruma os retângulos em prateleiras dentro de uma textura só
    const order = [...this.quads].sort((a, b) => b.H - a.H);
    const area = order.reduce((s, q) => s + (q.W + 2) * (q.H + 2), 0),
      widest = Math.max(...order.map((q) => q.W + 2)),
      TW = THREE.MathUtils.ceilPowerOfTwo(Math.max(widest, Math.sqrt(area)));
    let x = 0,
      y = 0,
      row = 0;
    for (const q of order) {
      if (x + q.W + 2 > TW) ((x = 0), (y += row), (row = 0));
      ((q.x = x + 1), (q.y = y + 1));
      x += q.W + 2;
      row = Math.max(row, q.H + 2);
    }
    const TH = THREE.MathUtils.ceilPowerOfTwo(y + row),
      data = new Uint8Array(TW * TH * 4),
      pos = [],
      nor = [],
      uv = [],
      idx = [],
      skin = [],
      weight = [];
    for (const q of this.quads) {
      // com 1 ponto de borda repetido, pra não vazar cor do vizinho
      for (let j = -1; j <= q.H; j++)
        for (let i = -1; i <= q.W; i++) {
          const a = clamp(i, 0, q.W - 1),
            b = clamp(j, 0, q.H - 1),
            from = (b * q.W + a) * 3,
            to = ((q.y + j) * TW + q.x + i) * 4;
          data.set(q.px.subarray(from, from + 3), to);
          data[to + 3] = 255;
        }
      const at = pos.length / 3;
      q.pts.forEach((p, i) => {
        pos.push(...p);
        nor.push(...q.n);
        uv.push((q.x + (i == 1 || i == 2 ? q.W : 0)) / TW, (q.y + (i > 1 ? q.H : 0)) / TH);
        if (skinned) (skin.push(q.bone, 0, 0, 0), weight.push(1, 0, 0, 0));
      });
      idx.push(at, at + 1, at + 2, at, at + 2, at + 3);
    }
    const map = new THREE.DataTexture(data, TW, TH, THREE.RGBAFormat);
    map.magFilter = map.minFilter = THREE.NearestFilter;
    map.needsUpdate = true;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    if (skinned) {
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skin, 4));
      g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weight, 4));
    }
    g.setIndex(idx);
    g.computeBoundingSphere();
    const material = new THREE.MeshStandardMaterial({ map, roughness: 0.95, skinning: skinned });
    return { geometry: g, material };
  }
}

/* o boneco inteiro numa malha só: cada vértice segue uma junta (um desenho em vez de quinze) */
function skinMesh(m, geometry, material, bones) {
  const s = new THREE.SkinnedMesh(geometry, material);
  s.castShadow = s.receiveShadow = true;
  s.frustumCulled = false;
  m.g.add(s);
  const id = new THREE.Matrix4();
  s.bind(
    new THREE.Skeleton(
      bones,
      bones.map(() => id.clone()),
    ),
    id,
  );
  m.skin = { mesh: s, bones };
  return s;
}
const boneList = (m) => [
  m.hips,
  m.spine,
  m.neck,
  m.head,
  ...m.legs.flatMap((l) => [l.p, l.kn]),
  ...m.arms.flatMap((a) => [a.p, a.el, a.hd]),
];
/* outro igual, dividindo a mesma malha e textura */
function twin(m) {
  const g = m.g.clone(true),
    map = new Map(),
    old = [],
    neu = [];
  m.g.traverse((o) => old.push(o));
  g.traverse((o) => neu.push(o));
  old.forEach((o, i) => map.set(o, neu[i]));
  const q = {
    g,
    body: map.get(m.body),
    spine: map.get(m.spine),
    neck: map.get(m.neck),
    head: map.get(m.head),
    hips: map.get(m.hips),
    legs: m.legs.map((l) => ({ p: map.get(l.p), kn: map.get(l.kn) })),
    arms: m.arms.map((a) => ({ p: map.get(a.p), el: map.get(a.el), hd: map.get(a.hd) })),
  };
  if (m.skin) {
    const dead = map.get(m.skin.mesh);
    dead.parent.remove(dead);
    skinMesh(q, m.skin.mesh.geometry, m.skin.mesh.material, boneList(q));
  }
  S.add(g);
  return q;
}
/* o boneco de hoje também numa malha só: é o "simples de longe" */
function skinPlain(m) {
  const bones = boneList(m),
    pos = [],
    nor = [],
    col = [],
    skin = [],
    weight = [],
    idx = [],
    eyes = [];
  m.g.updateMatrixWorld(true);
  const gone = [];
  m.g.traverse((o) => {
    if (!o.isMesh || !o.visible) {
      if (o.isMesh) gone.push(o);
      return;
    }
    if (o.material === EYE) return eyes.push(o);
    let bone = o.parent;
    while (bone && !bones.includes(bone)) bone = bone.parent;
    if (!bone) return;
    const rel = bone.matrixWorld.clone().invert().multiply(o.matrixWorld),
      g = o.geometry.clone().applyMatrix4(rel),
      at = pos.length / 3,
      P_ = g.attributes.position,
      N = g.attributes.normal,
      C_ = g.attributes.color,
      k = o.material.color;
    for (let i = 0; i < P_.count; i++) {
      pos.push(P_.getX(i), P_.getY(i), P_.getZ(i));
      nor.push(N.getX(i), N.getY(i), N.getZ(i));
      if (C_ && o.material.vertexColors) {
        const f = C_.array instanceof Uint8Array ? 1 / 255 : 1;
        col.push(C_.getX(i) * f, C_.getY(i) * f, C_.getZ(i) * f);
      } else col.push(k.r, k.g, k.b);
      skin.push(bones.indexOf(bone), 0, 0, 0);
      weight.push(1, 0, 0, 0);
    }
    const n = g.index ? g.index.count : P_.count;
    for (let i = 0; i < n; i++) idx.push(at + (g.index ? g.index.getX(i) : i));
    gone.push(o);
  });
  gone.forEach((o) => o.parent.remove(o));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skin, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weight, 4));
  g.setIndex(idx);
  skinMesh(
    m,
    g,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      flatShading: true,
      roughness: 0.95,
      skinning: true,
    }),
    bones,
  );
  return m;
}

/* ---------- personagens ---------- */
const V = 0.4 / 12; // um cubo do boneco: 3,3 cm
/* fast: uma malha só com textura */
function voxPerson(o, { fast = true } = {}) {
  const parts = [],
    part = (vox, parent, x, y, z) => parts.push({ vox, parent, x, y, z });
  const g = new THREE.Group(),
    body = new THREE.Group();
  g.add(body);
  g.scale.setScalar(PERSON_SCALE);
  const hips = joint(body, 0, HIP),
    spine = joint(hips, 0, 0.06),
    neck = joint(spine, 0, TORSO),
    head = joint(neck);
  const z = o.zombie,
    top = o.jacket || o.shirt,
    dk = (c, f = 0.72) => shade(c, f),
    blood = 0x5a1512,
    bone = 0xd8d0b0;

  const legs = [-1, 1].map((d) => {
    const th = joint(hips, d * 0.11),
      kn = joint(th, 0, -LEG / 2);
    const a = new Vox().fill(-3, 0, -3, 6, 13, 6, o.pants, true);
    for (let y = 3; y < 7; y++)
      (a.set(-1, y, 3, dk(o.pants, 0.82)), a.set(0, y, 3, dk(o.pants, 0.82)));
    part(a, th, 0, -13 * V + V / 2, 0);
    const b = new Vox().fill(-3, 4, -3, 6, 9, 6, o.pants, true);
    b.fill(-3, 1, -3, 6, 4, 8, 0x3b2c1f, true).fill(-3, 0, -3, 6, 1, 9, 0x17130f);
    b.fill(-2, 5, -3, 4, 1, 7, 0x4d3a28);
    if (z && d < 0) {
      for (let x = -2; x < 2; x++) for (let y = 8; y < 11; y++) b.set(x, y, 2, o.skin);
      (b.set(0, 9, 2, blood), b.set(-1, 8, 2, blood));
      (b.set(1, 10, 3, o.pants), b.set(-2, 7, 3, o.pants));
    }
    part(b, kn, 0, -LEG / 2, 0);
    return { p: th, kn };
  });

  // tronco: quadril, cintura mais fina e ombro largo
  const t = new Vox();
  t.fill(-6, 0, -4, 12, 5, 8, o.shirt, true);
  t.fill(-6, 5, -4, 12, 6, 8, o.shirt, true);
  t.fill(-7, 11, -4, 14, 8, 8, o.shirt, true);
  t.fill(-5, 19, -3, 10, 1, 6, o.shirt, true);
  for (let x = -6; x < 6; x++)
    for (const zz of [-4, 3]) if (t.has(x, 1, zz)) t.set(x, 1, zz, 0x2a2019);
  (t.set(-1, 1, 4, 0xb59a5a), t.set(0, 1, 4, 0xb59a5a));
  if (o.jacket) {
    // corpo reto, sem degrau dos lados; pintada no próprio tronco (casca por cima atravessava o braço)
    for (const [x, y, zz] of [...t.m.values()]) {
      if (x < -6 || x > 5) t.del(x, y, zz);
      else if (y > 1) t.set(x, y, zz, o.jacket);
      else t.set(x, y, zz, y ? 0x2a2019 : o.pants); // cinto dá a volta toda
    }
    (t.set(-1, 1, 3, 0xb59a5a), t.set(0, 1, 3, 0xb59a5a));
    const edge = dk(o.jacket, 1.18);
    for (let y = 2; y < 20; y++) {
      for (let x = -2; x < 2; x++) (t.del(x, y, 3), t.set(x, y, 2, o.shirt)); // aberta, um cubo pra dentro
      (t.set(-3, y, 3, edge), t.set(2, y, 3, edge));
    }
    for (let x = -6; x < 6; x++)
      if (x < -2 || x > 1)
        for (const zz of [-4, 3]) t.has(x, 2, zz) && t.set(x, 2, zz, dk(o.jacket, 0.8)); // barra
    for (const x of [-6, -5, -4, 3, 4, 5]) t.set(x, 7, 3, dk(o.jacket, 0.78)); // bolsos
    // gola dobrada, um cubo pra fora
    for (const [x, y] of [
      [-3, 18],
      [-4, 18],
      [-3, 17],
      [2, 18],
      [3, 18],
      [2, 17],
    ])
      t.set(x, y, 4, edge);
    // alças da mochila pintadas no peito, só na metade de cima
    if (o.pack)
      for (const x of [-5, 4])
        for (let y = 9; y < 19; y++) t.has(x, y, 3) && t.set(x, y, 3, 0x33271a);
  }
  if (z) {
    for (const [x, y] of [
      [2, 12],
      [3, 12],
      [2, 13],
      [3, 13],
      [4, 13],
      [3, 14],
      [2, 15],
      [3, 11],
      [1, 12],
    ])
      if (t.has(x, y, 3)) t.set(x, y, o.jacket && t.has(x, y, 4) ? 4 : 3, blood);
    // rasgo no lado com as costelas aparecendo
    for (let x = -6; x < -2; x++)
      for (let y = 6; y < 12; y++) {
        t.del(x, y, 4);
        if ((x == -6 || x == -3) && (y == 6 || y == 11)) continue;
        t.del(x, y, 3);
        t.set(x, y, 2, y % 2 ? bone : blood);
      }
    (t.del(4, 2, 3),
      t.del(5, 2, 3),
      t.del(5, 3, 3),
      t.set(4, 2, 2, o.skin),
      t.set(5, 2, 2, o.skin));
  }
  part(t, spine, 0, -0.05, 0);
  parts[parts.length - 1].jitter = 0.035;

  const h = new Vox();
  h.fill(-6, 0, -6, 12, 12, 12, o.skin, true);
  if (!z)
    // queixo mais estreito e alto da cabeça arredondado, pra não ficar um dado
    for (const [x, y, zz] of [...h.m.values()]) {
      const ax = Math.abs(x + 0.5),
        az = Math.abs(zz + 0.5);
      if ((y < 3 && ax > 3.5 + y) || (y == 11 && (ax > 4 || az > 4))) h.del(x, y, zz);
    }
  for (const x of [-6, 5]) for (let zz = -6; zz < 6; zz++) h.del(x, 0, zz); // queixo
  for (let x = -5; x < 5; x++) h.del(x, 0, 5);
  const ear = dk(o.skin, 0.8);
  for (const x of [-7, 6]) (h.set(x, 4, -1, ear), h.set(x, 5, -1, ear), h.set(x, 5, 0, ear));
  // olhos fundos, sobrancelha saltada, nariz
  for (const d of z ? [-1, 1] : []) {
    const x0 = d < 0 ? -5 : 2;
    for (let i = 0; i < 3; i++) {
      h.del(x0 + i, 6, 5);
      h.set(x0 + i, 6, 4, 0x1d2414);
      const y = i == (d < 0 ? 2 : 0) ? 7 : 8;
      h.set(x0 + i, y, 6, o.brow || dk(o.skin, 0.6));
    }
  }
  if (!z)
    for (const d of [-1, 1]) {
      // a mesma cavidade do zumbi
      const x0 = d < 0 ? -5 : 2;
      for (let i = 0; i < 3; i++) {
        h.del(x0 + i, 6, 5);
        h.set(x0 + i, 6, 4, dk(o.skin, 0.62));
        h.set(x0 + i, 7, 6, o.brow);
      }
    }
  for (let y = 4; y < 6; y++) (h.set(-1, y, 6, dk(o.skin, 0.92)), h.set(0, y, 6, dk(o.skin, 0.92)));
  if (z) {
    for (let x = -3; x < 3; x++)
      for (let y = 1; y < 4; y++) {
        h.del(x, y, 5);
        h.set(x, y, 4, 0x2c0e0b);
      }
    for (const x of [-3, -1, 1, 2]) h.set(x, 3, 5, bone);
    for (const x of [-2, 0, 2]) h.set(x, 1, 5, dk(bone, 0.85));
    (h.set(3, 0, 4, blood), h.set(3, 1, 5, blood), h.set(3, 2, 5, blood), h.set(2, 0, 4, blood));
    for (const [x, y, zz] of [
      [-6, 4, 3],
      [-6, 5, 3],
      [-6, 5, 4],
      [-5, 4, 5],
    ])
      h.set(x, y, zz, blood);
  } else for (let x = -2; x < 2; x++) h.set(x, 2, 5, 0x74402f);
  if (o.beard) {
    // barba rente, numa camada só: queixo, costeleta e bigode
    for (const [x, y, zz] of [...h.m.values()])
      if (y < 5 && zz >= -1 && (y < 2 || Math.abs(x + 0.5) > 4)) h.set(x, y, zz, o.beard);
    for (let x = -3; x < 3; x++) h.set(x, 3, 5, o.beard);
    (h.set(-3, 2, 5, o.beard), h.set(2, 2, 5, o.beard));
    for (let x = -2; x < 2; x++) h.set(x, 2, 5, 0x74402f);
  }
  if (o.hair) {
    const c = o.hair;
    h.fill(-6, 11, -6, 12, 2, 12, c, true);
    for (let x = -6; x < 6; x++) {
      for (let y = 3; y < 11; y++) h.set(x, y, x < -5 || x > 4 ? -6 : -7, c);
      for (let zz = -6; zz < 4; zz++) if (noise(x, 13, zz) > 0.45) h.set(x, 13, zz, c);
      for (let y = 10; y < 12; y++) if (y == 11 || noise(x, y, 6) > 0.5) h.set(x, y, 6, c);
    }
    for (const x of [-7, 6])
      for (let zz = -6; zz < 3; zz++) for (let y = zz < -2 ? 5 : 8; y < 12; y++) h.set(x, y, zz, c);
    if (z)
      for (const [x, zz] of [
        [2, 1],
        [3, 1],
        [3, 2],
        [2, 2],
      ])
        (h.del(x, 13, zz), h.set(x, 12, zz, blood));
  }
  part(h, head, 0, 0.03, 0);
  if (!z) parts[parts.length - 1].jitter = 0.025;
  if (!z) {
    const eyes = new Vox();
    for (const cx of [-14, 14])
      for (let i = -3; i < 3; i++)
        for (let y = 24; y < 27; y++)
          eyes.set(cx + i, y, 20, i == -1 || i == 0 ? 0x1c120a : 0xe8e0d0);
    part(eyes, head, 0, 0.03, 0);
    Object.assign(parts[parts.length - 1], { size: V / 4, jitter: 0 });
  }
  if (z) {
    const a = new THREE.BoxGeometry(V * 1.4, V * 0.8, V * 0.4).translate(-3.5 * V, 0, 0),
      b = new THREE.BoxGeometry(V * 1.4, V * 0.8, V * 0.4).translate(3.5 * V, 0, 0),
      g = new THREE.BufferGeometry();
    const p = [...a.attributes.position.array, ...b.attributes.position.array],
      i = [...a.index.array, ...[...b.index.array].map((v) => v + a.attributes.position.count)];
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(i);
    const eyes = new THREE.Mesh(g, EYE);
    eyes.position.set(0, 0.03 + 6.5 * V, 5.2 * V);
    head.add(eyes);
  }

  const arms = [-1, 1].map((d) => {
    const sh = joint(spine, d * (o.jacket ? 0.282 : 0.31), TORSO * 0.86),
      el = joint(sh, 0, -ARM / 2),
      hd = joint(el, 0, -ARM / 2 + 0.05);
    const u = new Vox().fill(0, 0, 0, 5, 12, 5, top, true);
    part(u, sh, -2.5 * V, -ARM / 2, -2.5 * V);
    const bare = z && d > 0;
    const f = new Vox().fill(0, 0, 0, 4, 10, 5, bare ? o.skin : o.sleeves ? top : o.skin, true);
    if (bare)
      for (let y = 3; y < 8; y++) (f.set(1, y, 4, blood), f.set(2, y, 4, y == 5 ? bone : blood));
    else if (o.sleeves) f.fill(0, 0, 0, 4, 1, 5, dk(top));
    part(f, el, -2 * V, -ARM / 2, -2.5 * V);
    const p = new Vox().fill(0, 0, 0, 3, 5, 4, o.skin);
    for (let x = 0; x < 3; x++) (p.del(x, 0, 0), p.del(x, 0, 3)); // ponta arredondada
    const inner = d < 0 ? 2 : 0;
    (p.set(inner, 2, 4, o.skin), p.set(inner, 3, 4, o.skin));
    part(p, hd, -1.5 * V, -0.17, -2 * V);
    parts[parts.length - 1].jitter = 0.02;
    return { p: sh, el, hd };
  });

  if (o.pack) {
    const c = o.pack,
      p = new Vox();
    p.fill(-6, 0, -6, 12, 15, 6, c, true);
    p.fill(-4, 1, -8, 8, 7, 2, dk(c, 0.8), true);
    for (let x = -4; x < 4; x++) p.set(x, 8, -8, dk(c, 0.55));
    for (let x = -5; x < 5; x++) for (let zz = -7; zz < 0; zz++) p.set(x, 13, zz, dk(c, 1.2));
    p.fill(-5, 15, -5, 10, 3, 4, 0x8a7a52, true); // saco de dormir enrolado
    for (const x of [-3, 2])
      for (let y = 14; y < 18; y++) (p.set(x, y, -6, 0x2c241a), p.set(x, 17, -3, 0x2c241a));
    part(p, spine, 0, 0.04, -4 * V);
    if (!o.jacket) {
      const s = new Vox();
      for (const x of [-5, 4]) for (let y = 3; y < 19; y++) s.set(x, y, 0, 0x2c241a);
      part(s, spine, 0, -0.05, 4 * V);
    }
  }
  S.add(g);
  const m = { g, body, spine, neck, head, legs, arms, hips };
  const bones = boneList(m),
    baker = new Baker();
  for (const q of parts) {
    const vox = q.vox;
    if (fast)
      baker.add(vox, q.size || V, [q.x, q.y, q.z], bones.indexOf(q.parent), { jitter: q.jitter });
    else voxMesh(vox, q.size || V, q.parent, q.x, q.y, q.z);
  }
  if (fast) {
    const b = baker.build({ skinned: true });
    skinMesh(m, b.geometry, b.material, bones);
  }
  return m;
}

/* o marcador do seu antigo personagem */
function mark(m) {
  const v = new Vox();
  for (let y = -4; y <= 4; y++) {
    const r = Math.round((4 - Math.abs(y)) / 1.6);
    for (let x = -r; x <= r; x++)
      for (let z = -r; z <= r; z++) if (Math.abs(x) + Math.abs(z) <= r) v.set(x, y, z, 0xf4b62c);
  }
  const q = new THREE.Mesh(v.geometry(0.035), new THREE.MeshBasicMaterial({ color: 0xf4b62c }));
  q.position.y = 2.2;
  m.g.add(q);
  return q;
}
