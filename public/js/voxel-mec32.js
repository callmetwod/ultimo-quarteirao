'use strict';
// A mecânica na mesma resolução do boneco do jogo (~48 cubos), medida na frente e no perfil da referência
// do David (1 cubo = 19 px da imagem). Usa Grade, tom() e hash() do voxel-ref.js.
const PX = 19,
  vx = (px) => Math.round((px - 282) / PX), // vista de frente
  vy = (py) => Math.round((1228 - py) / PX),
  vz = (px) => Math.round((px - 1285) / PX); // vista de perfil

function mecanica32() {
  const g = new Grade();
  // variação discreta de tom, em manchas, como na referência
  const cor = (c, x, y, z) => {
    const h = hash(x >> 1, y >> 1, z >> 1);
    return tom(c, (h > 0.8 ? 1.08 : h < 0.18 ? 0.93 : 1) * (0.985 + 0.03 * hash(x, y, z)));
  };
  // caixa em voxels: [x0,x1) [y0,y1) [z0,z1)
  const B = (x0, x1, y0, y1, z0, z1, c, quina) => {
    for (let x = x0; x < x1; x++)
      for (let y = y0; y < y1; y++)
        for (let z = z0; z < z1; z++) {
          if (quina && (x == x0 || x == x1 - 1) && (z == z0 || z == z1 - 1)) continue;
          g.set(x, y, z, cor(c, x, y, z), true);
        }
  };
  const P = (x, y, z, c) => g.set(x, y, z, c, true);
  const pele = 0xe2b592,
    peleS = 0xc9987a,
    cabelo = 0x5c2224,
    bone = 0x6a5e52,
    jaqueta = 0x724630,
    jaquetaC = 0x895a3c,
    regata = 0x7c7c5c,
    jeans = 0x41607f,
    jeansC = 0x66809c,
    cinto = 0x42401f,
    bota = 0x5a3a2a,
    mochila = 0x7d6037,
    lona = 0xb89c6c,
    metal = 0x9a9a96,
    radio = 0x2c2c2a,
    madeira = 0xc4914f;

  // botas: cano, gola, bico pra frente e sola
  for (const x of [-5, 1]) {
    B(x, x + 4, 0, 6, -3, 2, bota, true);
    B(x, x + 4, 0, 3, 2, 5, bota, true);
    B(x, x + 4, 0, 1, -3, 5, 0x3a2013, true);
    B(x, x + 4, 5, 6, -3, 3, 0x70432a, true);
  }
  // pernas e quadril
  for (const x of [-5, 1]) {
    B(x, x + 4, 6, 18, -3, 2, jeans, true);
    B(x, x + 3 + (x > 0), 9, 13, 2, 3, x < 0 ? jeansC : jeans);
  }
  B(2, 4, 10, 12, 2, 3, jeansC);
  B(-5, 5, 16, 20, -3, 2, jeans, true);
  for (let y = 6; y < 17; y++) P(-2, y, 1, tom(jeans, 0.75));

  // cinto, fivela e rádios
  B(-5, 5, 20, 21, -3, 3, cinto, true);
  B(-1, 1, 20, 21, 3, 4, metal);
  for (const x of [-6, 4]) {
    B(x, x + 2, 18, 22, -1, 2, radio);
    B(x + (x < 0), x + 1 + (x < 0), 22, 24, 0, 1, radio);
    P(x + (x < 0), 20, 2, 0x55564f);
  }

  // tronco: regata justa e jaqueta aberta por cima
  B(-4, 4, 21, 35, -3, 2, regata, true);
  B(-3, 3, 27, 31, 2, 3, regata);
  B(-2, 2, 33, 36, -2, 2, pele);
  B(-2, 2, 33, 35, 1, 2, peleS);
  for (const x of [-3, 2]) B(x, x + 1, 32, 35, 2, 3, 0x6a6a4e);
  for (const d of [-1, 1]) {
    const X = (a, b, ...r) => (d < 0 ? B(-b, -a, ...r) : B(a, b, ...r));
    X(4, 6, 23, 35, -4, 3, jaqueta); // lateral
    X(2, 5, 23, 34, 2, 3, jaqueta); // frente
    X(2, 3, 24, 34, 3, 4, jaquetaC); // vista
    X(2, 4, 32, 35, 3, 4, jaquetaC); // gola
    X(3, 6, 34, 36, -3, 2, jaquetaC); // ombro
    X(3, 5, 27, 28, 3, 4, 0x6a3a20); // bolso
    X(3, 5, 25, 27, 3, 4, jaquetaC);
    // braço: manga, manga dobrada, antebraço e mão
    X(6, 8, 30, 35, -2, 2, jaqueta);
    X(7, 9, 27, 32, -2, 2, jaqueta);
    X(7, 10, 25, 27, -3, 3, jaquetaC);
    X(7, 9, 20, 25, -2, 2, pele);
    X(7, 9, 17, 20, -2, 2, pele);
    P(d < 0 ? -7 : 6, 18, 2, peleS); // polegar
    P(d < 0 ? -8 : 7, 16, 1, peleS);
    X(8, 9, 30, 32, 2, 3, jaquetaC); // emblema
    // alça da mochila
    X(4, 5, 29, 36, 2, 4, 0x6c5a34);
  }
  B(-4, 4, 23, 35, -4, -3, jaqueta);

  // mochila, bolsos, presilhas e saco de dormir
  B(-5, 5, 22, 32, -8, -4, mochila, true);
  B(-4, 4, 23, 26, -9, -8, 0x8c6d40);
  B(-4, 4, 27, 30, -9, -8, 0x8c6d40);
  for (const x of [-3, 2]) {
    for (const y of [24, 28]) P(x, y, -10, metal);
    B(x, x + 1, 26, 35, -9, -8, 0x5c4426);
  }
  for (let x = -6; x < 6; x++)
    for (let y = 31; y < 36; y++)
      for (let z = -9; z < -4; z++) {
        const ry = y - 33,
          rz = z + 7;
        if (Math.abs(ry) + Math.abs(rz) > 3) continue;
        const r = Math.max(Math.abs(ry), Math.abs(rz)),
          ponta = x == -6 || x == 5;
        P(x, y, z, x == -3 || x == 2 ? 0x5c4426 : ponta && r == 1 ? 0x7a6642 : cor(lona, x, y, z));
      }

  // cabeça (sobe um cubo, pro pescoço aparecer)
  const solto = new Set(g.m.keys());
  B(-5, 5, 36, 44, -4, 4, pele, true);
  B(-4, 4, 35, 36, -3, 4, pele);
  for (const x of [-6, 5]) B(x, x + 1, 39, 41, -1, 1, peleS);
  // rosto: olho escuro com o branco por fora, sobrancelha, nariz saltado e boca
  for (const d of [-1, 1]) {
    const i = d < 0 ? -3 : 1,
      f = d < 0 ? -4 : 3;
    for (const x of [i, i + 1]) (P(x, 40, 3, 0x24100e), P(x, 42, 3, 0x4a1712));
    P(f, 40, 3, 0xf2ede4);
    P(f, 42, 3, 0x4a1712);
  }
  for (const x of [-1, 0]) {
    P(x, 39, 4, tom(pele, 1.03)); // nariz
    P(x, 37, 3, 0xb06a58); // boca
  }

  // cabelo: franja, laterais, nuca e rabo de cavalo
  for (const x of [-6, 4]) {
    B(x, x + 2, 40, 45, -2, 3, cabelo);
    B(x, x + 2, 41, 45, -5, -1, cabelo);
  }
  for (const x of [-5, 4]) B(x, x + 1, 36, 42, 1, 4, cabelo);
  B(-5, 5, 38, 45, -5, -3, cabelo, true);
  B(-6, -5, 39, 41, -1, 1, peleS); // orelhas por cima
  B(5, 6, 39, 41, -1, 1, peleS);

  P(-4, 42, 3, cabelo);
  P(3, 42, 3, cabelo);
  B(-2, 2, 39, 42, -8, -5, cabelo, true);
  B(-2, 2, 36, 40, -9, -7, cabelo, true);
  B(-1, 1, 33, 37, -9, -7, cabelo);
  B(-1, 1, 39, 40, -6, -5, 0x2d2622);

  // boné virado pra trás
  B(-6, 6, 44, 46, -5, 5, bone, true);
  B(-5, 5, 46, 47, -4, 4, bone, true);
  B(-4, 4, 47, 48, -3, 3, bone, true);
  B(-4, 4, 44, 45, -9, -5, tom(bone, 0.86), true); // aba
  for (let x = -2; x < 2; x++)
    for (let y = 44; y < 46; y++) {
      g.del(x, y, 4);
      P(x, y, 3, y == 44 ? cabelo : 0x571a1c);
    }
  g.del(-1, 45, 4);
  B(-3, 3, 44, 45, 4, 5, tom(bone, 0.8));

  for (const [k, q] of [...g.m].filter(([k]) => !solto.has(k)).sort((a, b) => b[1][1] - a[1][1])) {
    g.m.delete(k);
    g.set(q[0], q[1] + 1, q[2], q[3], true);
  }
  B(-2, 2, 35, 36, -2, 2, peleS);

  // taco com pregos, saindo da mão direita dela pra frente e pra baixo
  const a = [-8, 20, -3],
    m = [-8, 18, 2],
    p = [-8, 9, 14];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40,
      q = a.map((v, j) => v + (m[j] - v) * t);
    P(Math.round(q[0]), Math.round(q[1]), Math.round(q[2]), 0x6a3f22);
  }
  for (let i = 0; i <= 60; i++) {
    const t = i / 60,
      q = m.map((v, j) => Math.round(v + (p[j] - v) * t)),
      l = t < 0.3 ? 0 : 1,
      r = t < 0.3 ? 0 : 1;
    for (let dx = -l; dx <= r; dx++)
      for (let dy = -l; dy <= l; dy++)
        P(q[0] + dx, q[1] + dy, q[2], cor(madeira, q[0] + dx, q[1] + dy, q[2]));
  }
  for (const [t, dx, dy] of [
    [0.5, -2, 0],
    [0.62, 0, 2],
    [0.7, 1, 0],
    [0.78, -2, 1],
    [0.86, 0, -2],
    [0.92, -1, 2],
    [0.97, 1, -1],
  ]) {
    const q = m.map((v, j) => Math.round(v + (p[j] - v) * t));
    P(q[0] + dx, q[1] + dy, q[2], 0xb4b8ba);
  }

  // pedestal de blocos
  for (let x = -12; x < 12; x++)
    for (let z = -11; z < 11; z++) {
      const r = (Math.abs(x + 0.5) + Math.abs(z + 0.5)) * 0.72;
      if (r > 13) continue;
      for (let y = -3; y < 0; y++) P(x, y, z, tom(0x6e6e6e, (x + y + z) & 1 ? 1 : 0.95));
    }
  return g;
}

// quantos triângulos sobram juntando faces vizinhas (a cor iria numa textura, como no Baker do jogo)
function triAssado(g) {
  let tri = 0;
  for (let ax = 0; ax < 3; ax++)
    for (const s of [-1, 1]) {
      const planos = new Map(),
        u = (ax + 1) % 3,
        v = (ax + 2) % 3;
      for (const q of g.m.values()) {
        const n = [q[0], q[1], q[2]];
        n[ax] += s;
        if (g.has(...n)) continue;
        if (!planos.has(q[ax])) planos.set(q[ax], new Set());
        planos.get(q[ax]).add(q[u] + ',' + q[v]);
      }
      for (const livre of planos.values())
        for (const k of [...livre].sort(
          (a, b) => a.split(',')[1] - b.split(',')[1] || a.split(',')[0] - b.split(',')[0],
        )) {
          if (!livre.has(k)) continue;
          const [i, j] = k.split(',').map(Number);
          let w = 1,
            h = 1;
          while (livre.has(i + w + ',' + j)) w++;
          while ([...Array(w).keys()].every((d) => livre.has(i + d + ',' + (j + h)))) h++;
          for (let a = 0; a < w; a++)
            for (let b = 0; b < h; b++) livre.delete(i + a + ',' + (j + b));
          tri += 2;
        }
    }
  return tri;
}
