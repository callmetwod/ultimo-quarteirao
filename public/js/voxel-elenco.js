'use strict';
// Dez bonecos originais. Cada um é descrito em formas redondas (1 unidade = 1 cubo a 48 de altura) e
// "voxelizado" na resolução pedida: o mesmo desenho sai simples (0,7), médio (1) ou detalhado (1,35).
// Usa Grade, tom() e hash() do voxel-ref.js e triAssado() do voxel-mec32.js.
function voxelizar(o, s) {
  const g = new Grade();
  const cor = (c, x, y, z) => {
    const h = hash(x >> 1, y >> 1, z >> 1);
    return tom(c, (h > 0.8 ? 1.07 : h < 0.18 ? 0.93 : 1) * (0.985 + 0.03 * hash(x, y, z)));
  };
  // preenche os voxels cujo centro passa no teste, dentro da caixa dada
  const forma = (x0, x1, y0, y1, z0, z1, dentro, c) => {
    for (let i = Math.floor(x0 * s); i < Math.ceil(x1 * s); i++)
      for (let j = Math.floor(y0 * s); j < Math.ceil(y1 * s); j++)
        for (let k = Math.floor(z0 * s); k < Math.ceil(z1 * s); k++) {
          const x = (i + 0.5) / s,
            y = (j + 0.5) / s,
            z = (k + 0.5) / s;
          if (dentro(x, y, z))
            g.set(i, j, k, cor(typeof c == 'function' ? c(x, y, z) : c, i, j, k), true);
        }
  };
  // bloco com quinas arredondadas: e alto = mais quadrado, e baixo = mais redondo
  const bola = (cx, cy, cz, rx, ry, rz, c, e = 2.4, filtro) =>
    forma(
      cx - rx,
      cx + rx,
      cy - ry,
      cy + ry,
      cz - rz,
      cz + rz,
      (x, y, z) =>
        Math.abs((x - cx) / rx) ** e +
          Math.abs((y - cy) / ry) ** e +
          Math.abs((z - cz) / rz) ** e <=
          1 &&
        (!filtro || filtro(x, y, z)),
      c,
    );
  const caixa = (x0, x1, y0, y1, z0, z1, c) => forma(x0, x1, y0, y1, z0, z1, () => true, c);
  // traço redondo de a até b, afinando de r0 pra r1
  const tubo = (a, b, r0, r1, c) => {
    const d = b.map((v, i) => v - a[i]),
      L = d[0] * d[0] + d[1] * d[1] + d[2] * d[2],
      R = Math.max(r0, r1);
    forma(
      Math.min(a[0], b[0]) - R,
      Math.max(a[0], b[0]) + R,
      Math.min(a[1], b[1]) - R,
      Math.max(a[1], b[1]) + R,
      Math.min(a[2], b[2]) - R,
      Math.max(a[2], b[2]) + R,
      (x, y, z) => {
        const t = Math.max(
          0,
          Math.min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / L),
        );
        return (
          Math.hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t) <=
          r0 + (r1 - r0) * t
        );
      },
      c,
    );
  };
  // pinta a face da frente num retângulo (x, y, largura, altura); sobra sempre pelo menos um voxel
  const pinta = (x, y, w, h, c, salta = 0) => {
    const i0 = Math.round(x * s),
      j0 = Math.round(y * s);
    for (let i = i0; i < Math.max(i0 + 1, Math.round((x + w) * s)); i++)
      for (let j = j0; j < Math.max(j0 + 1, Math.round((y + h) * s)); j++)
        for (let k = Math.ceil(16 * s); k > -16 * s; k--)
          if (g.has(i, j, k)) {
            g.set(i, j, k + salta, c, true);
            break;
          }
  };

  const L = o.largo || 1,
    pele = o.pele,
    sombra = tom(pele, 0.86),
    calca = o.calca,
    sapato = o.sapato || 0x4e3222,
    camisa = o.camisa,
    jaq = o.jaqueta,
    Z = o.zumbi;

  // pernas e pés
  for (const d of [-1, 1]) {
    const x = d * 2.7 * L;
    tubo([x, 19, 0], [x * 1.06, 5, 0], 2.35 * L, 1.75, o.vestido ? pele : calca);
    bola(x * 1.07, 2.6, 0.3, 2.3, 3.4, 2.7, sapato, 4);
    bola(x * 1.07, 1.4, 2, 2.2, 1.7, 3, sapato, 3);
    caixa(x * 1.07 - 2.2, x * 1.07 + 2.2, 0, 0.9, -2.4, 4.6, tom(sapato, 0.55));
    if (o.joelho) bola(x * 1.04, 11, 1.4, 1.5, 1.9, 1, tom(calca, 1.35), 4);
    if (Z && d > 0) bola(x, 12, 1.6, 1.3, 1.6, 0.9, pele, 3);
  }
  bola(0, 19.5, 0, 5 * L, 3, 3.1, o.vestido || calca, 3.5);
  if (o.vestido)
    forma(
      -8,
      8,
      9,
      21,
      -6,
      6,
      (x, y, z) => (x / (5 + (21 - y) * 0.17)) ** 2 + (z / (3.4 + (21 - y) * 0.12)) ** 2 <= 1,
      (x, y, z) => (hash(Math.floor(x), Math.floor(y), Math.floor(z)) > 0.86 ? o.flor : o.vestido),
    );

  // tronco
  const listras = (x) => (o.listra && Math.floor((x + 20) / 2) % 2 ? o.listra : camisa);
  const xadrez = (x, y) =>
    o.xadrez
      ? tom(
          camisa,
          (Math.floor((x + 20) / 2) % 2 ? 0.78 : 1) * (Math.floor(y / 2) % 2 ? 0.8 : 1.08),
        )
      : listras(x);
  bola(0, 28, 0, 4.7 * L, 8, 3 * L, xadrez, 3.6);
  if (o.barriga) bola(0, 25, 1, 5 * L, 4.8, 3.4 * L, xadrez, 2.4);
  if (jaq) {
    // aberta na frente, mostrando a camisa
    bola(
      0,
      29,
      -0.1,
      5.4 * L,
      7.4,
      3.6 * L,
      jaq,
      3.6,
      (x, y, z) => !(z > 0 && Math.abs(x) < 2 + (y - 22) * 0.04),
    );
    for (const d of [-1, 1]) {
      tubo([d * 2.4, 23, 3.3 * L], [d * 2.7, 31, 3.3 * L], 0.62, 0.62, tom(jaq, 1.2));
      tubo([d * 2.7, 31, 3.2 * L], [d * 1.9, 35, 2.4], 1, 0.7, tom(jaq, 1.25));
      caixa(d * 3.9 * L - 1.1, d * 3.9 * L + 1.1, 26, 27, 3 * L, 4 * L, tom(jaq, 0.7));
    }
  }
  if (o.colete) {
    bola(0, 29, 0, 5 * L, 7, 3.5 * L, o.colete, 3.6, (x, y, z) => !(z > 0 && Math.abs(x) < 1));
    for (const y of [25, 29])
      bola(0, 29, 0, 5.2 * L, 7.2, 3.7 * L, 0xd9dccf, 3.6, (x, yy) => yy >= y && yy < y + 1.2);
  }
  if (o.avental) {
    caixa(-3.2, 3.2, 13, 27, 3.4, 4.5, o.avental);
    caixa(-2, 2, 27, 31, 3, 4, o.avental);
    caixa(-2, 2, 17, 20, 4.3, 5.2, tom(o.avental, 0.85));
  }
  if (!o.vestido) {
    bola(0, 21, 0, 5.05 * L, 1.1, 3.3 * L, o.cinto || 0x35301f, 4);
    caixa(-0.9, 0.9, 20.5, 21.6, 3 * L, 3.8 * L, 0x8d897a);
  }

  // braços: ombro, cotovelo, mão
  const manga = jaq || o.manga || camisa;
  for (const d of [-1, 1]) {
    const ombro = [d * 5.6 * L, 33, 0],
      cot = Z ? [d * 6.4 * L, 29, 4] : [d * 7.4 * L, 27, 0],
      mao = Z ? [d * 5.4 * L, 29.5, 11] : [d * 7.9 * L, 19, 0.6];
    bola(d * 5.4 * L, 33, 0, 2.2, 2.3, 2.4, o.regata ? pele : manga, 2.6);
    tubo(ombro, cot, 1.8, 1.55, o.regata ? pele : manga);
    tubo(cot, mao, 1.35, 1.05, o.manga_curta || o.regata || o.arregacada ? pele : manga);
    if (o.arregacada) bola(cot[0], cot[1], cot[2], 2, 1.1, 2, tom(manga, 1.18), 3);
    bola(mao[0], mao[1] - 0.6, mao[2], 1.35, 1.7, 1.4, o.luva || pele, 2.6);
  }

  // pescoço e cabeça: rosto oval, queixo afinando
  tubo([0, 34, 0], [0, 38, 0.2], 1.8, 1.8, sombra);
  const rx = o.cabecaX || 4.9,
    e = o.quadrado || 2.5;
  forma(
    -6,
    6,
    35.6,
    47,
    -5,
    5.4,
    (x, y, z) => {
      const queixo = y < 40.5 ? 1 - (40.5 - y) * (o.queixo || 0.085) : 1;
      return (
        Math.abs(x / (rx * queixo)) ** e +
          Math.abs((y - 41.2) / 5.7) ** e +
          Math.abs((z - 0.2) / 4.7) ** e <=
        1
      );
    },
    pele,
  );
  for (const d of [-1, 1]) bola(d * rx, 40.6, -0.2, 0.9, 1.4, 1, sombra, 2.4);
  // olhos, sobrancelhas, nariz, boca
  const olho = Z ? 0xf2c230 : 0x22140e;
  for (const d of [-1, 1]) {
    pinta(d < 0 ? -3 : 1, 41, 2, 1.1, olho);
    if (!Z && s >= 1) pinta(d < 0 ? -4 : 3, 41, 1, 1.1, 0xe9e2d6);
    pinta(d < 0 ? -3.6 : 1.1, 42.7, 2.5, 0.6, o.sobrancelha || tom(o.cabelo || pele, 1.15));
  }
  bola(0, 39.6, 4.5, 0.8, 1.2, 0.9, tom(pele, 0.95), 2.4);
  if (Z) {
    pinta(-2, 36.8, 4, 1.6, 0x2a0b09);
    pinta(-1.5, 37.8, 0.6, 0.6, 0xd8cfb4);
    pinta(0.8, 37.8, 0.6, 0.6, 0xd8cfb4);
    pinta(1.5, 36, 1, 1.6, 0x6e120c);
    pinta(-4, 43.5, 1.6, 1.4, 0x6e120c);
  } else pinta(-1.2, 37.3, 2.4, 0.8, o.boca || tom(pele, 0.68));
  if (o.oculos) {
    for (const d of [-1, 1]) {
      const x = d < 0 ? -4.2 : 0.8;
      for (const [a, b, w, h] of [
        [x, 40, 3.4, 0.5],
        [d < 0 ? x : x + 2.9, 40, 0.5, 2.4],
      ])
        pinta(a, b, w, h, 0x77777f, 1);
    }
  }

  const h = o.cabelo;
  // casca de cabelo em volta do crânio, cortada onde fica o rosto
  const casca = (c, ate, frente, gordo = 0.55) =>
    bola(
      0,
      41.6,
      0,
      rx + gordo,
      5.7 + gordo,
      4.7 + gordo,
      c,
      e,
      (x, y, z) => y > ate && (z < frente || y > 44.6 + (Math.abs(x) > 3 ? -1.4 : 0)),
    );
  if (o.penteado == 'curto') casca(h, 40, 0.5);
  if (o.penteado == 'crespo')
    bola(0, 43.6, -0.6, 6, 4.9, 5.6, h, 2, (x, y, z) => y > 44 || z < -0.5);
  if (o.penteado == 'rabo') {
    casca(h, 38.5, 1.2);
    tubo([0, 44, -5], [0, 40, -8], 1.6, 1.9, h);
    tubo([0, 40, -8], [0, 33, -7], 1.9, 0.6, h);
    for (const d of [-1, 1]) tubo([d * 4.6, 44, 3], [d * 4.4, 37.5, 2.6], 0.9, 0.5, h);
  }
  if (o.penteado == 'coque') {
    casca(h, 39, 1.5);
    bola(0, 45, -5, 2.6, 2.6, 2.4, h, 2.2);
  }
  if (o.penteado == 'topete') {
    casca(h, 39.5, 0.8);
    bola(0.5, 47, 1.6, 4, 1.8, 3.4, h, 2.2);
  }
  if (o.barba) {
    forma(
      -6,
      6,
      34.6,
      40,
      0,
      6,
      (x, y, z) =>
        (x / (rx * 0.96)) ** 2 + ((y - 39.5) / 4.6) ** 2 + ((z - 0.6) / 4.9) ** 2 <= 1 &&
        !(Math.abs(x) < 1.6 && y > 36.9 && y < 38.6) &&
        !(Math.abs(x) < 3.6 && y > 38.8),
      o.barba,
    );
    pinta(-2.2, 38.4, 4.4, 0.9, o.barba, 1);
  }
  if (o.bigode) {
    pinta(-2.6, 38, 5.2, 1.1, o.bigode, 1);
    pinta(-3, 37.2, 1, 1, o.bigode, 1);
    pinta(2, 37.2, 1, 1, o.bigode, 1);
  }
  if (o.bone) {
    bola(0, 45.2, -0.2, rx + 0.8, 3.2, 5.6, o.bone, 2.4, (x, y) => y > 44.4);
    const atras = o.aba == 'atras';
    bola(0, 44.8, atras ? -6.2 : 6.2, 3.8, 0.7, 2.6, tom(o.bone, 0.82), 3);
  }
  if (o.capacete) {
    bola(0, 42.6, -0.3, rx + 1.4, 6.6, 6.1, o.capacete, 2.3, (x, y, z) => y > 44.4 || z < 0.6);
    bola(0, 45.4, -0.3, rx + 1.6, 0.8, 6.3, 0xeeeeea, 2.3, (x, y, z) => y > 44.4 || z < 0.6);
    bola(0, 44.6, 5.4, 4.6, 0.8, 1.6, 0x22262c, 3);
  }
  if (o.obra) {
    bola(0, 45, 0, rx + 0.9, 3.8, 5.4, o.obra, 2.2, (x, y) => y > 44.2);
    bola(0, 44.6, 0.6, rx + 1.7, 0.7, 6.6, tom(o.obra, 0.85), 2.4);
    caixa(-0.8, 0.8, 47, 49, -4, 4, tom(o.obra, 1.12));
  }
  if (o.rasgo) {
    bola(-3 * L, 27, 3 * L, 1.8, 2.6, 0.8, 0x6e120c, 2.2);
    for (const y of [26, 28]) pinta(-4.4 * L, y, 2.8, 0.8, 0xd8cfb4);
    for (const [x, y] of [
      [1, 30],
      [2, 24],
      [-1, 33],
      [3, 28],
    ])
      pinta(x, y, 1.6, 1.8, 0x5e1510);
  }

  // mochila e bagagem
  if (o.mochila) {
    const m = o.mochila;
    bola(0, 28, -5.2 * L, 4.8, 6, 2.6, m, 4);
    bola(0, 25, -7.6 * L, 3.6, 2.4, 1.2, tom(m, 1.15), 4);
    tubo([-5.6, 35.4, -5 * L], [5.6, 35.4, -5 * L], 2.1, 2.1, 0xb89c6c);
    for (const x of [-2.5, 2.5])
      tubo([x, 35.4, -5 * L], [x + 0.6, 35.4, -5 * L], 2.25, 2.25, 0x5c4426);
    for (const d of [-1, 1])
      tubo([d * 3.8, 34.5, 2.2 * L], [d * 3.9, 27, 3.5 * L], 0.6, 0.6, tom(m, 0.75));
  }
  if (o.bag) {
    bola(0, 30, -7.4, 6.2, 7, 4.2, o.bag, 6);
    caixa(-6.2, 6.2, 33, 34, -11.8, -3.2, tom(o.bag, 0.6));
    caixa(-3, 3, 27, 30, -12, -11, 0xe9e4da);
    for (const d of [-1, 1]) tubo([d * 3.8, 34.5, 2], [d * 3.9, 27, 3.4], 0.6, 0.6, 0x222222);
  }

  // o que leva na mão direita do boneco (lado esquerdo de quem olha)
  const mx = -7.9 * L,
    ferro = 0x8f969b,
    pau = 0xa9763f;
  if (o.arma == 'taco') {
    tubo([mx, 20, -2], [mx, 17.5, 1.5], 0.7, 0.7, 0x5a3a22);
    tubo([mx, 17.5, 1.5], [mx - 1, 8, 10], 0.8, 1.7, pau);
    for (const [y, z] of [
      [13, 5.2],
      [11, 7.2],
      [9.4, 9],
    ])
      for (const [dx, dy] of [
        [-2, 0],
        [0, 2],
        [1.4, -0.4],
      ])
        caixa(mx - 0.8 + dx, mx + 0.2 + dx, y + dy, y + dy + 1, z, z + 1, ferro);
  }
  if (o.arma == 'facao') {
    tubo([mx, 19.5, -1.5], [mx, 17.8, 1.5], 0.7, 0.7, 0x3a2616);
    tubo([mx, 17.6, 2], [mx, 9, 9], 0.75, 1.15, 0xc3c9cc);
  }
  if (o.arma == 'frigideira') {
    tubo([mx, 20, -1.5], [mx, 16.5, 2.5], 0.6, 0.6, 0x222222);
    bola(mx, 13.6, 5, 3.6, 3.6, 1.1, 0x2d2f33, 2.2);
    bola(mx, 13.6, 5.7, 2.6, 2.6, 0.7, 0x44474c, 2.2);
  }
  if (o.arma == 'pa') {
    tubo([mx, 30, -1], [mx, 8, 3], 0.65, 0.65, pau);
    bola(mx, 5.4, 3.6, 2.8, 3.2, 0.8, ferro, 3);
    caixa(mx - 1.6, mx + 1.6, 29.6, 30.8, -1.8, -0.4, 0x3a2616);
  }
  if (o.arma == 'chave') {
    tubo([mx, 22, 0], [mx, 9, 4], 0.65, 0.65, ferro);
    tubo([mx - 3, 12, 3], [mx + 3, 12, 3], 0.65, 0.65, ferro);
  }
  if (o.arma == 'lanterna') {
    tubo([mx, 19, -1], [mx, 18.4, 4], 1, 1, 0x222428);
    tubo([mx, 18.4, 4], [mx, 18.3, 5.6], 1.5, 1.6, 0x3a3d42);
    bola(mx, 18.3, 6, 1.1, 1.1, 0.5, 0xfff2a8, 2);
    tubo([7.9 * L, 20, 0], [7.9 * L, 7, 1], 0.9, 1.1, 0x1c1c1c);
  }

  // base
  forma(
    -11,
    11,
    -3,
    0,
    -10,
    10,
    (x, y, z) => (Math.abs(x) + Math.abs(z)) * 0.72 <= 11 && Math.abs(x) <= 11,
    0x66666a,
  );
  return g;
}

const ELENCO10 = [
  {
    nome: 'Você',
    s: 1,
    pele: 0xc98f6c,
    cabelo: 0x3a2417,
    penteado: 'topete',
    barba: 0x3a2417,
    quadrado: 2.9,
    queixo: 0.06,
    camisa: 0x66705a,
    jaqueta: 0x6b4029,
    calca: 0x3d5878,
    mochila: 0x6f6a3c,
    arma: 'taco',
  },
  {
    nome: 'Mecânica',
    s: 1,
    pele: 0xe6b693,
    cabelo: 0x5c2224,
    penteado: 'rabo',
    quadrado: 2.25,
    queixo: 0.1,
    cabecaX: 4.7,
    boca: 0xb2655a,
    camisa: 0x7c7c5c,
    jaqueta: 0x724630,
    arregacada: true,
    calca: 0x41607f,
    joelho: true,
    bone: 0x655a50,
    aba: 'atras',
    mochila: 0x7d6037,
    arma: 'chave',
  },
  {
    nome: 'Motoboy',
    s: 1,
    pele: 0x8a5a3e,
    cabelo: 0x17100c,
    penteado: 'curto',
    camisa: 0x44464a,
    jaqueta: 0x23262c,
    calca: 0x2f3440,
    capacete: 0xb3231d,
    bag: 0xc22a1f,
    luva: 0x202024,
    arma: 'facao',
  },
  {
    nome: 'Seu Bento',
    s: 1.35,
    pele: 0xc48a68,
    cabelo: 0xb9b6ae,
    penteado: 'curto',
    bigode: 0xc6c3ba,
    sobrancelha: 0x8d8a82,
    quadrado: 3,
    queixo: 0.05,
    cabecaX: 5.1,
    largo: 1.18,
    barriga: true,
    camisa: 0x8f3a32,
    xadrez: true,
    manga_curta: true,
    calca: 0x4a4e5c,
    bone: 0x2f4d3a,
    arma: 'chave',
  },
  {
    nome: 'Dona Cida',
    s: 1,
    pele: 0x9c6a4c,
    cabelo: 0xc9c6bf,
    penteado: 'coque',
    sobrancelha: 0x8d8a82,
    oculos: true,
    quadrado: 2.2,
    boca: 0x8c3f3c,
    largo: 1.08,
    camisa: 0x5f4a72,
    vestido: 0x5f4a72,
    flor: 0xe3b7c4,
    avental: 0xd8cfba,
    manga_curta: true,
    sapato: 0x7a3a34,
    arma: 'frigideira',
  },
  {
    nome: 'Pedreiro',
    s: 0.7,
    pele: 0x7c4e34,
    cabelo: 0x120c09,
    penteado: 'curto',
    barba: 0x1c120c,
    camisa: 0xcfc9ba,
    regata: true,
    colete: 0xd9621c,
    calca: 0x6d6a5c,
    obra: 0xe3b21f,
    largo: 1.12,
    arma: 'pa',
  },
  {
    nome: 'Camisa 10',
    s: 0.7,
    pele: 0x6e4330,
    cabelo: 0x150e0a,
    penteado: 'crespo',
    camisa: 0xe6e2d6,
    listra: 0x2c6b43,
    manga_curta: true,
    calca: 0x22262e,
    sapato: 0x1d1d1f,
    arma: 'taco',
  },
  {
    nome: 'Zumbi vizinho',
    s: 1,
    zumbi: true,
    pele: 0x8ba174,
    cabelo: 0x2a2a20,
    penteado: 'curto',
    camisa: 0x9a9484,
    jaqueta: 0x55636c,
    calca: 0x3b3f46,
    rasgo: true,
    sobrancelha: 0x35422a,
  },
  {
    nome: 'Zumbi inchado',
    s: 1.35,
    zumbi: true,
    pele: 0x77906a,
    largo: 1.4,
    barriga: true,
    cabecaX: 5.2,
    quadrado: 2.6,
    queixo: 0.03,
    camisa: 0x8d8672,
    manga_curta: true,
    calca: 0x4b4234,
    rasgo: true,
    sobrancelha: 0x35422a,
  },
  {
    nome: 'Vigia da noite',
    s: 1.35,
    pele: 0xb67e5c,
    cabelo: 0x1f1610,
    penteado: 'curto',
    bigode: 0x241912,
    quadrado: 2.7,
    camisa: 0x2f3a4c,
    manga: 0x2f3a4c,
    colete: 0x1f2126,
    calca: 0x23272f,
    sapato: 0x17171a,
    bone: 0x1f2633,
    arma: 'lanterna',
  },
];
