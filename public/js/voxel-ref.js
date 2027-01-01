'use strict';
// Estudo de modelo no nível das referências do David: voxel fino (~64 de altura), oclusão por vértice e luz de estúdio.
// Fica separado do jogo: só a página voxel-ref.html usa.
const hash = (x, y, z) => {
  const n = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return n - Math.floor(n);
};
const tom = (c, k) => {
  const f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return (f(c >> 16) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255);
};

class Grade {
  constructor() {
    this.m = new Map();
  }
  k(x, y, z) {
    return x + ',' + y + ',' + z;
  }
  set(x, y, z, c, liso) {
    this.m.set(this.k(x, y, z), [x, y, z, c, liso]);
  }
  has(x, y, z) {
    return this.m.has(this.k(x, y, z));
  }
  del(x, y, z) {
    this.m.delete(this.k(x, y, z));
  }
  // caixa [x0,x1) [y0,y1) [z0,z1); r arredonda as quinas
  box(x0, y0, z0, x1, y1, z1, c, r = 0, liso) {
    for (let x = x0; x < x1; x++)
      for (let y = y0; y < y1; y++)
        for (let z = z0; z < z1; z++) {
          const d = (v, a, b) => Math.max(a + r - (v + 0.5), v + 0.5 - (b - r), 0);
          if (r && Math.hypot(d(x, x0, x1), d(y, y0, y1), d(z, z0, z1)) > r + 0.15) continue;
          this.set(x, y, z, c, liso);
        }
  }
  // traço grosso de a até b, raio variando
  traco(a, b, r0, r1, c) {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 2);
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        p = a.map((v, j) => v + (b[j] - v) * t),
        r = r0 + (r1 - r0) * t,
        R = Math.ceil(r);
      for (let x = -R; x <= R; x++)
        for (let y = -R; y <= R; y++)
          for (let z = -R; z <= R; z++)
            if (Math.hypot(x, y, z) <= r)
              this.set(Math.round(p[0]) + x, Math.round(p[1]) + y, Math.round(p[2]) + z, c);
    }
  }
  malha(S) {
    const pos = [],
      nor = [],
      col = [],
      idx = [];
    const cor = new THREE.Color();
    const faces = [
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [2, 1],
      [2, -1],
    ];
    for (const [x, y, z, c, liso] of this.m.values()) {
      // manchas de 2 cubos, como pintura à mão, sem virar chuvisco
      const k = liso ? 1 : 0.93 + 0.14 * hash(x >> 1, y >> 1, z >> 1) + 0.03 * hash(x, y, z);
      cor.setHex(tom(c, k));
      for (const [ax, s] of faces) {
        const n = [0, 0, 0];
        n[ax] = s;
        if (this.has(x + n[0], y + n[1], z + n[2])) continue;
        const u = (ax + 1) % 3,
          v = (ax + 2) % 3,
          base = pos.length / 3,
          ao = [];
        for (const [du, dv] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ]) {
          const p = [x, y, z];
          p[ax] += s > 0 ? 1 : 0;
          p[u] += du;
          p[v] += dv;
          pos.push(p[0] * S, p[1] * S, p[2] * S);
          nor.push(...n);
          const viz = (a, b) => {
            const q = [x + n[0], y + n[1], z + n[2]];
            q[u] += a;
            q[v] += b;
            return this.has(q[0], q[1], q[2]) ? 1 : 0;
          };
          const su = du ? 1 : -1,
            sv = dv ? 1 : -1,
            a = viz(su, 0),
            b = viz(0, sv),
            o = a && b ? 0 : 3 - a - b - viz(su, sv);
          ao.push(o);
          const l = [0.55, 0.72, 0.86, 1][o];
          col.push(cor.r * l, cor.g * l, cor.b * l);
        }
        const q = ao[0] + ao[2] >= ao[1] + ao[3] ? [0, 1, 2, 0, 2, 3] : [1, 2, 3, 1, 3, 0];
        if (s < 0) q.reverse();
        idx.push(...q.map((i) => base + i));
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

function boneco(o) {
  const g = new Grade(),
    z = o.zumbi,
    pele = o.pele,
    casaco = o.casaco,
    jeans = o.calca;
  const B = (...a) => g.box(...a);

  // pernas, barra e botas
  for (const d of [-1, 1]) {
    const x0 = d < 0 ? -7 : 1;
    B(x0, 7, -3, x0 + 6, 29, 3, jeans, 1);
    for (let y = 9; y < 27; y++)
      for (let x = x0; x < x0 + 6; x++)
        if (g.has(x, y, 2) && hash(x >> 1, y >> 1, d) > 0.8) g.set(x, y, 2, tom(jeans, 1.28));
    B(x0 + (d < 0 ? 0 : 1), 12, 3, x0 + (d < 0 ? 5 : 6), 13, 4, tom(jeans, 0.8)); // dobra
    if (o.barra) B(x0 - (d < 0 ? 1 : 0), 7, -4, x0 + (d < 0 ? 6 : 7), 10, 4, tom(jeans, 1.35), 1);
    else B(x0, 7, -3, x0 + 6, 9, 4, tom(jeans, 0.85), 1);
    B(x0 - (d < 0 ? 1 : 0), 1, -4, x0 + (d < 0 ? 6 : 7), 7, 4, o.bota, 1.5);
    B(x0 - (d < 0 ? 1 : 0), 1, 3, x0 + (d < 0 ? 6 : 7), 5, 7, o.bota, 1.5);
    B(x0 - (d < 0 ? 1 : 0), 0, -4, x0 + (d < 0 ? 6 : 7), 1, 7, 0x2a1d14);
    for (const y of [4, 6]) B(x0 + 1, y, y > 4 ? 4 : 6, x0 + 5, y + 1, y > 4 ? 5 : 7, 0x3a281a); // cadarço
  }
  B(-7, 25, -3, 7, 29, 3, jeans, 1);
  if (z) {
    // joelho rasgado
    B(2, 15, 2, 5, 18, 3, pele);
    g.set(3, 16, 2, 0x6e120c);
  }

  // tronco: camisa por baixo, jaqueta por cima aberta
  B(-7, 30, -4, 7, 47, 4, casaco, 2);
  B(-7, 30, -4, 7, 33, 4, casaco, 1);
  B(-3, 31, 3, 3, 46, 4, o.camisa);
  for (let y = 31; y < 46; y++) for (const x of [-3, 2]) g.set(x, y, 3, tom(o.camisa, 0.82));
  for (const d of [-1, 1]) {
    const x = d < 0 ? -4 : 3;
    B(x, 31, 4, x + 1, 42, 5, tom(casaco, 1.15)); // vista da jaqueta
    for (let i = 0; i < 5; i++)
      B(x + (d < 0 ? -2 : 0), 41 + i, 4, x + (d < 0 ? 1 : 3) - 0, 42 + i, 5, tom(casaco, 1.22));
    const p0 = d < 0 ? -7 : 4;
    B(p0, 38, 4, p0 + 3, 39, 5, tom(casaco, 0.72)); // tampa do bolso
    B(p0, 35, 4, p0 + 3, 38, 5, tom(casaco, 0.9));
  }
  B(-1, 44, 3, 1, 46, 4, pele); // decote
  B(-7, 30, 4, -3, 32, 5, tom(casaco, 0.78));
  B(3, 30, 4, 7, 32, 5, tom(casaco, 0.78));
  // cinto, fivela e bolsos de cintura
  B(-7, 28, -4, 7, 30, 4, 0x4a3220, 1);
  B(-2, 28, 4, 2, 30, 5, 0xa9a59a, 0, true);
  for (const x of [-7, 4]) {
    B(x, 26, 4, x + 3, 29, 6, 0x5e4128, 0.6);
    B(x, 28, 5, x + 3, 29, 7, 0x3f2b1a);
    g.set(x + 1, 27, 6, 0xa9a59a, true);
  }
  if (o.radio) {
    B(7, 25, 0, 10, 33, 4, 0x24281e, 0.8);
    B(7, 29, 4, 10, 31, 5, 0x8fae6a, 0, true);
    B(8, 33, 1, 9, 38, 2, 0x15170f);
  }

  // braços
  for (const d of [-1, 1]) {
    const X = (a, b) => (d < 0 ? [-b, -a] : [a, b]);
    const bx = (a, b, y0, y1, z0, z1, c, r = 0) => {
      const [i, j] = X(a, b);
      B(i, y0, z0, j, y1, z1, c, r);
    };
    const nu = z && d > 0;
    bx(6, 12, 39, 46, -3, 3, casaco, 2.2);
    bx(8, 12, 36, 41, -3, 3, casaco, 1);
    if (z) {
      // braços esticados pra frente
      bx(8, 12, 36, 40, 1, 11, nu ? pele : casaco, 1);
      bx(8, 12, 36, 39, 11, 14, pele, 1);
      for (const x of [8, 10]) bx(x, x + 1, 35, 37, 13, 16, pele);
      if (nu) {
        bx(9, 11, 39, 40, 4, 9, 0x6e120c);
        bx(10, 11, 39, 40, 5, 8, 0xd8cfb4);
      }
      continue;
    }
    bx(8, 13, 30, 37, -2, 3, casaco, 1);
    bx(8, 13, 30, 31, -2, 3, tom(casaco, 0.7));
    bx(8, 12, 36, 37, 3, 4, tom(casaco, 0.75)); // dobra do cotovelo
    bx(9, 13, 27, 30, -2, 3, o.luva || pele, 0.8);
    bx(9, 13, 24, 27, -2, 3, pele, 1.2);
    bx(8, 9, 25, 28, 0, 3, pele); // polegar
    if (o.emblema && d < 0) bx(12, 13, 41, 44, -2, 2, 0x8fa3ad);
  }

  // pescoço e cabeça
  B(-3, 46, -3, 3, 49, 3, tom(pele, 0.82));
  B(-7, 48, -6, 7, 62, 7, pele, 2.4);
  for (const x of [-8, 7]) {
    B(x, 52, -1, x + 1, 56, 2, pele);
    g.set(x, 53, 0, tom(pele, 0.7), true);
  }
  // olhos no jeito da referência: escuro alto, um branco do lado, sobrancelha reta
  for (const d of [-1, 1]) {
    const fora = d < 0 ? -5 : 4,
      i = d < 0 ? -4 : 2;
    for (let y = 53; y < 56; y++) {
      g.set(i, y, 6, z ? 0xffd23c : 0x17100c, true);
      g.set(i + 1, y, 6, z ? 0xffd23c : 0x17100c, true);
      if (y < 55) g.set(fora, y, 6, z ? 0x2a2416 : 0xe9e4da, true);
    }
    B(d < 0 ? -6 : 2, 56, 6, d < 0 ? -2 : 6, 57, 7, o.sobrancelha, 0, true);
  }
  B(-1, 52, 7, 1, 54, 8, tom(pele, 0.93), 0, true); // nariz
  if (z) {
    B(-3, 49, 6, 3, 51, 7, 0x250c09, 0, true);
    for (const x of [-3, -1, 1]) g.set(x, 50, 6, 0xd8cfb4, true);
    for (const [x, y] of [
      [2, 48],
      [2, 49],
      [1, 48],
      [-6, 58],
      [-5, 59],
      [-5, 57],
    ])
      g.set(x, y, 6, 0x6e120c);
  } else B(-2, 50, 6, 2, 51, 7, 0x9c5446, 0, true);

  if (o.barba) {
    for (const [x, y, zz] of [...g.m.values()])
      if (y >= 48 && y < 55 && zz >= 0 && x >= -7 && x < 7 && (y < 50 || x < -5 || x > 4))
        g.set(x, y, zz, o.barba);
    B(-5, 48, 7, 5, 50, 8, o.barba, 0.8);
    B(-3, 47, 4, 3, 48, 7, o.barba);
    B(-3, 51, 7, 3, 52, 8, o.barba); // bigode
    for (const x of [-4, 3]) B(x, 50, 7, x + 1, 51, 8, o.barba);
    B(-2, 50, 6, 2, 51, 7, 0x8a4a3c, 0, true);
  }

  const h = o.cabelo;
  if (o.bone) {
    // cabelo preso e boné virado pra trás
    B(-8, 53, -7, -6, 61, 3, h, 0.8);
    B(6, 53, -7, 8, 61, 3, h, 0.8);
    B(-7, 51, -7, 7, 61, -5, h, 0.8);
    B(-7, 51, 4, -6, 59, 7, h);
    B(6, 51, 4, 7, 59, 7, h);
    B(-6, 58, 6, -1, 60, 7, h);
    const c = o.bone;
    for (const [y, rx, rz] of [
      [59, 8.4, 8],
      [60, 8.4, 8],
      [61, 8.2, 7.8],
      [62, 7.7, 7.3],
      [63, 6.8, 6.4],
      [64, 5.4, 5],
      [65, 3.2, 3],
    ])
      for (let x = -9; x < 9; x++)
        for (let w = -9; w < 9; w++)
          if (Math.hypot((x + 0.5) / rx, (w + 0.5) / rz) <= 1)
            g.set(x, y, w, y == 59 ? tom(c, 0.8) : c);
    B(-1, 66, -1, 1, 67, 1, tom(c, 0.7));
    B(-5, 59, -12, 5, 60, -7, tom(c, 0.9), 1.5);
    // abertura do fecho na testa
    for (let x = -3; x < 3; x++)
      for (let y = 59; y < 62; y++)
        for (let w = 6; w < 9; w++) {
          if (y == 61 && (x < -2 || x > 1)) continue;
          if (w > 6) g.del(x, y, w);
          else g.set(x, y, w, y > 59 && x > -3 && x < 2 ? h : pele);
        }
    B(-3, 59, 7, 3, 60, 8, 0x2f2c28, 0, true);
    B(-2, 44, -9, 2, 59, -6, tom(h, 1.15), 1.5);
    B(-3, 40, -12, 2, 52, -9, h, 1.6);
    B(-2, 55, -10, 2, 58, -7, 0x3a5a86, 0.8);
  } else if (h) {
    B(-8, 60, -7, 8, 64, 7, h, 2);
    B(-6, 63, -5, 5, 65, 5, h, 1.5);
    B(-8, 51, -7, 8, 62, -4, h, 1.5);
    for (const x of [-8, 6]) {
      B(x, 56, -5, x + 2, 62, 2, h, 0.8);
      B(x, 54, 2, x + 2, 61, 4, h);
    }
    for (let x = -6; x < 6; x++) {
      const desce = hash(x, 3, 9) > 0.55 ? 1 : 0;
      B(x, 60 - desce, 6, x + 1, 62, 8, h);
      if (hash(x, 7, 1) > 0.5) B(x, 64, 3, x + 1, 66, 7, h);
    }
    if (z) B(1, 62, -2, 5, 66, 3, 0x6e120c, 1.5);
  }

  if (o.mochila) {
    const m = o.mochila,
      fita = 0x7a4e2a;
    B(-7, 31, -11, 7, 46, -4, m, 2);
    B(-6, 40, -13, 6, 45, -11, tom(m, 1.1), 1);
    B(-5, 32, -13, 5, 37, -11, tom(m, 0.92), 1);
    for (const x of [-4, 3]) {
      B(x, 34, -14, x + 1, 46, -13, fita);
      for (const y of [36, 42]) B(x - 0, y, -15, x + 1, y + 2, -14, 0xb9b6ac, 0, true);
    }
    for (const x of [-10, 7]) {
      B(x, 31, -10, x + 3, 39, -5, tom(m, 0.85), 1);
      B(x + 1, 39, -8, x + 2, 41, -7, 0x5d7f86);
    }
    B(-4, 28, -8, 4, 31, -4, tom(m, 0.8), 1);
    // saco de dormir enrolado
    for (let x = -10; x < 10; x++)
      for (let y = 45; y < 53; y++)
        for (let w = -11; w < -3; w++) {
          const r = Math.hypot(y + 0.5 - 49, w + 0.5 + 7);
          if (r > 3.9) continue;
          const ponta = x == -10 || x == 9;
          g.set(
            x,
            y,
            w,
            x == -6 || x == 5 ? fita : ponta && Math.round(r * 1.2) % 2 ? 0x8d7c57 : 0xc8b98e,
          );
        }
    // alças por cima do ombro
    for (const x of [-7, 5]) {
      B(x, 34, 4, x + 2, 47, 6, tom(m, 0.75));
      B(x, 46, -5, x + 2, 48, 5, tom(m, 0.75));
      B(x, 38, 6, x + 2, 39, 7, 0xb9b6ac, 0, true);
    }
  }

  if (o.taco) {
    const m = [11, 25, 1],
      p = [18, 8, 12];
    g.traco([9.5, 28, -2], m, 1, 1.1, 0x5a3a22);
    g.traco(m, p, 1.2, 3, 0xc2904f);
    for (const t of [0.6, 0.75, 0.9]) {
      const c = m.map((v, j) => Math.round(v + (p[j] - v) * t)),
        r = 1.2 + 1.8 * t + 0.5;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2,
          q = (R) => [
            Math.round(c[0] + Math.cos(a) * R),
            Math.round(c[1] + Math.sin(a) * R * 0.5),
            Math.round(c[2] + Math.sin(a) * R * 0.86),
          ];
        g.set(...q(r), 0x9aa0a4, true);
        if (i % 4 == 0) g.set(...q(r + 1.2), 0xc9ced2, true);
      }
    }
  }
  if (z) {
    // rasgos e sangue
    for (const [x, y] of [
      [-6, 37],
      [-5, 37],
      [-5, 36],
      [-6, 36],
      [-6, 35],
    ])
      (g.del(x, y, 4), g.set(x, y, 3, y % 2 ? 0xd8cfb4 : 0x6e120c));
    for (const [x, y, zz] of [...g.m.values()])
      if (y > 30 && y < 46 && zz >= 3 && hash(x >> 1, y >> 1, 5) > 0.83 && x > -4)
        g.set(x, y, zz, 0x5e1510);
  }

  // pedestal
  for (let x = -18; x < 18; x++)
    for (let w = -18; w < 18; w++) {
      const r = Math.max(
        Math.abs(x + 0.5),
        Math.abs(w + 0.5),
        (Math.abs(x + 0.5) + Math.abs(w + 0.5)) * 0.72,
      );
      if (r > 17) continue;
      for (let y = -5; y < 0; y++)
        if (y < -2 || r < 15.5)
          g.set(
            x,
            y,
            w,
            y == -1 && hash(x >> 1, w >> 1, 2) > 0.86 ? 0x6a5a48 : y == -1 ? 0x57514a : 0x34302c,
          );
    }
  return g;
}

const ELENCO = [
  {
    nome: 'VOCÊ',
    pele: 0xc48a66,
    casaco: 0x7a4c2e,
    camisa: 0x6f7a62,
    calca: 0x3f5a7a,
    bota: 0x6e4526,
    cabelo: 0x3a2417,
    sobrancelha: 0x24160d,
    barba: 0x3a2417,
    mochila: 0x6f6a3c,
    taco: true,
  },
  {
    nome: 'A MECÂNICA',
    pele: 0xeab996,
    casaco: 0x93663f,
    camisa: 0xbcb8ae,
    calca: 0x4d6f96,
    bota: 0x8a5530,
    cabelo: 0x6b2a20,
    sobrancelha: 0x40190f,
    bone: 0x55524d,
    mochila: 0x77703f,
    luva: 0x2d2b27,
    radio: true,
    barra: true,
    emblema: true,
    taco: true,
  },
  {
    nome: 'ZUMBI',
    pele: 0x87a070,
    casaco: 0x56626a,
    camisa: 0x8c8676,
    calca: 0x3b3f46,
    bota: 0x3f3026,
    cabelo: 0x23251c,
    sobrancelha: 0x2c3320,
    zumbi: true,
  },
];
