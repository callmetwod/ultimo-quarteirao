'use strict';
// Quatro jeitos diferentes de fazer o mesmo personagem: barba, jaqueta marrom, jeans e mochila.
// Cada um tem a própria proporção, então o passo aqui é o walkVar, não o gait() do jogo.

const C4 = {
  skin: 0xd09a72,
  hair: 0x3a2418,
  jacket: 0x8a4f2c,
  shirt: 0x58724c,
  jeans: 0x3d557c,
  boot: 0x4a3022,
  sole: 0x1d1813,
  pack: 0x6f7a46,
  roll: 0xb59a66,
  eye: 0x1b120c,
  mouth: 0x8a4a3c,
};
const MATS = {};
const flat = (c) =>
  (MATS[c] ||= new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true }));
function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
/* caixa com as quinas chanfradas; top < 1 afina pra cima */
function bevel(w, h, d, r, top = 1) {
  r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
  const half = [w / 2, h / 2, d / 2],
    pos = [],
    at = (s, axis) => {
      const p = s.map((v, i) => v * (half[i] - (i == axis ? 0 : r)));
      const k = p[1] > 0 ? top : 1;
      return [p[0] * k, p[1], p[2] * k];
    },
    tri = (a, b, c) => {
      const u = b.map((v, i) => v - a[i]),
        v = c.map((x, i) => x - a[i]),
        n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
        out =
          n[0] * (a[0] + b[0] + c[0]) + n[1] * (a[1] + b[1] + c[1]) + n[2] * (a[2] + b[2] + c[2]);
      pos.push(...a, ...(out > 0 ? b : c), ...(out > 0 ? c : b));
    },
    quad = (a, b, c, d2) => (tri(a, b, c), tri(a, c, d2));
  const S2 = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  for (let axis = 0; axis < 3; axis++)
    for (const s of [-1, 1]) {
      const [i, j] = [0, 1, 2].filter((k) => k != axis);
      quad(
        ...S2.map(([a, b]) => {
          const c = [0, 0, 0];
          ((c[axis] = s), (c[i] = a), (c[j] = b));
          return at(c, axis);
        }),
      );
    }
  for (let along = 0; along < 3; along++) {
    const [i, j] = [0, 1, 2].filter((k) => k != along);
    for (const [a, b] of S2) {
      const c = [0, 0, 0],
        e = [0, 0, 0];
      ((c[i] = e[i] = a), (c[j] = e[j] = b), (c[along] = -1), (e[along] = 1));
      quad(at(c, i), at(e, i), at(e, j), at(c, j));
    }
  }
  for (const x of [-1, 1])
    for (const y of [-1, 1])
      for (const z of [-1, 1]) tri(...[0, 1, 2].map((k) => at([x, y, z], k)));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
/* o esqueleto: medidas em metros, cada estilo passa as dele */
function rig({ hip, thigh, shin, torso, shoulder, hipX, upper, fore }) {
  const g = new THREE.Group(),
    body = new THREE.Group();
  g.add(body);
  g.scale.setScalar(PERSON_SCALE);
  const hips = joint(body, 0, hip),
    spine = joint(hips),
    neck = joint(spine, 0, torso),
    head = joint(neck);
  const legs = [-1, 1].map((d) => {
    const p = joint(hips, d * hipX),
      kn = joint(p, 0, -thigh);
    return { p, kn, d, shin };
  });
  const arms = [-1, 1].map((d) => {
    const p = joint(spine, d * shoulder, torso - 0.07),
      el = joint(p, 0, -upper),
      hd = joint(el, 0, -fore);
    p.rotation.z = d * 0.09;
    return { p, el, hd, d };
  });
  S.add(g);
  return { g, body, spine, neck, head, hips, legs, arms, hip };
}
function walkVar(m, t) {
  const a = t * 4.2;
  m.hips.position.y = m.hip + Math.abs(Math.cos(a)) * 0.02;
  m.legs.forEach((l, i) => {
    const p = a + i * Math.PI;
    l.p.rotation.x = Math.sin(p) * 0.38;
    l.kn.rotation.x = Math.max(0, -Math.cos(p)) * 0.6;
  });
  m.arms.forEach((r, i) => {
    r.p.rotation.x = Math.sin(a + (1 - i) * Math.PI) * 0.32;
    r.el.rotation.x = -0.18;
  });
}
/* b(pai, [w,h,d], [x,y,z], cor, chanfro, afina) */
const bit = (p, [w, h, d], [x, y, z], c, r = 0.015, top = 1) =>
  mesh(p, bevel(w, h, d, r, top), flat(c), x, y, z);

/* ---------- 1. brinquedo: peças gordinhas, cor chapada ---------- */
function toy() {
  const m = rig({
    hip: 0.68,
    thigh: 0.31,
    shin: 0.37,
    torso: 0.56,
    shoulder: 0.31,
    hipX: 0.12,
    upper: 0.25,
    fore: 0.23,
  });
  for (const l of m.legs) {
    bit(l.p, [0.2, 0.36, 0.23], [0, -0.16, 0], C4.jeans, 0.05);
    bit(l.kn, [0.19, 0.3, 0.22], [0, -0.14, 0], C4.jeans, 0.04);
    bit(l.kn, [0.23, 0.15, 0.31], [0, -0.29, 0.035], C4.boot, 0.06);
    bit(l.kn, [0.24, 0.05, 0.32], [0, -0.36, 0.035], C4.sole, 0.02);
  }
  const s = m.spine;
  bit(s, [0.48, 0.6, 0.3], [0, 0.29, 0], C4.jacket, 0.09, 0.94);
  bit(s, [0.15, 0.48, 0.04], [0, 0.32, 0.135], C4.shirt);
  bit(s, [0.46, 0.08, 0.31], [0, 0.03, 0], C4.sole, 0.03);
  for (const d of [-1, 1])
    bit(s, [0.09, 0.2, 0.05], [d * 0.11, 0.46, 0.14], 0xa8663a, 0.02).rotation.z = d * 0.4;
  for (const r of m.arms) {
    bit(r.p, [0.16, 0.32, 0.18], [0, -0.11, 0], C4.jacket, 0.06);
    bit(r.el, [0.15, 0.25, 0.17], [0, -0.1, 0], C4.jacket, 0.05);
    bit(r.hd, [0.14, 0.15, 0.15], [0, -0.05, 0], C4.skin, 0.032);
  }
  const h = m.head;
  bit(h, [0.46, 0.46, 0.42], [0, 0.27, 0], C4.skin, 0.11);
  bit(h, [0.47, 0.19, 0.3], [0, 0.125, 0.075], C4.hair, 0.08);
  bit(h, [0.24, 0.07, 0.04], [0, 0.205, 0.22], C4.hair);
  bit(h, [0.11, 0.03, 0.02], [0, 0.155, 0.228], C4.mouth, 0.006);
  bit(h, [0.08, 0.1, 0.07], [0, 0.27, 0.225], 0xc08a64, 0.025);
  for (const d of [-1, 1]) {
    bit(h, [0.052, 0.062, 0.02], [d * 0.095, 0.315, 0.212], C4.eye, 0.008);
    bit(h, [0.11, 0.03, 0.03], [d * 0.1, 0.38, 0.21], C4.hair, 0.01);
    bit(h, [0.06, 0.12, 0.09], [d * 0.24, 0.27, -0.02], C4.skin, 0.025);
  }
  bit(h, [0.49, 0.15, 0.45], [0, 0.48, -0.015], C4.hair, 0.07);
  bit(h, [0.48, 0.3, 0.14], [0, 0.34, -0.17], C4.hair, 0.06);
  bit(h, [0.32, 0.09, 0.14], [-0.06, 0.475, 0.16], C4.hair, 0.035).rotation.z = 0.12;
  bit(s, [0.38, 0.42, 0.2], [0, 0.28, -0.24], C4.pack, 0.07);
  bit(s, [0.44, 0.13, 0.14], [0, 0.55, -0.23], C4.roll, 0.06);
  bit(s, [0.28, 0.18, 0.06], [0, 0.2, -0.355], 0x58623a, 0.025);
  for (const d of [-1, 1]) bit(s, [0.055, 0.46, 0.025], [d * 0.155, 0.34, 0.152], 0x3a3022);
  return m;
}

/* ---------- 2. cabeção: cabeça grande, corpo pequeno ---------- */
function chibi() {
  const m = rig({
    hip: 0.43,
    thigh: 0.18,
    shin: 0.25,
    torso: 0.4,
    shoulder: 0.24,
    hipX: 0.095,
    upper: 0.17,
    fore: 0.15,
  });
  for (const l of m.legs) {
    bit(l.p, [0.16, 0.23, 0.18], [0, -0.09, 0], C4.jeans, 0.05);
    bit(l.kn, [0.15, 0.16, 0.17], [0, -0.07, 0], C4.jeans, 0.04);
    bit(l.kn, [0.2, 0.14, 0.28], [0, -0.18, 0.04], C4.boot, 0.065);
    bit(l.kn, [0.21, 0.04, 0.29], [0, -0.235, 0.04], C4.sole, 0.015);
  }
  const s = m.spine;
  bit(s, [0.4, 0.42, 0.27], [0, 0.2, 0], C4.jacket, 0.1, 0.86);
  bit(s, [0.12, 0.32, 0.04], [0, 0.22, 0.12], C4.shirt);
  for (const r of m.arms) {
    bit(r.p, [0.13, 0.23, 0.15], [0, -0.07, 0], C4.jacket, 0.055);
    bit(r.el, [0.12, 0.17, 0.14], [0, -0.06, 0], C4.jacket, 0.045);
    bit(r.hd, [0.13, 0.13, 0.13], [0, -0.04, 0], C4.skin, 0.032);
  }
  const h = m.head;
  bit(h, [0.68, 0.6, 0.56], [0, 0.32, 0], C4.skin, 0.2);
  bit(h, [0.66, 0.2, 0.34], [0, 0.11, 0.11], C4.hair, 0.09);
  bit(h, [0.3, 0.075, 0.05], [0, 0.205, 0.288], C4.hair, 0.025);
  bit(h, [0.1, 0.035, 0.03], [0, 0.145, 0.29], C4.mouth, 0.01);
  bit(h, [0.085, 0.075, 0.06], [0, 0.275, 0.29], 0xc08a64, 0.03);
  for (const d of [-1, 1]) {
    bit(h, [0.085, 0.13, 0.025], [d * 0.15, 0.34, 0.275], C4.eye, 0.03);
    bit(h, [0.028, 0.032, 0.012], [d * 0.15 + 0.017, 0.375, 0.29], 0xffffff, 0.005);
    bit(h, [0.15, 0.04, 0.04], [d * 0.155, 0.455, 0.27], C4.hair, 0.015).rotation.z = -d * 0.08;
    bit(h, [0.07, 0.14, 0.11], [d * 0.35, 0.3, -0.02], C4.skin, 0.03);
  }
  bit(h, [0.72, 0.2, 0.62], [0, 0.6, -0.02], C4.hair, 0.1);
  bit(h, [0.7, 0.44, 0.17], [0, 0.4, -0.24], C4.hair, 0.08);
  for (const [x, y, z, w, rz] of [
    [-0.2, 0.57, 0.24, 0.24, 0.35],
    [0.02, 0.6, 0.26, 0.26, 0.2],
    [0.22, 0.58, 0.23, 0.2, -0.3],
    [0.05, 0.72, 0.02, 0.34, 0.18],
  ])
    bit(h, [w, 0.12, 0.16], [x, y, z], C4.hair, 0.05).rotation.z = rz;
  bit(s, [0.32, 0.3, 0.18], [0, 0.18, -0.21], C4.pack, 0.07);
  bit(s, [0.38, 0.11, 0.12], [0, 0.37, -0.2], C4.roll, 0.05);
  for (const d of [-1, 1]) bit(s, [0.045, 0.32, 0.025], [d * 0.125, 0.23, 0.132], 0x3a3022);
  return m;
}

/* ---------- 3. pintado: poucas caixas, os detalhes são pintados em pixel ---------- */
const PX = 48; // pontos de tinta por metro
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
function painted(p, [w, h, d], [x, y, z], base, art) {
  const mats = ['px', 'nx', 'py', 'ny', 'pz', 'nz'].map((face) => {
    const W = Math.max(2, Math.round((face[1] == 'x' ? d : w) * PX)),
      H_ = Math.max(2, Math.round((face[1] == 'y' ? d : h) * PX)),
      cv = document.createElement('canvas');
    ((cv.width = W), (cv.height = H_));
    const c = cv.getContext('2d'),
      r = (col, rx, ry, rw = 1, rh = 1) => {
        c.fillStyle = hex(col);
        c.fillRect(rx, ry, rw, rh);
      };
    // base pintada: luz em cima, sombra embaixo, em degraus, com um pouco de granulado
    const light = face == 'py' ? 1.14 : face == 'ny' ? 0.7 : 1;
    for (let j = 0; j < H_; j++)
      for (let i = 0; i < W; i++) {
        const step = face[1] == 'y' ? 0 : 0.5 - Math.floor((j / H_) * 4) / 3,
          edge = i == 0 || i == W - 1 ? -0.08 : 0,
          grain = (noise(i, j, W + H_) - 0.5) * 0.07;
        r(shade(base, light * (1 + step * 0.22 + edge + grain)), i, j);
      }
    art && art(r, W, H_, face);
    const map = new THREE.CanvasTexture(cv);
    map.magFilter = THREE.NearestFilter;
    return new THREE.MeshStandardMaterial({ map, roughness: 0.95 });
  });
  return mesh(p, new THREE.BoxGeometry(w, h, d), mats, x, y, z);
}
function paintedPerson() {
  const m = rig({
    hip: 0.8,
    thigh: 0.38,
    shin: 0.42,
    torso: 0.58,
    shoulder: 0.33,
    hipX: 0.12,
    upper: 0.29,
    fore: 0.27,
  });
  const dk = (c, f = 0.68) => shade(c, f),
    lt = (c) => shade(c, 1.25);
  for (const l of m.legs) {
    painted(l.p, [0.2, 0.42, 0.22], [0, -0.19, 0], C4.jeans, (r, W, H_, f) => {
      if (f == 'pz') (r(dk(C4.jeans), 1, 2, W - 2), r(lt(C4.jeans), 2, H_ - 6, 4, 2));
      if (f == 'px' || f == 'nx') r(dk(C4.jeans), W >> 1, 0, 1, H_);
    });
    painted(l.kn, [0.19, 0.3, 0.21], [0, -0.14, 0], C4.jeans, (r, W, H_, f) => {
      if (f == 'pz') (r(lt(C4.jeans), 2, 1, W - 5), r(dk(C4.jeans), 1, H_ - 3, W - 2));
    });
    painted(l.kn, [0.23, 0.18, 0.3], [0, -0.33, 0.03], C4.boot, (r, W, H_, f) => {
      if (f == 'py') return;
      r(C4.sole, 0, H_ - 2, W, 2);
      r(lt(C4.boot), 0, 0, W, 1);
      if (f == 'pz') for (let j = 2; j < H_ - 3; j += 2) r(C4.roll, W / 2 - 2, j, 4, 1);
    });
  }
  const s = m.spine;
  painted(s, [0.5, 0.62, 0.28], [0, 0.29, 0], C4.jacket, (r, W, H_, f) => {
    if (f == 'py' || f == 'ny') return;
    r(dk(C4.jacket), 0, H_ - 4, W, 4);
    if (f == 'pz') {
      const c = W >> 1;
      for (let j = 0; j < H_ - 4; j++) {
        const open = j < 8 ? 6 - (j >> 2) : 4;
        r(shade(C4.shirt, j < 6 ? 0.8 : 1), c - open, j, open * 2);
        (r(lt(C4.jacket), c - open - 2, j, 2), r(lt(C4.jacket), c + open, j, 2));
      }
      r(C4.skin, c - 2, 0, 4, 2);
      for (const a of [2, W - 8]) (r(dk(C4.jacket), a, 18, 6, 1), r(lt(C4.jacket), a, 19, 6, 1));
      for (const a of [3, W - 5]) r(0x2c241a, a, 0, 2, 15); // alças
      r(C4.sole, 0, H_ - 4, W, 2);
      r(0xd8b45a, c - 2, H_ - 4, 4, 2);
    }
    if (f == 'nz') r(dk(C4.jacket, 0.8), 2, 5, W - 4, 1);
  });
  for (const r0 of m.arms) {
    painted(r0.p, [0.16, 0.36, 0.18], [0, -0.12, 0], C4.jacket, (r, W, H_, f) => {
      if (f != 'py') r(dk(C4.jacket), 0, H_ - 2, W, 1);
    });
    painted(r0.el, [0.15, 0.28, 0.17], [0, -0.12, 0], C4.jacket, (r, W, H_, f) => {
      if (f != 'py') (r(lt(C4.jacket), 0, H_ - 3, W, 1), r(dk(C4.jacket), 0, H_ - 2, W, 2));
    });
    painted(r0.hd, [0.13, 0.15, 0.15], [0, -0.05, 0], C4.skin, (r, W, H_, f) => {
      if (f == 'pz' || f == 'px' || f == 'nx')
        for (let i = 2; i < W; i += 2) r(dk(C4.skin, 0.82), i, H_ - 3, 1, 3);
    });
  }
  const h = m.head,
    hairTex = (r, W, H_) => {
      for (let i = 0; i < W; i += 2)
        r(shade(C4.hair, i % 4 ? 1.35 : 0.75), i, (noise(i, W, H_) * H_ * 0.6) | 0, 1, H_ >> 1);
    };
  painted(h, [0.42, 0.44, 0.4], [0, 0.26, 0], C4.skin, (r, W, H_, f) => {
    if (f == 'py') return;
    if (f == 'nz') return r(C4.hair, 0, 0, W, 16);
    if (f == 'px' || f == 'nx') {
      const front = f == 'px' ? 0 : W - 1,
        at = (i, n) => (f == 'px' ? i : W - i - n);
      (r(C4.hair, 0, 0, W, 5), r(C4.hair, at(9, W - 9), 0, W - 9, 13));
      (r(C4.hair, at(0, 11), 15, 11, H_ - 15), r(C4.hair, at(9, 3), 10, 3, 6), front);
      return;
    }
    if (f != 'pz') return;
    // rosto: 20 x 21 pontos
    r(C4.hair, 0, 0, W, 3);
    (r(C4.hair, 0, 3, 2, 8), r(C4.hair, W - 2, 3, 2, 8));
    for (const a of [4, 12]) {
      r(C4.hair, a, 7, 4, 1);
      r(0xf2e8da, a, 9, 4, 2);
      r(C4.eye, a + 1, 9, 2, 2);
      r(dk(C4.skin, 0.8), a, 11, 4, 1);
    }
    r(dk(C4.skin, 0.84), 11, 9, 1, 5);
    r(dk(C4.skin, 0.84), 9, 13, 3, 1);
    r(C4.hair, 0, 12, 2, H_ - 12);
    r(C4.hair, W - 2, 12, 2, H_ - 12);
    r(C4.hair, 2, 15, W - 4, H_ - 15);
    r(C4.hair, 6, 14, 8, 1);
    r(C4.mouth, 8, 17, 4, 1);
    for (let i = 2; i < W - 2; i += 3) r(shade(C4.hair, 1.35), i, H_ - 3, 1, 2);
  });
  painted(h, [0.45, 0.11, 0.44], [0, 0.505, -0.01], C4.hair, hairTex);
  painted(h, [0.44, 0.3, 0.1], [0, 0.34, -0.19], C4.hair, hairTex);
  painted(h, [0.3, 0.08, 0.1], [-0.07, 0.485, 0.185], C4.hair, hairTex).rotation.z = 0.14;
  painted(h, [0.16, 0.07, 0.1], [0.14, 0.505, 0.18], C4.hair, hairTex).rotation.z = -0.22;
  painted(s, [0.38, 0.4, 0.18], [0, 0.28, -0.23], C4.pack, (r, W, H_, f) => {
    if (f != 'nz') return;
    (r(dk(C4.pack), 2, 7, W - 4, 1), r(dk(C4.pack, 0.85), 3, 9, W - 6, H_ - 12));
    r(0xd8b45a, W / 2 - 1, 9, 2, 2);
  });
  painted(s, [0.46, 0.13, 0.14], [0, 0.545, -0.22], C4.roll, (r, W, H_) => {
    for (const a of [4, W - 6]) r(0x2c241a, a, 0, 2, H_);
  });
  return m;
}

/* ---------- 4. facetado: sem cubo, formas afinadas com poucas faces ---------- */
function facet(p, rt, rb, h, [x, y, z], c, { n = 7, sx = 1, sz = 1 } = {}) {
  const q = mesh(p, new THREE.CylinderGeometry(rt, rb, h, n), flat(c), x, y, z);
  q.scale.set(sx, 1, sz);
  return q;
}
function gem(p, r, [x, y, z], c, [sx, sy, sz] = [1, 1, 1], detail = 1) {
  const q = mesh(p, new THREE.IcosahedronGeometry(r, detail), flat(c), x, y, z);
  q.scale.set(sx, sy, sz);
  return q;
}
function faceted() {
  const m = rig({
    hip: 0.84,
    thigh: 0.4,
    shin: 0.44,
    torso: 0.55,
    shoulder: 0.28,
    hipX: 0.11,
    upper: 0.28,
    fore: 0.26,
  });
  for (const l of m.legs) {
    facet(l.p, 0.115, 0.082, 0.44, [0, -0.19, 0], C4.jeans);
    facet(l.kn, 0.085, 0.065, 0.36, [0, -0.17, 0], C4.jeans);
    facet(l.kn, 0.09, 0.1, 0.13, [0, -0.35, 0], C4.boot);
    gem(l.kn, 0.1, [0, -0.39, 0.075], C4.boot, [1, 0.65, 1.55]);
    bit(l.kn, [0.19, 0.035, 0.3], [0, -0.43, 0.045], C4.sole, 0.012);
  }
  const s = m.spine;
  facet(m.hips, 0.165, 0.15, 0.15, [0, -0.02, 0], C4.jeans, { n: 8, sz: 0.7 });
  facet(s, 0.17, 0.165, 0.07, [0, 0.07, 0], C4.sole, { n: 8, sz: 0.72 });
  facet(s, 0.255, 0.17, 0.44, [0, 0.31, 0], C4.jacket, { n: 8, sz: 0.62 });
  facet(s, 0.15, 0.255, 0.08, [0, 0.57, 0], C4.jacket, { n: 8, sz: 0.62 });
  bit(s, [0.1, 0.48, 0.03], [0, 0.33, 0.128], C4.shirt).rotation.x = 0.13;
  for (const d of [-1, 1])
    bit(s, [0.075, 0.18, 0.03], [d * 0.085, 0.5, 0.155], 0xa8663a).rotation.z = d * 0.5;
  for (const r of m.arms) {
    gem(r.p, 0.095, [0, 0, 0], C4.jacket);
    facet(r.p, 0.085, 0.065, 0.3, [0, -0.14, 0], C4.jacket);
    facet(r.el, 0.065, 0.052, 0.25, [0, -0.12, 0], C4.jacket);
    facet(r.hd, 0.055, 0.055, 0.03, [0, 0, 0], 0x6e3d22);
    gem(r.hd, 0.07, [0, -0.07, 0], C4.skin, [0.75, 1.15, 0.95]);
    gem(r.hd, 0.028, [-r.d * 0.035, -0.06, 0.055], C4.skin, [1, 1.5, 1]);
  }
  facet(m.neck, 0.07, 0.085, 0.11, [0, 0.01, 0], C4.skin);
  const h = m.head;
  gem(h, 0.185, [0, 0.22, 0], C4.skin, [0.95, 1.12, 0.98], 2);
  gem(h, 0.14, [0, 0.125, 0.065], C4.hair, [1.12, 0.78, 0.95]);
  bit(h, [0.12, 0.035, 0.04], [0, 0.17, 0.19], C4.hair, 0.012);
  bit(h, [0.065, 0.018, 0.02], [0, 0.138, 0.2], C4.mouth, 0.004);
  facet(h, 0.012, 0.036, 0.09, [0, 0.225, 0.185], 0xc08a64, { n: 4 });
  for (const d of [-1, 1]) {
    bit(h, [0.034, 0.028, 0.02], [d * 0.063, 0.255, 0.177], C4.eye, 0.006);
    bit(h, [0.075, 0.022, 0.03], [d * 0.065, 0.296, 0.177], C4.hair, 0.007).rotation.z = d * 0.07;
    gem(h, 0.04, [d * 0.175, 0.23, -0.005], C4.skin, [0.55, 1.1, 0.85]);
  }
  gem(h, 0.195, [0, 0.345, -0.025], C4.hair, [1.02, 0.68, 1.02]);
  gem(h, 0.14, [0, 0.24, -0.09], C4.hair, [1.2, 1.15, 0.85]);
  gem(h, 0.09, [-0.06, 0.4, 0.11], C4.hair, [1.35, 0.6, 0.9]);
  gem(h, 0.07, [0.09, 0.4, 0.09], C4.hair, [1.1, 0.65, 0.9]);
  bit(s, [0.34, 0.4, 0.17], [0, 0.3, -0.23], C4.pack, 0.075, 0.88);
  facet(s, 0.07, 0.07, 0.42, [0, 0.55, -0.22], C4.roll).rotation.z = Math.PI / 2;
  bit(s, [0.25, 0.17, 0.06], [0, 0.22, -0.34], 0x58623a, 0.025);
  for (const d of [-1, 1])
    bit(s, [0.045, 0.42, 0.025], [d * 0.125, 0.37, 0.14], 0x3a3022).rotation.x = 0.1;
  return m;
}
const VARS = { v1: toy, v2: chibi, v3: paintedPerson, v4: faceted };
