'use strict';
// Um personagem só (o da barba) em 20 construções diferentes. O desenho é uma lista de peças retas
// (prismas que afinam), com proporção de adulto (~7 cabeças). Cada variação decide o tamanho e o formato
// do voxel, o nível de detalhe, o corte das quinas e a pintura. Usa Grade, tom() e hash() do voxel-ref.js.
const PAL = {
  pele: 0xa9775a,
  cabelo: 0x2b1c12,
  barba: 0x33221a,
  jaqueta: 0x4c3526,
  camisa: 0x4d5240,
  calca: 0x343f4d,
  bota: 0x2c211a,
  couro: 0x241b14,
  lona: 0x4a4a32,
  metal: 0x777b7d,
  pau: 0x7d5a36,
};

// p: {a:[x,y,z], b:[x,y,z], ra:[meiaLargura, meiaFundura], rb, c, n: nível 0..2, cab: é da cabeça}
// d: tinta na face da frente {x,y,w,h,c,n,salta}
function desenho(v) {
  const Z = v.zumbi;
  // o zumbi usa o mesmo esqueleto, com outras cores e outra postura
  const pal = Z
    ? {
        ...PAL,
        pele: 0x79856a,
        cabelo: 0x24221b,
        jaqueta: 0x59656b,
        camisa: 0x59656b,
        calca: 0x4a4136,
        bota: 0x27201a,
      }
    : PAL;
  const p = [],
    d = [];
  const ombro = v.ombro || 1,
    gros = v.gros || 1,
    cab = v.cab || 1;
  const P = (a, b, ra, rb, c, n = 0, extra) =>
    p.push({ a: [...a], b: [...b], ra, rb, c, n, ...extra });
  const D = (x, y, w, h, c, n = 1, salta = 0, cabeca) =>
    d.push({ x, y, w, h, c, n, salta, cabeca });
  for (const s of [-1, 1]) {
    const q = s * 3.1,
      j = s * 3.7,
      t = s * 4.1;
    // perna com joelho e pé um pouco aberto
    P([q, 33, 0], [j, 18, 0.5], [2.6 * gros, 2.8 * gros], [1.9 * gros, 2 * gros], pal.calca);
    P([j, 18.5, 0.5], [t, 6, -0.2], [2.05 * gros, 2.2 * gros], [1.5 * gros, 1.7 * gros], pal.calca);
    if (Z && s < 0) {
      // um pé perdeu a bota: canela, pé descalço e dedos
      P([t, 7.5, 0], [t, 2, -0.2], [1.25, 1.4], [1.15, 1.3], pal.pele);
      P([t, 2.2, 0.8], [t * 1.03, 0, 1.4], [1.3, 2.2], [1.5, 3], pal.pele);
      for (const x of [-0.9, 0, 0.9])
        P([t + x, 1, 4.4], [t + x, 0, 4.6], [0.38, 0.7], [0.4, 0.8], tom(pal.pele, 0.8));
      P([t, 9, 0], [t, 7.4, 0], [1.9, 2.1], [1.75, 1.95], tom(pal.calca, 0.75)); // barra rasgada
    } else {
      P([t, 7, 0], [t, 1, 0.2], [1.95 * gros, 2.2 * gros], [2.1 * gros, 2.4 * gros], pal.bota);
      P([t, 2.4, 2], [t * 1.03, 0.9, 5], [1.9 * gros, 1.4], [1.7 * gros, 0.9], pal.bota);
      P([t, 0.9, 1.2], [t, 0, 1.2], [2.3 * gros, 4.4], [2.3 * gros, 4.4], 0x14110e, 1);
      P([t, 8.4, 0], [t, 6.8, 0], [2.2 * gros, 2.4 * gros], [2.2 * gros, 2.4 * gros], pal.couro, 1);
    }
    P([j, 20.5, 2.3], [j, 16.5, 2.4], [1.5, 0.6], [1.4, 0.6], tom(pal.calca, 1.22), 2);
    P([s * 5.9, 29, 0.3], [s * 6.1, 24.5, 0.4], [0.8, 1.9], [0.8, 1.7], tom(pal.calca, 0.8), 2);
    // braço: ombro, cotovelo, punho, mão
    const estica = Z && s > 0; // um braço esticado, o outro largado
    const o = [s * 7.3 * ombro, 47.5, -0.3],
      co = estica ? [8.6, 41, 3.6] : [s * 8.9 * ombro, 38.5, -0.8],
      pu = estica ? [7.2, 38, 11.5] : [s * 9.5 * ombro, 29.5, 0.9];
    P([s * 5.6 * ombro, 49, -0.2], o, [1.6, 2.2], [2.1 * gros, 2.5 * gros], pal.jaqueta);
    P(o, co, [2 * gros, 2.3 * gros], [1.55 * gros, 1.8 * gros], pal.jaqueta);
    P(co, pu, [1.6 * gros, 1.8 * gros], [1.15 * gros, 1.3 * gros], pal.jaqueta);
    if (estica) {
      // antebraço quase deitado: mão e dedos seguem pra frente
      P([7.2, 38.8, 11], [7, 36.6, 13], [1, 1.2], [1.1, 1.3], pal.pele);
      for (const x of [6.1, 7, 7.9])
        P([x, 36.8, 13.4], [x - 0.1, 34.8, 14.4], [0.42, 0.5], [0.35, 0.4], tom(pal.pele, 0.85));
    } else {
      if (!Z)
        P([pu[0], 30.6, 0.7], pu, [1.4 * gros, 1.6 * gros], [1.4 * gros, 1.6 * gros], pal.couro, 1);
      P(pu, [pu[0] + s * 0.2, 25.6, 1.5], [1, 1.35], [0.85, 1.15], pal.pele);
      P([pu[0] - s * 0.9, 29, 2], [pu[0] - s * 1.1, 27, 2.5], [0.5, 0.6], [0.45, 0.5], pal.pele, 2);
      if (!Z) {
        P(pu, [pu[0] + s * 0.1, 27.6, 1.2], [1.2, 1.55], [1.15, 1.5], pal.couro, 2); // luva sem dedo
        P(
          [co[0], 39.4, co[2]],
          [co[0], 37.6, co[2]],
          [1.9, 2.1],
          [1.85, 2.05],
          tom(pal.jaqueta, 0.8),
          2,
        );
      }
    }
  }
  // quadril, cintura, peito, trapézio
  P([0, 35.5, 0], [0, 30.5, 0], [5.1 * gros, 3 * gros], [5.3 * gros, 3 * gros], pal.calca);
  P([0, 34.5, 0], [0, 42, 0.1], [4.9, 2.9], [5.6 * ombro, 3.4], pal.jaqueta);
  P([0, 41.5, 0.1], [0, 48, 0], [5.6 * ombro, 3.4], [6.4 * ombro, 3.2], pal.jaqueta);
  P([0, 48, 0], [0, 50.6, -0.3], [6.2 * ombro, 2.9], [2.6, 2.2], pal.jaqueta);
  if (!Z) D(-1.6, 35, 3.2, 14, pal.camisa, 0);
  P([0, 35.6, 0], [0, 33.8, 0], [5.25, 3.25], [5.3, 3.25], pal.couro, 1);
  D(-0.9, 34, 1.8, 1.4, pal.metal, 1);
  if (!Z) {
    for (const s of [-1, 1]) {
      P([s * 2.2, 35.5, 3], [s * 2.3, 47, 3.3], [0.55, 0.5], [0.6, 0.5], tom(pal.jaqueta, 1.22), 1);
      P(
        [s * 2.5, 46.5, 3.1],
        [s * 1.7, 50.8, 1.6],
        [1.1, 0.7],
        [0.6, 0.6],
        tom(pal.jaqueta, 1.3),
        1,
      );
      P(
        [s * 3.9, 40.5, 3.5],
        [s * 3.9, 37.5, 3.4],
        [1.35, 0.55],
        [1.35, 0.55],
        tom(pal.jaqueta, 0.8),
        2,
      );
      D(s * 3.9 - 1.3, 40.4, 2.6, 0.6, tom(pal.jaqueta, 1.3), 2);
      // alças da mochila
      P([s * 3.6, 49.6, 1.2], [s * 3.9, 44, 3.9], [0.65, 0.6], [0.65, 0.5], pal.couro, 1);
      P([s * 3.9, 44, 3.9], [s * 4.3, 37, 3.2], [0.65, 0.5], [0.55, 0.45], pal.couro, 1);
      D(s * 3.9 - 0.6, 43.2, 1.2, 1, pal.metal, 2, 1);
    }
    D(-4.6, 43.4, 9.2, 0.7, pal.couro, 2, 1); // tira do peito
    // mochila, saco de dormir e bolsos
    P([0, 47.5, -5], [0, 36, -5.4], [4.3, 2.2], [4.7, 2.5], pal.lona, 1);
    P([0, 41.5, -8], [0, 36.5, -8], [3.2, 1], [3.2, 1.1], tom(pal.lona, 1.15), 2);
    P([-5.2, 49.4, -5], [5.2, 49.4, -5], [1.7, 1.7], [1.7, 1.7], 0x6b5c40, 2, { deitada: true });
    for (const s of [-1, 1])
      P([s * 5.1, 43, -5], [s * 5.3, 37, -5.2], [1, 1.5], [1.1, 1.6], tom(pal.lona, 0.85), 2);
  }
  // cabeça: pequena, maxilar reto, sem branco no olho
  const H = (y) => 51.5 + (y - 51.5) * cab;
  const C = (a, b, ra, rb, c, n = 0) =>
    P(
      [a[0] * cab, H(a[1]), a[2] * cab],
      [b[0] * cab, H(b[1]), b[2] * cab],
      [ra[0] * cab, ra[1] * cab],
      [rb[0] * cab, rb[1] * cab],
      c,
      n,
      { cab: true },
    );
  P([0, 49, -0.3], [0, 53.5, 0.1], [2, 2], [1.75, 1.85], tom(pal.pele, 0.78));
  C([0, 52.3, 0.5], [0, 55, 0.4], [2.2, 2.7], [3.2, 3.2], pal.pele);
  C([0, 55, 0.4], [0, 60.4, 0.1], [3.2, 3.2], [3.15, 3.35], pal.pele);
  C([0, 59.4, -0.1], [0, 61.8, -0.3], [3.5, 3.7], [3, 3.2], pal.cabelo);
  C([0, 54.5, -2.3], [0, 60, -2.5], [2.8, 1.5], [3.4, 1.7], pal.cabelo);
  for (const s of [-1, 1]) {
    C([s * 3.15, 56, -0.6], [s * 3.2, 60, -0.6], [0.45, 1.8], [0.55, 2.4], pal.cabelo);
    C([s * 3.4, 55.6, 0.2], [s * 3.4, 57.6, 0.2], [0.4, 0.75], [0.4, 0.75], tom(pal.pele, 0.85), 1);
  }
  C([0.6, 61.4, 1.3], [1, 62.8, 0.4], [2.3, 2], [1.5, 1.4], pal.cabelo, 1);
  const F = (x, k, w, h, c, n, salta) => D(x * cab, H(k), w * cab, h * cab, c, n, salta, true);
  if (!Z) {
    // barba fechando o maxilar
    C([0, 51.4, 1.4], [0, 53.4, 1.1], [1.9, 2.1], [3, 2.7], pal.barba, 1);
    C([0, 53.4, 1.1], [0, 55.6, 0.8], [3, 2.7], [3.35, 2.5], pal.barba, 1);
    for (const k of [-2.6, 0.7]) F(k, 58.1, 1.9, 0.7, tom(pal.cabelo, 1.05), 0); // sobrancelhas
    for (const s of [-1, 1]) F(s < 0 ? -2.1 : 1.1, 57.1, 1, 0.9, 0x120b08, 0);
    F(-3.2, 53, 6.4, 2, pal.barba, 0);
    F(-1.3, 54.4, 2.6, 0.9, tom(pal.barba, 0.8), 1);
    F(-0.9, 53.6, 1.8, 0.6, 0x5c3a2e, 2);
    C([0, 57, 3.5], [0, 55.6, 3.9], [0.45, 0.4], [0.75, 0.65], tom(pal.pele, 0.96), 1);

    // taco com pregos na mão direita dele
    const mx = -9.7 * ombro;
    P([mx, 30.5, 0], [mx - 0.2, 24, 3], [0.65, 0.65], [0.65, 0.65], pal.couro);
    P([mx - 0.2, 24.5, 2.8], [mx - 1.2, 8, 9.5], [0.75, 0.75], [1.5, 1.5], pal.pau);
    for (const [a, b, z] of [
      [-2.4, 12, 7.8],
      [1.6, 10.5, 8.4],
      [-0.4, 14.2, 7],
      [-2.6, 9.4, 9],
    ])
      P(
        [mx - 0.9 + a, b + 0.5, z],
        [mx - 0.9 + a, b - 0.5, z],
        [0.7, 0.45],
        [0.7, 0.45],
        pal.metal,
        2,
      );
  } else {
    // olho fundo com um ponto claro, boca caída, dente e mandíbula aberta de um lado
    for (const s of [-1, 1]) {
      F(s < 0 ? -2.7 : 0.8, 56.6, 1.9, 1.8, 0x1a120c, 0);
      F(s < 0 ? -1.9 : 1.2, 57.1, 0.7, 0.7, 0xd9c36a, 0);
    }
    F(-2.7, 58.4, 5.4, 0.7, tom(pal.pele, 0.6), 0);
    C([0, 57.2, 3.6], [0, 55.4, 3.9], [0.4, 0.45], [0.7, 0.65], tom(pal.pele, 0.9), 1);
    F(-1.8, 52.6, 3.6, 1.9, 0x1c0706, 0);
    F(-1.5, 53.9, 0.7, 0.7, 0xb8ad8c, 1);
    F(0.2, 53.9, 0.7, 0.7, 0xb8ad8c, 1);
    F(-0.6, 52.6, 0.7, 0.6, 0x9d9274, 1);
    F(1.3, 51.6, 1.5, 3.2, 0x4d100c, 1);
    F(-3, 59.4, 1.8, 1.4, 0x4d100c, 1);
    // camisa rasgada, costelas, mordida no ombro e joelho exposto
    const V = 0x3c0d0a,
      VV = 0x5e1610,
      OSSO = 0xbcae8c;
    for (const [x, y, w, h] of [
      [-4.4, 38.4, 2, 1.2],
      [-5, 39.6, 3.8, 3.6],
      [-3.8, 43.2, 3, 1.4],
      [-4.8, 44.4, 1.6, 1],
      [-2, 40.4, 1.4, 1.8],
    ])
      D(x, y, w, h, V, 0);
    D(-4.6, 40, 2.6, 0.6, OSSO, 1);
    D(-3.8, 41.6, 2.8, 0.6, OSSO, 1);
    D(-4.4, 43.2, 1.8, 0.6, OSSO, 1);
    D(-1, 45.5, 2.2, 4.5, tom(pal.pele, 0.85), 0);
    D(2.6, 46.5, 3.4, 2.6, VV, 0);
    D(1.4, 36.5, 2, 6.5, V, 1);
    D(0.4, 43, 1.2, 3, VV, 1);
    D(2.2, 16.5, 3, 4, pal.pele, 0);
    D(2.8, 17, 1.4, 1.6, VV, 1);
    D(-5, 24, 2.2, 5, V, 1);
    D(6.4, 38.5, 2, 2, VV, 1, 0);
    // corcunda e cabeça caída de lado
    for (const q of p) {
      for (const k of [q.a, q.b]) {
        const alto = Math.max(0, k[1] - 34);
        k[2] += alto * 0.17;
        if (q.cab) ((k[0] += (k[1] - 50) * 0.2), (k[2] += 0.8));
      }
    }
    for (const q of d) if (q.cabeca) q.x += (q.y - 50) * 0.2;
  }
  const nivel = v.n === undefined ? 2 : v.n;
  return { p: p.filter((q) => q.n <= nivel), d: d.filter((q) => q.n <= nivel) };
}

// seção da peça numa fração t do comprimento (de a pra b)
const meio = (p, t) => ({
  x: p.a[0] + (p.b[0] - p.a[0]) * t,
  z: p.a[2] + (p.b[2] - p.a[2]) * t,
  rx: p.ra[0] + (p.rb[0] - p.ra[0]) * t,
  rz: p.ra[1] + (p.rb[1] - p.ra[1]) * t,
});

function pintura(cor, v, x, y, z) {
  let c = cor;
  if (v.sujo === 'leve') {
    // sujeira em manchas poucas, pra não virar chuvisco
    const h = hash(x >> 2, y >> 3, z >> 2);
    c = tom(c, h > 0.86 ? 1.09 : h < 0.2 ? 0.83 : 0.97 + 0.06 * hash(x, y, z));
  } else if (v.sujo) {
    const h = hash(x >> 1, y >> 2, z >> 1);
    c = tom(c, h > 0.84 ? 1.16 : h < 0.24 ? 0.74 : 0.94 + 0.12 * hash(x, y, z));
  } else if (!v.chapado) c = tom(c, 0.96 + 0.08 * hash(x, y, z));
  if (v.cinza) {
    const l = 0.3 * (c >> 16) + 0.59 * ((c >> 8) & 255) + 0.11 * (c & 255);
    const m = (k) => Math.round(k + (l - k) * v.cinza);
    c = (m(c >> 16) << 16) | (m((c >> 8) & 255) << 8) | m(c & 255);
  }
  return c;
}

function emVoxel(v, des, filtro) {
  const [vx, vy, vz] = v.v,
    e = v.e || 6,
    g = new Grade();
  for (const p of des.p) {
    if (filtro && !filtro(p)) continue;
    if (p.deitada) {
      const r = p.ra[0];
      for (let i = Math.floor(p.a[0] / vx); i < Math.ceil(p.b[0] / vx); i++)
        for (let j = Math.floor((p.a[1] - r) / vy); j < Math.ceil((p.a[1] + r) / vy); j++)
          for (let k = Math.floor((p.a[2] - r) / vz); k < Math.ceil((p.a[2] + r) / vz); k++)
            if (Math.hypot((j + 0.5) * vy - p.a[1], (k + 0.5) * vz - p.a[2]) <= r + 0.1)
              g.set(i, j, k, pintura(p.c, v, i, j, k), true);
      continue;
    }
    const y0 = Math.min(p.a[1], p.b[1]),
      y1 = Math.max(p.a[1], p.b[1]);
    let j0 = Math.round(y0 / vy),
      j1 = Math.round(y1 / vy);
    if (j1 <= j0) j1 = j0 + 1;
    for (let j = j0; j < j1; j++) {
      const t = Math.max(0, Math.min(1, ((j + 0.5) * vy - p.a[1]) / (p.b[1] - p.a[1])));
      const s = meio(p, t),
        rx = Math.max(s.rx, vx * 0.55),
        rz = Math.max(s.rz, vz * 0.55);
      for (let i = Math.floor((s.x - rx) / vx); i <= Math.ceil((s.x + rx) / vx); i++)
        for (let k = Math.floor((s.z - rz) / vz); k <= Math.ceil((s.z + rz) / vz); k++) {
          const dx = Math.abs(((i + 0.5) * vx - s.x) / rx),
            dz = Math.abs(((k + 0.5) * vz - s.z) / rz);
          if (dx <= 1 && dz <= 1 && dx ** e + dz ** e <= 1.25)
            g.set(i, j, k, pintura(p.c, v, i, j, k), true);
        }
    }
  }
  for (const q of des.d) {
    if (filtro && !filtro(q)) continue;
    const i0 = Math.round(q.x / vx),
      j0 = Math.round(q.y / vy);
    for (let i = i0; i < Math.max(i0 + 1, Math.round((q.x + q.w) / vx)); i++)
      for (let j = j0; j < Math.max(j0 + 1, Math.round((q.y + q.h) / vy)); j++)
        for (let k = Math.ceil(9 / vz); k > -3; k--)
          if (g.has(i, j, k)) {
            g.set(i, j, k + (q.salta && vz < 1.3 ? 1 : 0), pintura(q.c, v, i, j, k), true);
            break;
          }
  }
  const m = g.malha(1);
  m.scale.set(vx, vy, vz);
  m.userData.tri = triAssado(g);
  return m;
}

// as mesmas peças como blocos inclinados de face lisa (pegada low poly)
function emBloco(v, des, filtro) {
  const pos = [],
    col = [];
  const cor = new THREE.Color();
  const solido = (pts, c) => {
    const faces = [
      [0, 1, 2, 3],
      [7, 6, 5, 4],
      [0, 4, 5, 1],
      [1, 5, 6, 2],
      [2, 6, 7, 3],
      [3, 7, 4, 0],
    ];
    const centro = pts.reduce((a, q) => a.map((k, i) => k + q[i] / 8), [0, 0, 0]);
    for (const f of faces) {
      const q = f.map((i) => pts[i]);
      const u = q[1].map((k, i) => k - q[0][i]),
        w = q[2].map((k, i) => k - q[0][i]);
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const fora = n.reduce((a, k, i) => a + k * (q[0][i] - centro[i]), 0);
      const o = fora > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      cor.setHex(c);
      for (const i of o) (pos.push(...q[i]), col.push(cor.r, cor.g, cor.b));
    }
  };
  const anel = (x, y, z, rx, rz) => [
    [x - rx, y, z - rz],
    [x + rx, y, z - rz],
    [x + rx, y, z + rz],
    [x - rx, y, z + rz],
  ];
  let n = 0;
  for (const p of des.p) {
    if (filtro && !filtro(p)) continue;
    const c = pintura(p.c, v, ++n, n, n);
    if (p.deitada) {
      const lado = (x) => [
        [x, p.a[1] - p.ra[0], p.a[2] - p.ra[0]],
        [x, p.a[1] + p.ra[0], p.a[2] - p.ra[0]],
        [x, p.a[1] + p.ra[0], p.a[2] + p.ra[0]],
        [x, p.a[1] - p.ra[0], p.a[2] + p.ra[0]],
      ];
      solido([...lado(p.a[0]), ...lado(p.b[0])], c);
    } else
      solido(
        [
          ...anel(p.a[0], p.a[1], p.a[2], p.ra[0], p.ra[1]),
          ...anel(p.b[0], p.b[1], p.b[2], p.rb[0], p.rb[1]),
        ],
        c,
      );
  }
  // detalhes pintados viram plaquinhas encostadas na peça mais à frente daquele ponto
  for (const q of des.d) {
    if (filtro && !filtro(q)) continue;
    const cx = q.x + q.w / 2,
      cy = q.y + q.h / 2;
    let z = -99;
    for (const p of des.p) {
      if (p.deitada || (filtro && !filtro(p))) continue;
      const t = (cy - p.a[1]) / (p.b[1] - p.a[1]);
      if (t < 0 || t > 1) continue;
      const s = meio(p, t);
      if (Math.abs(cx - s.x) <= s.rx && (q.cabeca ? p.cab : p.ra[1] > 2))
        z = Math.max(z, s.z + s.rz);
    }
    if (z < -50) continue;
    const y0 = q.y,
      y1 = q.y + q.h;
    solido([...anel(cx, y0, z + 0.1, q.w / 2, 0.22), ...anel(cx, y1, z + 0.1, q.w / 2, 0.22)], q.c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(
    geo,
    new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  );
  m.castShadow = true;
  m.userData.tri = pos.length / 9;
  return m;
}

function montar(v) {
  const des = desenho(v),
    grupo = new THREE.Group();
  const partes = v.cabeca
    ? [
        [v, (q) => !(q.cab || q.cabeca)],
        [{ ...v, ...v.cabeca }, (q) => q.cab || q.cabeca],
      ]
    : [[v, null]];
  let tri = 0;
  for (const [o, f] of partes) {
    const m = o.bloco ? emBloco(o, des, f) : emVoxel(o, des, f);
    tri += m.userData.tri;
    grupo.add(m);
  }
  grupo.userData.tri = tri;
  return grupo;
}

const cubo = (t) => [t, t, t];
const VARIACOES = [
  { nome: 'Blocão', v: cubo(2.6), n: 1 },
  { nome: 'Cubo grosso', v: cubo(2), n: 1 },
  { nome: 'Cubo médio', v: cubo(1.4), n: 1 },
  { nome: 'Médio equipado', v: cubo(1.4), n: 2 },
  { nome: 'Fino limpo', v: cubo(1), n: 1 },
  { nome: 'Fino equipado', v: cubo(1), n: 2 },
  { nome: 'Micro voxel', v: cubo(0.62), n: 2 },
  { nome: 'Micro surrado', v: cubo(0.62), n: 2, sujo: true },
  { nome: 'Cubo em pé', v: [1.1, 2.2, 1.1] },
  { nome: 'Placas deitadas', v: [1.2, 0.55, 1.2] },
  { nome: 'Quinas cortadas', v: cubo(0.8), e: 2.4 },
  { nome: 'Quadrado seco', v: cubo(1), e: 20, chapado: true },
  { nome: 'Magro e alto', v: cubo(0.8), ombro: 0.9, gros: 0.82, cab: 0.9, alto: 1.07 },
  { nome: 'Parrudo', v: cubo(0.9), ombro: 1.16, gros: 1.25 },
  { nome: 'Cabeça pequena', v: cubo(0.7), cab: 0.84, ombro: 1.06 },
  { nome: 'Cor chapada', v: cubo(0.62), e: 4, chapado: true },
  { nome: 'Bloco liso simples', bloco: true, n: 1, chapado: true },
  { nome: 'Bloco liso equipado', bloco: true, chapado: true },
  {
    nome: 'Corpo liso, cabeça voxel',
    bloco: true,
    chapado: true,
    cabeca: { bloco: false, v: cubo(0.62) },
  },
  { nome: 'Sombrio surrado', v: cubo(0.8), sujo: true, cinza: 0.35, escuro: true },
];

// a mistura do 7 (micro voxel) com o 20 (sombrio surrado), no vivo e no zumbi
const MISTO = { v: cubo(0.62), sujo: 'leve', cinza: 0.2, luz: 0.86 };
VARIACOES.push({ nome: 'Você', ...MISTO }, { nome: 'Zumbi', ...MISTO, zumbi: true });
